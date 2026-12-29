import assert from "node:assert/strict";
import test from "node:test";
import { assertLocalDatabaseUrl } from "../simulation/src/isolation";
import { buildPopulation, populationSummary } from "../simulation/src/population";
import { generateDay } from "../simulation/src/generator";
import { collectIssues } from "../simulation/src/issues";
import { buildReport, renderMarkdown } from "../simulation/src/report";
import { scoreDay } from "../simulation/src/compare";

test("population is 2 fictional clinics and 20 fictional families", () => {
  const families = buildPopulation();
  assert.equal(families.length, 20);
  assert.equal(new Set(families.map((f) => f.clinicKey)).size, 2);
  for (const family of families) {
    assert.match(family.patientName, /^Fictional /);
    assert.match(family.members[0].name, /^Fictional /);
    assert.match(family.patientEmail, /@example\.test$/);
  }
  const summary = populationSummary(families);
  assert.equal(summary.clinics, 2);
  assert.equal(summary.families, 20);
});

test("generator writes daily vitals and ground truth", () => {
  const family = buildPopulation().find((f) => f.trajectory === "bp_crisis")!;
  const reading = generateDay(family, "2026-12-06", 6);
  assert.equal(reading.familyId, family.familyId);
  assert.ok(reading.systolic > 0);
  assert.ok(reading.heartRate > 0);
  assert.ok(reading.steps > 0);
  assert.ok(reading.sleepHours > 0);
  assert.ok(reading.weightLb > 0);
});

test("isolation refuses a remote database host", () => {
  assert.throws(() => assertLocalDatabaseUrl("postgres://user:pass@ep-example.neon.tech/neondb"));
  assert.doesNotThrow(() => assertLocalDatabaseUrl("postgres://sim:sim@127.0.0.1:5432/careiq_sim"));
});

test("family scoring ignores historical CareCircle rows", () => {
  const families = buildPopulation().filter((f) => f.familyId === "FAM-08");
  const reading = generateDay(families[0], "2026-12-29", 29);
  reading.systolic = 150;
  reading.diastolic = 92;
  reading.groundTruth.bpStage2 = true;
  reading.groundTruth.problems = ["bp_stage2"];
  const scores = scoreDay(
    families,
    [reading],
    [{
      clinicKey: "willowbend",
      worklist: {},
      gaps: {},
      measures: {},
      alerts: { items: [] },
      followUps: [],
      uds: { rows: [] },
      circleRows: [],
      ignoredKinds: [],
      familyNotifyMisses: [],
    }],
    new Map([["FAM-08", [{ metric: "Clinic alert", fired_at: "2026-12-01T12:00:00.000Z" }]]]),
  );
  const family = scores.find((s) => s.problem === "family_alert");
  assert.equal(family?.kind, "miss");
});

test("an open glucose clinic_threshold alert counts as a glucose catch even when the reading text contains a slash", () => {
  const families = buildPopulation().filter((f) => f.familyId === "FAM-06");
  const reading = generateDay(families[0], "2026-12-29", 29);
  reading.glucose = 200;
  reading.groundTruth.glucoseHighClinic = true;
  reading.groundTruth.problems = ["glucose_high"];
  const scores = scoreDay(
    families,
    [reading],
    [{
      clinicKey: "willowbend",
      worklist: {},
      gaps: {},
      measures: {},
      alerts: { items: [{ patientId: "FAM-06", rule: "clinic_threshold", reading: "200 mg/dL", recordedOn: "2026-12-29", readingType: "glucose" }] },
      followUps: [],
      uds: { rows: [] },
      circleRows: [],
      ignoredKinds: [],
      familyNotifyMisses: [],
    }],
    new Map(),
  );
  const glucose = scores.find((s) => s.problem === "glucose");
  assert.equal(glucose?.kind, "catch");
});

test("high glucose misses cite a high glucose source, not a hypoglycemia page", () => {
  const families = buildPopulation().filter((f) => f.familyId === "FAM-06");
  const reading = generateDay(families[0], "2026-12-29", 29);
  reading.glucose = 200;
  reading.groundTruth.glucoseHighClinic = true;
  reading.groundTruth.problems = ["glucose_high"];
  const scores = scoreDay(
    families,
    [reading],
    [{
      clinicKey: "willowbend",
      worklist: {},
      gaps: {},
      measures: {},
      alerts: { items: [] },
      followUps: [],
      uds: { rows: [] },
      circleRows: [],
      ignoredKinds: [],
      familyNotifyMisses: [],
    }],
    new Map(),
  );
  const miss = scores.find((s) => s.problem === "glucose");
  assert.equal(miss?.kind, "miss");
  assert.ok(miss?.sourceIds.includes("ada_soc6"));
  assert.ok(miss?.sourceIds.includes("careiq_glucose_default"));
  assert.equal(miss?.sourceIds.includes("ada_hypo"), false);
});

test("daily report includes catches, sources, app issues, and probe notes", () => {
  const families = buildPopulation();
  const readings = families.map((f) => generateDay(f, "2026-12-29", 29));
  const scores = scoreDay(families, readings, [], new Map());
  const collected = collectIssues({
    families,
    readings,
    clinics: [{
      clinicKey: "willowbend",
      worklist: {},
      gaps: {},
      measures: {},
      alerts: { items: [] },
      followUps: [],
      uds: { rows: [] },
      circleRows: [],
      ignoredKinds: [{ familyId: "PROBE-01", requested: "steps", storedKind: "bp", status: 200 }],
      familyNotifyMisses: [],
    }],
    circlePost: new Map(),
    circleGet: new Map(),
    workerErrors: [],
  });
  const report = buildReport({
    day: "2026-12-29",
    historyDays: 29,
    families,
    readings,
    clinics: [],
    scores,
    issues: collected.issues,
    probes: collected.probes,
    familyAlerts: new Map(),
  });
  const md = renderMarkdown(report);
  assert.match(md, /SIMULATION ONLY/);
  assert.match(md, /## App issues/);
  assert.match(md, /## Simulation probe notes/);
  assert.match(md, /unsupported clinic reading kinds/);
  assert.match(md, /https:\/\/www\.cdc\.gov\/nchs\/products\/databriefs\/db511\.htm/);
  assert.doesNotMatch(md, /\u2014/);
  assert.doesNotMatch(md, /\u2013/);
  assert.ok(report.probeNotes.length >= 1);
});
