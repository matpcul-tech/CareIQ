/**
 * Wearable trend checks for the daily report.
 * Unsupported wearable alerts are app gaps, not scored misses.
 */

import { deviceFor, DEVICES, type TrendStory } from "./devices";
import type { Family } from "./population";
import type { StoredWearableDay, WearableDayResult } from "./wearable-day";

export interface WearableFinding {
  familyId: string;
  story: TrendStory | "missed_wear" | "import_match" | "import_error";
  detail: string;
  sourceIds: string[];
  surfacedByCareIq: boolean;
  surfacedByCareCircle: boolean;
}

export interface WearableGap {
  id: string;
  title: string;
  detail: string;
  evidence: string;
}

function recent(history: StoredWearableDay[], familyId: string, day: string, count: number): StoredWearableDay[] {
  return history
    .filter((row) => row.familyId === familyId && row.day <= day)
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(-count);
}

function sleepFloor(age: number): number {
  if (age >= 65) return 7;
  if (age >= 61) return 7;
  return 7;
}

export function evaluateWearableDay(input: {
  day: string;
  families: Family[];
  results: WearableDayResult[];
  history: StoredWearableDay[];
  careIqAlertText: Map<string, string[]>;
  careCircleMetrics: Map<string, string[]>;
}): { findings: WearableFinding[]; gaps: WearableGap[] } {
  const findings: WearableFinding[] = [];
  const gaps: WearableGap[] = [];
  const resultBy = new Map(input.results.map((row) => [row.familyId, row]));

  for (const family of input.families) {
    const device = deviceFor(family.familyId);
    const result = resultBy.get(family.familyId);
    const alerts = (input.careIqAlertText.get(family.familyId) || []).join(" ").toLowerCase();
    const circle = (input.careCircleMetrics.get(family.familyId) || []).join(" ").toLowerCase();
    if (!result) continue;
    if (result.error) {
      findings.push({
        familyId: family.familyId,
        story: "import_error",
        detail: `${device.deviceName} export ${device.fileName} failed: ${result.error}`,
        sourceIds: [],
        surfacedByCareIq: false,
        surfacedByCareCircle: false,
      });
      continue;
    }
    if (result.missed) {
      findings.push({
        familyId: family.familyId,
        story: "missed_wear",
        detail: `${device.deviceName} had a missed wear day. No export was imported.`,
        sourceIds: [],
        surfacedByCareIq: false,
        surfacedByCareCircle: false,
      });
      continue;
    }
    findings.push({
      familyId: family.familyId,
      story: "import_match",
      detail: result.matched
        ? `${device.deviceName} ${device.sourceFormat} export parsed and the stored daily summary matched the generated values.`
        : `${device.deviceName} stored values did not match: ${result.mismatch.join("; ")}`,
      sourceIds: [],
      surfacedByCareIq: false,
      surfacedByCareCircle: false,
    });

    const window = recent(input.history, family.familyId, input.day, 5);
    if (device.trend === "rising_hr" && window.length >= 3) {
      const first = window[0].metrics.heartRate;
      const last = window[window.length - 1].metrics.heartRate;
      if (typeof first === "number" && typeof last === "number" && last - first >= 6) {
        const over = last > 100;
        findings.push({
          familyId: family.familyId,
          story: "rising_hr",
          detail: `Resting heart rate rose from ${first} to ${last} over ${window.length} worn days.${over ? " The latest value is over the AHA resting range of 60 to 100." : " The latest value is still inside the AHA resting range of 60 to 100, and the rise itself is the story."}`,
          sourceIds: ["aha_hr"],
          surfacedByCareIq: /heart|pulse|tachycardia/.test(alerts),
          surfacedByCareCircle: /heart|pulse/.test(circle),
        });
      }
    }
    if (device.trend === "falling_steps" && window.length >= 3) {
      const first = window[0].metrics.steps;
      const last = window[window.length - 1].metrics.steps;
      if (typeof first === "number" && typeof last === "number" && first > 0 && last <= first * 0.75) {
        findings.push({
          familyId: family.familyId,
          story: "falling_steps",
          detail: `Steps fell from ${first} to ${last} over ${window.length} worn days. The Physical Activity Guidelines discuss activity in minutes, not a published step cutoff, so this report treats the drop as a trend story rather than a diagnostic line.`,
          sourceIds: ["hhs_pa"],
          surfacedByCareIq: /step|activity/.test(alerts),
          surfacedByCareCircle: /step|activity/.test(circle),
        });
      }
    }
    if (device.trend === "poor_sleep") {
      const sleep = result.storedMetrics?.sleepHours;
      const floor = sleepFloor(family.age);
      if (typeof sleep === "number" && sleep < floor) {
        findings.push({
          familyId: family.familyId,
          story: "poor_sleep",
          detail: `Stored sleep was ${sleep} hours, under the CDC adult recommendation of ${floor} or more hours for this age.`,
          sourceIds: ["cdc_sleep", "nhlbi_sleep"],
          surfacedByCareIq: /sleep/.test(alerts),
          surfacedByCareCircle: /sleep/.test(circle),
        });
      }
    }
    if (device.trend === "low_spo2") {
      const spo2 = result.storedMetrics?.spo2;
      if (typeof spo2 === "number" && spo2 < 95) {
        findings.push({
          familyId: family.familyId,
          story: "low_spo2",
          detail: `Stored SpO2 was ${spo2} percent. WHO pulse oximetry guidance says a healthy person breathing air at sea level has SpO2 of 95 to 100 percent, and SpO2 under 90 percent is a clinical emergency.`,
          sourceIds: ["who_spo2"],
          surfacedByCareIq: /spo2|oxygen/.test(alerts),
          surfacedByCareCircle: /spo2|oxygen/.test(circle),
        });
      }
    }
  }

  const unsupported = [
    { id: "gap-wearable-hr", metric: "resting heart rate", story: "rising_hr" as const },
    { id: "gap-wearable-steps", metric: "steps", story: "falling_steps" as const },
    { id: "gap-wearable-sleep", metric: "sleep", story: "poor_sleep" as const },
    { id: "gap-wearable-spo2", metric: "SpO2", story: "low_spo2" as const },
    { id: "gap-wearable-hrv", metric: "HRV", story: null },
  ];
  for (const row of unsupported) {
    const related = findings.filter((finding) => finding.story === row.story);
    const surfaced = related.some((finding) => finding.surfacedByCareIq || finding.surfacedByCareCircle);
    if (row.story && related.length === 0) continue;
    if (surfaced) continue;
    gaps.push({
      id: row.id,
      title: `CareIQ and CareCircle have no alert for wearable ${row.metric}`,
      detail: `The importer can store ${row.metric}, but clinic alerts only evaluate blood pressure and glucose, and CareCircle /api/alerts evaluates A1C, LDL, and blood pressure. A wearable ${row.metric} story is listed as an app gap, not a scored miss.`,
      evidence: related.length
        ? related.map((finding) => `${finding.familyId}: ${finding.detail}`).join(" | ")
        : `${DEVICES.filter((device) => device.metrics.includes("hrv")).length} assigned devices can export HRV.`,
    });
  }

  const mismatches = input.results.filter((row) => !row.missed && !row.matched);
  if (mismatches.length > 0) {
    gaps.push({
      id: "gap-wearable-import-mismatch",
      title: "A wearable export did not store the generated values",
      detail: "The simulation parsed each export with CareIQ's importer and compared the decrypted daily summary with the generated values.",
      evidence: mismatches.map((row) => `${row.familyId}: ${row.error || row.mismatch.join("; ")}`).join(" | "),
    });
  }

  return { findings, gaps };
}
