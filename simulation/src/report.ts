import { SOURCES } from "./sources";
import type { ScoreItem } from "./compare";
import type { AppIssue, ProbeNote } from "./issues";
import type { FamilyAlert } from "./compare";
import type { Family } from "./population";
import type { DayReading } from "./generator";
import type { CareIqDayResult } from "./careiq-run";
import { CLINICS, populationSummary } from "./population";
import { DEVICES, deviceSummary } from "./devices";
import type { WearableFinding } from "./wearable-trends";
import type { WearableDayResult } from "./wearable-day";

export interface DailyReport {
  banner: string;
  disclaimer: string;
  day: string;
  historyDays: number;
  population: ReturnType<typeof populationSummary>;
  clinics: Array<{
    key: string;
    name: string;
    openAlerts: number;
    followUps: number;
    families: Array<{
      familyId: string;
      patientName: string;
      reading: DayReading;
      careiqAlerts: string[];
      careGaps: string[];
      followUp: boolean;
      familyAlerts: string[];
    }>;
  }>;
  catches: ScoreItem[];
  misses: ScoreItem[];
  falseAlarms: ScoreItem[];
  appIssues: AppIssue[];
  probeNotes: ProbeNote[];
  familyDelivery: {
    dryRunAlerts: number;
    smsWouldSend: number;
    skippedViewer: number;
    skippedNotOptedIn: number;
    skippedOptOut: number;
    skippedRateLimit: number;
    liveSends: number;
  };
  wearables: {
    devices: number;
    formats: string[];
    types: string[];
    imported: number;
    matched: number;
    missed: number;
    rows: WearableDayResult[];
    findings: WearableFinding[];
  };
  sources: typeof SOURCES;
}

function noDash(text: string): string {
  return text.replace(/\u2014/g, ",").replace(/\u2013/g, "-");
}

export function buildReport(input: {
  day: string;
  historyDays: number;
  families: Family[];
  readings: DayReading[];
  clinics: CareIqDayResult[];
  scores: ScoreItem[];
  issues: AppIssue[];
  probes: ProbeNote[];
  familyAlerts: Map<string, FamilyAlert[]>;
  wearableResults?: WearableDayResult[];
  wearableFindings?: WearableFinding[];
  familyDelivery?: DailyReport["familyDelivery"];
}): DailyReport {
  const readingBy = new Map(input.readings.map((r) => [r.familyId, r]));
  const clinicBy = new Map(input.clinics.map((c) => [c.clinicKey, c]));
  return {
    banner: "SIMULATION ONLY. All patients, clinics, and readings are fictional.",
    disclaimer: "This report is a software exercise. It is not clinical validation, not a diagnosis, and not a measure of real-world care quality.",
    day: input.day,
    historyDays: input.historyDays,
    population: populationSummary(input.families),
    clinics: CLINICS.map((clinic) => {
      const result = clinicBy.get(clinic.key);
      const alerts = ((result?.alerts as { items?: Array<{ patientId: string; rule: string; reading: string }> })?.items) || [];
      const follow = (result?.followUps as Array<{ patientId: string; done: boolean }>) || [];
      const udsRows = ((result?.uds as { rows?: Array<{ patientId: string; gapsDue: string[] }> })?.rows) || [];
      return {
        key: clinic.key,
        name: clinic.name,
        openAlerts: alerts.length,
        followUps: follow.filter((f) => !f.done).length,
        families: input.families.filter((f) => f.clinicKey === clinic.key).map((family) => {
          const reading = readingBy.get(family.familyId)!;
          return {
            familyId: family.familyId,
            patientName: family.patientName,
            reading,
            careiqAlerts: alerts.filter((a) => a.patientId === family.familyId).map((a) => `${a.rule} ${a.reading}`),
            careGaps: udsRows.find((r) => r.patientId === family.familyId)?.gapsDue || [],
            followUp: follow.some((f) => f.patientId === family.familyId && !f.done),
            familyAlerts: (input.familyAlerts.get(family.familyId) || [])
              .slice(0, 3)
              .map((alert) => `${alert.fired_at.slice(0, 10)} ${alert.metric}${alert.severity ? ` (${alert.severity})` : ""}${alert.recommendation ? `. ${alert.recommendation.replace(/\.$/, "")}` : ""}`),
          };
        }),
      };
    }),
    catches: input.scores.filter((s) => s.kind === "catch"),
    misses: input.scores.filter((s) => s.kind === "miss"),
    falseAlarms: input.scores.filter((s) => s.kind === "false_alarm"),
    appIssues: input.issues,
    probeNotes: input.probes,
    wearables: {
      devices: deviceSummary().families,
      formats: deviceSummary().formats,
      types: deviceSummary().types,
      imported: (input.wearableResults || []).filter((row) => row.stored).length,
      matched: (input.wearableResults || []).filter((row) => row.matched).length,
      missed: (input.wearableResults || []).filter((row) => row.missed).length,
      rows: input.wearableResults || [],
      findings: input.wearableFindings || [],
    },
    familyDelivery: input.familyDelivery || {
      dryRunAlerts: 0,
      smsWouldSend: 0,
      skippedViewer: 0,
      skippedNotOptedIn: 0,
      skippedOptOut: 0,
      skippedRateLimit: 0,
      liveSends: 0,
    },
    sources: SOURCES,
  };
}

export function renderMarkdown(report: DailyReport): string {
  const lines: string[] = [];
  lines.push(`# Daily simulation report for ${report.day}`);
  lines.push("");
  lines.push(report.banner);
  lines.push("");
  lines.push(report.disclaimer);
  lines.push("");
  lines.push(`History days on file before this report: ${report.historyDays}.`);
  lines.push(`Clinics: ${report.population.clinics}. Families: ${report.population.families}.`);
  lines.push(`Hypertension flags in this fictional panel: ${report.population.hypertension_count} of ${report.population.families} (${report.population.hypertension_share} percent).`);
  lines.push(`Diabetes flags in this fictional panel: ${report.population.diabetes_count} of ${report.population.families} (${report.population.diabetes_share} percent).`);
  lines.push("");
  lines.push("## Per clinic and family");
  for (const clinic of report.clinics) {
    lines.push("");
    lines.push(`### ${clinic.name}`);
    lines.push(`Open CareIQ alerts: ${clinic.openAlerts}. Open follow-up rows: ${clinic.followUps}.`);
    for (const family of clinic.families) {
      const r = family.reading;
      lines.push("");
      lines.push(`#### ${family.familyId} ${family.patientName}`);
      lines.push(`Readings: BP ${r.systolic}/${r.diastolic}, glucose ${r.glucose} mg/dL, heart rate ${r.heartRate}, steps ${r.steps}, sleep ${r.sleepHours} h, weight ${r.weightLb} lb${r.a1c != null ? `, A1C ${r.a1c}` : ""}${r.ldl != null ? `, LDL ${r.ldl}` : ""}.`);
      lines.push(`Ground truth: ${r.groundTruth.problems.join(", ") || "no flagged problem today"}.`);
      lines.push(`CareIQ clinic alerts from /api/clinic home readings: ${family.careiqAlerts.join("; ") || "none"}. These alerts are not produced by the wearable export.`);
      lines.push(`Care gaps: ${family.careGaps.join("; ") || "none"}.`);
      lines.push(`Follow-up list: ${family.followUp ? "yes" : "no"}.`);
      const uniqueFamily = [...new Set(family.familyAlerts)];
      lines.push(`Family alerts the caregiver sees from GET /api/circle/alerts: ${uniqueFamily.join(" | ") || "none"}.`);
    }
  }
  const section = (title: string, rows: ScoreItem[]) => {
    lines.push("");
    lines.push(`## ${title}`);
    if (rows.length === 0) lines.push("None today.");
    for (const row of rows) {
      const cites = row.sourceIds.map((id) => SOURCES[id]?.url).filter(Boolean).join(" ");
      lines.push(`- ${row.familyId} ${row.problem}: ${row.detail} Sources: ${cites}`);
    }
  };
  section("Catches", report.catches);
  section("Misses", report.misses);
  section("False alarms", report.falseAlarms);
  lines.push("");
  lines.push("## Family alert delivery");
  lines.push("SIMULATION ONLY. CAREIQ_CIRCLE_ALERT_SENDING stays off. No SMS or email is sent.");
  lines.push(`Critical alerts with a dry run: ${report.familyDelivery.dryRunAlerts}.`);
  lines.push(`Texts that would have been sent: ${report.familyDelivery.smsWouldSend}.`);
  lines.push(`Viewers skipped: ${report.familyDelivery.skippedViewer}. Not opted in: ${report.familyDelivery.skippedNotOptedIn}. Opted out: ${report.familyDelivery.skippedOptOut}. Held by the repeat limit: ${report.familyDelivery.skippedRateLimit}.`);
  lines.push(`Live sends recorded: ${report.familyDelivery.liveSends}. This must stay 0.`);
  lines.push("");
  lines.push("## Wearables");
  lines.push("Exports are simplified files in formats CareIQ's importer accepts. They are not full vendor archives.");
  lines.push("Storage uses the encrypted summary shape and production wearable_data columns. The /api/onboard/upload route was not called because it needs a Next.js request scope and cookie session, and Next request storage is not available in this isolated simulation runtime.");
  lines.push("Live wearable_data still allows only fitbit, apple_watch, garmin, samsung, google_fit, and generic. Other device names stay in the encrypted summary, and the column stores generic when the live check rejects the label.");
  lines.push(`Named fake devices: ${report.wearables.devices} of ${report.population.families}.`);
  lines.push(`Export formats used: ${report.wearables.formats.join(", ") || "none"}.`);
  lines.push(`Device types used: ${report.wearables.types.join(", ") || "none"}.`);
  lines.push(`Exports imported today: ${report.wearables.imported}. Stored summaries matching generated values: ${report.wearables.matched}. Missed wear days: ${report.wearables.missed}.`);
  for (const device of DEVICES) {
    const row = report.wearables.rows.find((item) => item.familyId === device.familyId);
    if (!row) {
      lines.push(`- ${device.familyId} ${device.deviceName}: no wearable result today.`);
      continue;
    }
    if (row.missed) {
      lines.push(`- ${device.familyId} ${device.deviceName} (${device.deviceType}, ${device.sourceFormat}): missed wear day.`);
      continue;
    }
    const stored = row.storedMetrics;
    const bits = stored
      ? [
          stored.heartRate != null ? `heart rate ${stored.heartRate}` : "",
          stored.steps != null ? `steps ${stored.steps}` : "",
          stored.sleepHours != null ? `sleep ${stored.sleepHours} h` : "",
          stored.spo2 != null ? `SpO2 ${stored.spo2}` : "",
          stored.hrv != null ? `HRV ${stored.hrv}` : "",
          stored.bpSystolic != null ? `BP ${stored.bpSystolic}/${stored.bpDiastolic}` : "",
          stored.glucose != null ? `glucose ${stored.glucose} mg/dL` : "",
          stored.weightLb != null ? `weight ${stored.weightLb} lb` : "",
        ].filter(Boolean).join(", ")
      : "none";
    lines.push(`- ${device.familyId} ${device.deviceName} (${device.deviceType}, ${device.sourceFormat}, ${device.fileName}): parsed ${row.parsed ? "yes" : "no"}, stored match ${row.matched ? "yes" : "no"}. Stored: ${bits}.`);
  }
  lines.push("");
  lines.push("### Wearable trend stories");
  const stories = report.wearables.findings.filter((finding) => finding.story !== "import_match" && finding.story !== "missed_wear");
  if (stories.length === 0) lines.push("No wearable trend story crossed its cited line today.");
  for (const finding of stories) {
    const cites = finding.sourceIds.map((id) => SOURCES[id]?.url).filter(Boolean).join(" ");
    lines.push(`- ${finding.familyId} ${finding.story}: ${finding.detail} There is no CareIQ or CareCircle alert for this wearable metric. Sources: ${cites || "none"}`);
  }
  lines.push("");
  lines.push("## App issues");
  lines.push("Errors, broken flows, and gaps found while running CareIQ and CareCircle. These are reported here and are not fixed in this simulation change.");
  if (report.appIssues.length === 0) lines.push("No app issues recorded today.");
  for (const issue of report.appIssues) {
    lines.push(`- [${issue.app}] ${issue.severity}: ${issue.title}. ${issue.detail} Evidence: ${issue.evidence}`);
  }
  lines.push("");
  lines.push("## Simulation probe notes");
  lines.push("These notes come from probes the simulation ran. They are not scored as normal user flows.");
  if (report.probeNotes.length === 0) lines.push("No probe notes today.");
  for (const note of report.probeNotes) {
    lines.push(`- ${note.title}. ${note.detail} Evidence: ${note.evidence}`);
  }
  lines.push("");
  lines.push("## Sources");
  for (const source of Object.values(report.sources)) {
    lines.push(`- ${source.label} ${source.url}${source.pmid ? ` PMID or PMC: ${source.pmid}` : ""}`);
  }
  lines.push("");
  return noDash(lines.join("\n"));
}
