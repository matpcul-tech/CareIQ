import type { DayReading } from "./generator";
import type { Family } from "./population";
import type { CareIqDayResult } from "./careiq-run";
import { glucoseSourceIds, SOURCES } from "./sources";

export interface FamilyAlert {
  metric: string;
  fired_at: string;
}

export interface ScoreItem {
  familyId: string;
  clinicKey: string;
  kind: "catch" | "miss" | "false_alarm";
  problem: string;
  detail: string;
  sourceIds: string[];
}

type QueueAlertItem = { patientId: string; rule: string; reading: string; recordedOn: string; readingType?: "bp" | "glucose" };

function queueItems(result: CareIqDayResult): QueueAlertItem[] {
  const data = result.alerts as { items?: QueueAlertItem[] };
  return data.items || [];
}

function isBpAlert(alert: QueueAlertItem): boolean {
  if (alert.readingType) return alert.readingType === "bp";
  return alert.reading.includes("mmHg");
}

function isGlucoseAlert(alert: QueueAlertItem): boolean {
  if (alert.readingType) return alert.readingType === "glucose";
  return alert.rule.startsWith("glucose_") || alert.reading.includes("mg/dL");
}

function udsGaps(result: CareIqDayResult, familyId: string): string[] {
  const data = result.uds as { rows?: Array<{ patientId: string; gapsDue: string[] }> };
  return data.rows?.find((r) => r.patientId === familyId)?.gapsDue || [];
}

function sameDay(iso: string, day: string): boolean {
  return iso.slice(0, 10) === day;
}

function currentFamilyMatch(alerts: FamilyAlert[], day: string, metrics: string[]): FamilyAlert[] {
  return alerts.filter((alert) => sameDay(alert.fired_at, day) && metrics.includes(alert.metric));
}

export function scoreDay(
  families: Family[],
  readings: DayReading[],
  clinicResults: CareIqDayResult[],
  familyAlerts: Map<string, FamilyAlert[]>,
): ScoreItem[] {
  const byFamily = new Map(readings.map((r) => [r.familyId, r]));
  const clinicByKey = new Map(clinicResults.map((c) => [c.clinicKey, c]));
  const out: ScoreItem[] = [];

  for (const family of families) {
    const reading = byFamily.get(family.familyId);
    const clinic = clinicByKey.get(family.clinicKey);
    if (!reading || !clinic) continue;
    const alerts = queueItems(clinic).filter((a) => a.patientId === family.familyId);
    const todayAlerts = alerts.filter((a) => a.recordedOn === reading.day);
    const currentFamily = familyAlerts.get(family.familyId) || [];

    const expectBp = reading.groundTruth.bpSevere || reading.groundTruth.bpStage2;
    const flaggedBp = alerts.some((a) => isBpAlert(a) && (a.rule.startsWith("bp_") || a.rule === "clinic_threshold"));
    const todayBpAlert = todayAlerts.some((a) => isBpAlert(a));
    if (expectBp && flaggedBp) {
      out.push({ familyId: family.familyId, clinicKey: family.clinicKey, kind: "catch", problem: "blood_pressure", detail: `CareIQ has an open BP alert while today's reading is ${reading.systolic}/${reading.diastolic}.`, sourceIds: ["aha_bp", "cms165"] });
    } else if (expectBp && !flaggedBp) {
      out.push({ familyId: family.familyId, clinicKey: family.clinicKey, kind: "miss", problem: "blood_pressure", detail: `Ground truth BP ${reading.systolic}/${reading.diastolic} met the AHA stage 2 line and CareIQ has no open BP alert.`, sourceIds: ["aha_bp"] });
    } else if (!expectBp && todayBpAlert && reading.systolic < 140 && reading.diastolic < 90) {
      out.push({ familyId: family.familyId, clinicKey: family.clinicKey, kind: "false_alarm", problem: "blood_pressure", detail: `CareIQ created a BP alert today while BP ${reading.systolic}/${reading.diastolic} was below the stage 2 line.`, sourceIds: ["aha_bp"] });
    }

    const expectGlu = reading.groundTruth.glucoseLow || reading.groundTruth.glucoseHighClinic || reading.groundTruth.glucoseVeryHigh;
    const flaggedGlu = alerts.some((a) => isGlucoseAlert(a));
    const gluSources = glucoseSourceIds(reading);
    if (expectGlu && flaggedGlu) {
      out.push({ familyId: family.familyId, clinicKey: family.clinicKey, kind: "catch", problem: "glucose", detail: `CareIQ has an open glucose alert while today's reading is ${reading.glucose} mg/dL.`, sourceIds: gluSources });
    } else if (expectGlu && !flaggedGlu) {
      const line = reading.groundTruth.glucoseLow
        ? "the ADA low glucose line under 70 mg/dL"
        : "CareIQ clinic default high glucose line of 180 mg/dL, which matches the ADA postprandial goal of under 180 mg/dL";
      out.push({ familyId: family.familyId, clinicKey: family.clinicKey, kind: "miss", problem: "glucose", detail: `Ground truth glucose ${reading.glucose} mg/dL crossed ${line} and CareIQ has no open glucose alert.`, sourceIds: gluSources });
    }

    if (reading.groundTruth.a1cPoorControl) {
      const gaps = udsGaps(clinic, family.familyId);
      const caught = gaps.some((g) => g.startsWith("CMS122"));
      out.push({
        familyId: family.familyId,
        clinicKey: family.clinicKey,
        kind: caught ? "catch" : "miss",
        problem: "a1c",
        detail: caught ? "UDS panel marked CMS122 poor control." : "A1C over 9 was not marked as a CMS122 gap.",
        sourceIds: ["cms122", "ada_a1c"],
      });
    }

    if (family.trajectory === "screening_gap") {
      const gaps = udsGaps(clinic, family.familyId);
      const caught = gaps.length > 0;
      out.push({
        familyId: family.familyId,
        clinicKey: family.clinicKey,
        kind: caught ? "catch" : "miss",
        problem: "screening_gap",
        detail: caught ? `UDS listed gaps: ${gaps.join("; ")}` : "Screening gap ground truth was not listed on the UDS panel.",
        sourceIds: ["uspstf_crc", "uspstf_breast", "uspstf_cervical"],
      });
    }

    if (expectBp) {
      const matched = currentFamilyMatch(currentFamily, reading.day, ["Home reading out of range", "Clinic alert", "Blood Pressure"]);
      if (matched.length === 0) {
        out.push({
          familyId: family.familyId,
          clinicKey: family.clinicKey,
          kind: "miss",
          problem: "family_alert",
          detail: "No CareCircle alert fired today for this high BP reading.",
          sourceIds: ["aha_bp"],
        });
      } else {
        out.push({
          familyId: family.familyId,
          clinicKey: family.clinicKey,
          kind: "catch",
          problem: "family_alert",
          detail: `CareCircle fired today: ${[...new Set(matched.map((a) => a.metric))].join(", ")}.`,
          sourceIds: ["aha_bp"],
        });
      }
    }
  }
  return out;
}

export function sourceList(ids: string[]) {
  return ids.map((id) => SOURCES[id]).filter(Boolean);
}
