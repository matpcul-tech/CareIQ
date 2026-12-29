import type { DayReading } from "./generator";
import type { Family } from "./population";
import type { CareIqDayResult } from "./careiq-run";
import { glucoseSourceIds, SOURCES } from "./sources";

export interface FamilyAlert {
  metric: string;
  fired_at: string;
  severity?: string;
  recommendation?: string;
}

export const CAREIQ_FAMILY_METRICS = ["Home reading out of range", "Clinic alert", "Missed wellness check-in"];

export interface ScoreItem {
  familyId: string;
  clinicKey: string;
  kind: "catch" | "miss" | "false_alarm";
  problem: string;
  detail: string;
  sourceIds: string[];
}

function queueItems(result: CareIqDayResult): Array<{ patientId: string; rule: string; reading: string; recordedOn: string }> {
  const data = result.alerts as { items?: Array<{ patientId: string; rule: string; reading: string; recordedOn: string }> };
  return data.items || [];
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
    const rules = new Set(alerts.map((a) => a.rule));
    const currentFamily = familyAlerts.get(family.familyId) || [];

    const expectBp = reading.groundTruth.bpSevere || reading.groundTruth.bpStage2;
    const flaggedBp = [...rules].some((r) => r.startsWith("bp_") || r === "clinic_threshold") &&
      alerts.some((a) => a.reading.includes("/"));
    const todayBpAlert = todayAlerts.some((a) => a.reading.includes("/"));
    if (expectBp && flaggedBp) {
      out.push({ familyId: family.familyId, clinicKey: family.clinicKey, kind: "catch", problem: "blood_pressure", detail: `CareIQ has an open BP alert while today's reading is ${reading.systolic}/${reading.diastolic}.`, sourceIds: ["aha_bp", "cms165"] });
    } else if (expectBp && !flaggedBp) {
      out.push({ familyId: family.familyId, clinicKey: family.clinicKey, kind: "miss", problem: "blood_pressure", detail: `Ground truth BP ${reading.systolic}/${reading.diastolic} met the AHA stage 2 line and CareIQ has no open BP alert.`, sourceIds: ["aha_bp"] });
    } else if (!expectBp && todayBpAlert && reading.systolic < 140 && reading.diastolic < 90) {
      out.push({ familyId: family.familyId, clinicKey: family.clinicKey, kind: "false_alarm", problem: "blood_pressure", detail: `CareIQ created a BP alert today while BP ${reading.systolic}/${reading.diastolic} was below the stage 2 line.`, sourceIds: ["aha_bp"] });
    }

    const expectGlu = reading.groundTruth.glucoseLow || reading.groundTruth.glucoseHighClinic || reading.groundTruth.glucoseVeryHigh;
    const flaggedGlu = alerts.some((a) => a.rule.startsWith("glucose_") || (a.rule === "clinic_threshold" && !a.reading.includes("/")));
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
      const matched = currentFamilyMatch(currentFamily, reading.day, CAREIQ_FAMILY_METRICS);
      if (matched.length === 0) {
        out.push({
          familyId: family.familyId,
          clinicKey: family.clinicKey,
          kind: "miss",
          problem: "family_alert",
          detail: "GET /api/circle/alerts returned no new CareIQ family alert today for this high BP reading. The family page may still show an earlier Home reading out of range or Clinic alert.",
          sourceIds: ["aha_bp"],
        });
      } else {
        const shown = matched.map((alert) => `${alert.metric}${alert.recommendation ? `: ${alert.recommendation}` : ""}`);
        out.push({
          familyId: family.familyId,
          clinicKey: family.clinicKey,
          kind: "catch",
          problem: "family_alert",
          detail: `The family page shows ${[...new Set(shown)].join(" ")}`,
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
