import { SOURCES } from "./sources";
import type { ScoreItem } from "./compare";
import type { AppIssue, ProbeNote } from "./issues";
import type { FamilyAlert } from "./compare";
import type { Family } from "./population";
import type { DayReading } from "./generator";
import type { CareIqDayResult } from "./careiq-run";
import { CLINICS, populationSummary } from "./population";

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
              .filter((alert) => alert.fired_at.slice(0, 10) === input.day)
              .map((alert) => alert.metric),
          };
        }),
      };
    }),
    catches: input.scores.filter((s) => s.kind === "catch"),
    misses: input.scores.filter((s) => s.kind === "miss"),
    falseAlarms: input.scores.filter((s) => s.kind === "false_alarm"),
    appIssues: input.issues,
    probeNotes: input.probes,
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
      lines.push(`CareIQ alerts: ${family.careiqAlerts.join("; ") || "none"}.`);
      lines.push(`Care gaps: ${family.careGaps.join("; ") || "none"}.`);
      lines.push(`Follow-up list: ${family.followUp ? "yes" : "no"}.`);
      const uniqueFamily = [...new Set(family.familyAlerts)];
      lines.push(`CareCircle family alerts fired today: ${uniqueFamily.join("; ") || "none"}.`);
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
