import type { DayReading } from "./generator";
import type { Family } from "./population";
import type { CareIqDayResult } from "./careiq-run";
import { SOURCES } from "./sources";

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

export function scoreDay(
  families: Family[],
  readings: DayReading[],
  clinicResults: CareIqDayResult[],
  circleFlags: Map<string, string[]>,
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
    const familyMetrics = [...new Set(circleFlags.get(family.familyId) || [])];

    const expectBp = reading.groundTruth.bpSevere || reading.groundTruth.bpStage2;
    const flaggedBp = [...rules].some((r) => r.startsWith("bp_") || r === "clinic_threshold") &&
      alerts.some((a) => a.reading.includes("/"));
    const todayBpAlert = todayAlerts.some((a) => a.reading.includes("/"));
    if (expectBp && flaggedBp) {
      out.push({ familyId: family.familyId, clinicKey: family.clinicKey, kind: "catch", problem: "blood_pressure", detail: `CareIQ has an open BP alert while today's reading is ${reading.systolic}/${reading.diastolic}.`, sourceIds: ["aha_bp", "cms165"] });
    } else if (expectBp && !flaggedBp) {
      out.push({ familyId: family.familyId, clinicKey: family.clinicKey, kind: "miss", problem: "blood_pressure", detail: `Ground truth BP ${reading.systolic}/${reading.diastolic} met a stage 2 or severe line and CareIQ has no open BP alert.`, sourceIds: ["aha_bp"] });
    } else if (!expectBp && todayBpAlert && reading.systolic < 140 && reading.diastolic < 90) {
      out.push({ familyId: family.familyId, clinicKey: family.clinicKey, kind: "false_alarm", problem: "blood_pressure", detail: `CareIQ created a BP alert today while BP ${reading.systolic}/${reading.diastolic} was below the stage 2 line.`, sourceIds: ["aha_bp"] });
    }

    const expectGlu = reading.groundTruth.glucoseLow || reading.groundTruth.glucoseHighClinic || reading.groundTruth.glucoseVeryHigh;
    const flaggedGlu = alerts.some((a) => a.rule.startsWith("glucose_") || (a.rule === "clinic_threshold" && !a.reading.includes("/")));
    if (expectGlu && flaggedGlu) {
      out.push({ familyId: family.familyId, clinicKey: family.clinicKey, kind: "catch", problem: "glucose", detail: `CareIQ has an open glucose alert while today's reading is ${reading.glucose} mg/dL.`, sourceIds: ["ada_hypo", "ada_soc6"] });
    } else if (expectGlu && !flaggedGlu) {
      out.push({ familyId: family.familyId, clinicKey: family.clinicKey, kind: "miss", problem: "glucose", detail: `Ground truth glucose ${reading.glucose} mg/dL crossed a cited line and CareIQ has no open glucose alert.`, sourceIds: ["ada_hypo", "ada_soc6"] });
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

    if ((reading.groundTruth.bpSevere || reading.groundTruth.bpStage2) && familyMetrics.length === 0) {
      out.push({
        familyId: family.familyId,
        clinicKey: family.clinicKey,
        kind: "miss",
        problem: "family_alert",
        detail: "Family side showed no CareCircle alert after a high BP day.",
        sourceIds: ["aha_bp"],
      });
    } else if ((reading.groundTruth.bpSevere || reading.groundTruth.bpStage2) && familyMetrics.length > 0) {
      out.push({
        familyId: family.familyId,
        clinicKey: family.clinicKey,
        kind: "catch",
        problem: "family_alert",
        detail: `CareCircle family read returned: ${familyMetrics.join(", ")}.`,
        sourceIds: ["aha_bp"],
      });
    }
  }
  return out;
}

export function sourceList(ids: string[]) {
  return ids.map((id) => SOURCES[id]).filter(Boolean);
}
