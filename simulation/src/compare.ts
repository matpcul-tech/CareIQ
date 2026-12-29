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

type QueueAlertItem = { patientId: string; rule: string; reading: string; recordedOn: string; createdAt?: string; readingType?: "bp" | "glucose" };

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

function familyAlertForClinicRule(rule: string): string {
  return rule === "clinic_threshold" ? "Clinic alert" : "Home reading out of range";
}

function scoreFamilyAlerts(input: {
  familyId: string;
  clinicKey: string;
  day: string;
  label: string;
  openAlerts: QueueAlertItem[];
  familyAlerts: FamilyAlert[];
  sourceIds: string[];
}): ScoreItem | null {
  const newToday = input.openAlerts.filter((alert) => sameDay(alert.createdAt || alert.recordedOn, input.day));
  const familyShown = input.familyAlerts.filter((alert) => CAREIQ_FAMILY_METRICS.includes(alert.metric));
  const corresponding = familyShown.filter((alert) =>
    input.openAlerts.some((clinicAlert) => alert.metric === familyAlertForClinicRule(clinicAlert.rule)),
  );
  const matchingToday = familyShown.filter((alert) =>
    sameDay(alert.fired_at, input.day) &&
    newToday.some((clinicAlert) => alert.metric === familyAlertForClinicRule(clinicAlert.rule)),
  );
  if (newToday.length > 0 && matchingToday.length === 0) {
    return {
      familyId: input.familyId,
      clinicKey: input.clinicKey,
      kind: "miss",
      problem: "family_alert",
      detail: `Miss: a new CareIQ ${input.label} clinic alert was created today without a matching family alert.`,
      sourceIds: input.sourceIds,
    };
  }
  if (familyShown.length === 0) {
    return {
      familyId: input.familyId,
      clinicKey: input.clinicKey,
      kind: "miss",
      problem: "family_alert",
      detail: `Miss: this flagged ${input.label} problem has no family alert at all.`,
      sourceIds: input.sourceIds,
    };
  }
  if (input.openAlerts.length > 0 && corresponding.length > 0) {
    const shown = corresponding[0];
    return {
      familyId: input.familyId,
      clinicKey: input.clinicKey,
      kind: "catch",
      problem: "family_alert",
      detail: `Catch: the family page shows ${shown.metric}${shown.recommendation ? `. ${shown.recommendation.replace(/\.$/, "")}` : ""}, which corresponds to the open CareIQ ${input.label} clinic alert.`,
      sourceIds: input.sourceIds,
    };
  }
  return null;
}

function udsGaps(result: CareIqDayResult, familyId: string): string[] {
  const data = result.uds as { rows?: Array<{ patientId: string; gapsDue: string[] }> };
  return data.rows?.find((r) => r.patientId === familyId)?.gapsDue || [];
}

function sameDay(iso: string, day: string): boolean {
  return iso.slice(0, 10) === day;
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
      const scored = scoreFamilyAlerts({
        familyId: family.familyId,
        clinicKey: family.clinicKey,
        day: reading.day,
        label: "blood pressure",
        openAlerts: alerts.filter((alert) => isBpAlert(alert)),
        familyAlerts: currentFamily,
        sourceIds: ["aha_bp"],
      });
      if (scored) out.push(scored);
    }

    if (expectGlu) {
      const scored = scoreFamilyAlerts({
        familyId: family.familyId,
        clinicKey: family.clinicKey,
        day: reading.day,
        label: "glucose",
        openAlerts: alerts.filter((alert) => isGlucoseAlert(alert)),
        familyAlerts: currentFamily,
        sourceIds: gluSources,
      });
      if (scored) out.push(scored);
    }
  }
  return out;
}

export function sourceList(ids: string[]) {
  return ids.map((id) => SOURCES[id]).filter(Boolean);
}
