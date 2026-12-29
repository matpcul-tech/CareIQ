/**
 * App issues found while running the real CareIQ and CareCircle paths.
 * User-facing problems are listed separately from simulation probe notes.
 * These are reported, not patched, in this simulation PR.
 */

import type { CareIqDayResult } from "./careiq-run";
import type { DayReading } from "./generator";
import type { Family } from "./population";
import type { WearableGap } from "./wearable-trends";

export interface AppIssue {
  id: string;
  app: "CareIQ" | "CareCircle" | "CareIQ to CareCircle";
  severity: "error" | "broken_flow" | "gap";
  title: string;
  detail: string;
  evidence: string;
}

export interface ProbeNote {
  id: string;
  title: string;
  detail: string;
  evidence: string;
}

export function collectIssues(input: {
  families: Family[];
  readings: DayReading[];
  clinics: CareIqDayResult[];
  circlePost: Map<string, { status: number; flagged: boolean; metrics: string[] }>;
  circleGet: Map<string, { status: number; metrics: string[] }>;
  workerErrors: string[];
  wearableGaps?: WearableGap[];
}): { issues: AppIssue[]; probes: ProbeNote[] } {
  const issues: AppIssue[] = [];
  const probes: ProbeNote[] = [];
  probes.push({
    id: "probe-alerts-route-writes-family-table",
    title: "Simulation probe: CareCircle /api/alerts writes Blood Pressure and A1C rows into care_circle_alerts",
    detail: "CareIQ home readings do not call /api/alerts. The family page reads GET /api/circle/alerts. The simulation reads that route before the probe post so probe rows do not hide the CareIQ family alerts.",
    evidence: "Probe posts run after the family alert read.",
  });
  const ignored = input.clinics.flatMap((c) => c.ignoredKinds);
  const coerced = ignored.filter((row) => row.requested !== "bp" && row.storedKind === "bp");
  if (coerced.length > 0) {
    probes.push({
      id: "probe-reading-kind-coerced",
      title: "Simulation probe: unsupported clinic reading kinds are stored as blood pressure",
      detail: "The clinic HTTP reading action stores any kind other than glucose as bp. The simulation posted heart rate, steps, sleep, and weight only as a probe. The clinic UI sends bp and glucose, so this is not scored as a normal user flow.",
      evidence: `${coerced.length} probe posts. Example: ${coerced[0].familyId} requested ${coerced[0].requested} and stored kind ${coerced[0].storedKind}.`,
    });
  }

  const notifyMiss = input.clinics.flatMap((c) => c.familyNotifyMisses);
  if (notifyMiss.length > 0) {
    issues.push({
      id: "careiq-family-notify-miss",
      app: "CareIQ to CareCircle",
      severity: "broken_flow",
      title: "Some clinic queue alerts did not produce a family in-app row",
      detail: "CareIQ writes care_circle_alerts only when a queue alert is created and the clinic patient has a UUID patient_id. Repeated noncritical rules are skipped while an earlier alert stays open.",
      evidence: notifyMiss.slice(0, 5).map((m) => `${m.familyId}: ${m.reason}`).join(" | "),
    });
  }

  for (const reading of input.readings) {
    if (reading.systolic === 140 || reading.diastolic === 90) {
      const post = input.circlePost.get(reading.familyId);
      if (post && !post.metrics.includes("Blood Pressure")) {
        probes.push({
          id: `probe-carecircle-bp-boundary-${reading.familyId}`,
          title: "Simulation probe: CareCircle /api/alerts uses strict greater-than 140/90",
          detail: "CareIQ does not post home vitals to CareCircle /api/alerts. The simulation posted this reading only as a probe. Family alerts come from care_circle_alerts rows written by notifyCircle and read by GET /api/circle/alerts.",
          evidence: `${reading.familyId} BP ${reading.systolic}/${reading.diastolic}. Probe flagged=${post.flagged}.`,
        });
      }
    }
    if (reading.glucose < 70 || reading.glucose >= 180) {
      const post = input.circlePost.get(reading.familyId);
      if (post && post.status === 200 && post.metrics.every((m) => m !== "Glucose" && m !== "Blood Glucose")) {
        probes.push({
          id: `probe-carecircle-glucose-ignored-${reading.familyId}`,
          title: "Simulation probe: CareCircle /api/alerts does not evaluate home glucose",
          detail: "The simulation posted glucose to CareCircle /api/alerts. CareIQ home readings do not use that route. The family page reads GET /api/circle/alerts.",
          evidence: `${reading.familyId} glucose ${reading.glucose} mg/dL. Probe metrics: ${(post.metrics || []).join(", ") || "none"}.`,
        });
      }
    }
    if (reading.a1c != null && reading.a1c > 6.4 && reading.a1c <= 9) {
      const post = input.circlePost.get(reading.familyId);
      if (post?.metrics.includes("A1C")) {
        probes.push({
          id: `probe-threshold-mismatch-a1c-${reading.familyId}`,
          title: "Simulation probe: CareCircle /api/alerts flags A1C over 6.4",
          detail: "This A1C flag came from the simulation posting vitals to CareCircle /api/alerts. It is not the family alert path CareIQ uses.",
          evidence: `${reading.familyId} A1C ${reading.a1c}.`,
        });
      }
    }
  }

  const glucoseMiss = input.readings.some((reading) =>
    (reading.groundTruth.glucoseHighClinic || reading.groundTruth.glucoseVeryHigh || reading.groundTruth.glucoseLow) &&
    !(input.clinics.flatMap((c) => ((c.alerts as { items?: Array<{ patientId: string; rule: string; reading: string; readingType?: string }> }).items) || [])
      .some((a) => a.patientId === reading.familyId && (a.readingType === "glucose" || a.rule.startsWith("glucose_") || a.reading.includes("mg/dL")))),
  );
  if (glucoseMiss) {
    issues.push({
      id: "careiq-clinic-threshold-shared-rule",
      app: "CareIQ",
      severity: "gap",
      title: "An open clinic_threshold alert can hide a later glucose or BP threshold alert",
      detail: "raiseAlertForReading skips a new noncritical alert when the same rule is already open for that patient. BP and glucose both use clinic_threshold.",
      evidence: "A high or low glucose reading had no open CareIQ glucose alert while a clinic_threshold alert could already be open.",
    });
  }

  for (const family of input.families) {
    const get = input.circleGet.get(family.familyId);
    if (get && get.status !== 200) {
      issues.push({
        id: `carecircle-family-read-${family.familyId}`,
        app: "CareCircle",
        severity: "error",
        title: "Family alert read failed",
        detail: "GET /api/circle/alerts did not return 200 for a fictional caregiver.",
        evidence: `${family.familyId} status ${get.status}`,
      });
    }
  }

  for (const err of input.workerErrors) {
    issues.push({
      id: `carecircle-worker-${issues.length}`,
      app: "CareCircle",
      severity: "error",
      title: "CareCircle worker error",
      detail: err.slice(0, 500),
      evidence: "Worker process output",
    });
  }

  for (const gap of input.wearableGaps || []) {
    issues.push({
      id: gap.id,
      app: "CareIQ",
      severity: "gap",
      title: gap.title,
      detail: gap.detail,
      evidence: gap.evidence,
    });
  }

  const seen = new Set<string>();
  return {
    issues: issues.filter((issue) => {
      if (seen.has(issue.title)) return false;
      seen.add(issue.title);
      return true;
    }),
    probes: probes.filter((probe) => {
      if (seen.has(probe.title)) return false;
      seen.add(probe.title);
      return true;
    }),
  };
}
