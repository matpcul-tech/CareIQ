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

test("daily report includes catches, sources, and an app issues section", () => {
  const families = buildPopulation();
  const readings = families.map((f) => generateDay(f, "2026-12-29", 29));
  const scores = scoreDay(families, readings, [], new Map());
  const issues = collectIssues({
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
      ignoredKinds: [{ familyId: "FAM-01", requested: "steps", storedKind: "bp", status: 200 }],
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
    issues,
    familyAlerts: new Map(),
  });
  const md = renderMarkdown(report);
  assert.match(md, /SIMULATION ONLY/);
  assert.match(md, /## App issues/);
  assert.match(md, /Heart rate, steps, sleep, and weight/);
  assert.match(md, /https:\/\/www\.cdc\.gov\/nchs\/products\/databriefs\/db511\.htm/);
  assert.doesNotMatch(md, /\u2014/);
  assert.doesNotMatch(md, /\u2013/);
  assert.ok(report.appIssues.length >= 1);
});
