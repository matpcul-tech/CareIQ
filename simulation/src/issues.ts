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
        issues.push({
          id: `carecircle-bp-boundary-${reading.familyId}`,
          app: "CareCircle",
          severity: "gap",
          title: "CareCircle alert intake uses strict greater-than 140/90",
          detail: "CareIQ clinic thresholds flag BP at or above 140/90. CareCircle /api/alerts flags only values over 140 systolic or over 90 diastolic.",
          evidence: `${reading.familyId} BP ${reading.systolic}/${reading.diastolic}. CareCircle flagged=${post.flagged}.`,
        });
      }
    }
    if (reading.glucose < 70 || reading.glucose >= 180) {
      const post = input.circlePost.get(reading.familyId);
      if (post && post.status === 200 && post.metrics.every((m) => m !== "Glucose" && m !== "Blood Glucose")) {
        issues.push({
          id: `carecircle-glucose-ignored-${reading.familyId}`,
          app: "CareCircle",
          severity: "gap",
          title: "CareCircle /api/alerts does not evaluate home glucose",
          detail: "The simulation posted glucose to CareCircle /api/alerts. The signed intake evaluates A1C, LDL, and blood pressure only, so the glucose value was ignored.",
          evidence: `${reading.familyId} glucose ${reading.glucose} mg/dL. CareCircle metrics: ${(post.metrics || []).join(", ") || "none"}.`,
        });
      }
    }
    if (reading.a1c != null && reading.a1c > 6.4 && reading.a1c <= 9) {
      const post = input.circlePost.get(reading.familyId);
      if (post?.metrics.includes("A1C")) {
        issues.push({
          id: `threshold-mismatch-a1c-${reading.familyId}`,
          app: "CareIQ to CareCircle",
          severity: "gap",
          title: "CareCircle flags A1C over 6.4 while CareIQ clinic poor control uses over 9",
          detail: "CareCircle uses its own A1C default of over 6.4. ADA diagnosis uses 6.5 percent or higher. CMS122 poor control uses over 9 percent.",
          evidence: `${reading.familyId} A1C ${reading.a1c}.`,
        });
      }
    }
  }

  const glucoseMiss = input.readings.some((reading) =>
    (reading.groundTruth.glucoseHighClinic || reading.groundTruth.glucoseVeryHigh || reading.groundTruth.glucoseLow) &&
    !(input.clinics.flatMap((c) => ((c.alerts as { items?: Array<{ patientId: string; rule: string; reading: string }> }).items) || [])
      .some((a) => a.patientId === reading.familyId && (a.rule.startsWith("glucose_") || (a.rule === "clinic_threshold" && !a.reading.includes("/"))))),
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
    probes,
  };
}
