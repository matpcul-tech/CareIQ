import assert from "node:assert/strict";
import test from "node:test";
import { assertLocalDatabaseUrl } from "../simulation/src/isolation";
import { buildPopulation, populationSummary } from "../simulation/src/population";
import { generateDay } from "../simulation/src/generator";
import { collectIssues } from "../simulation/src/issues";
import { buildReport, renderMarkdown } from "../simulation/src/report";
import { scoreDay } from "../simulation/src/compare";
import { DEVICES, deviceFor, deviceSummary } from "../simulation/src/devices";
import { buildExport, compareMetrics, generateWearableMetrics, parseExport } from "../simulation/src/wearable-day";
import { evaluateWearableDay } from "../simulation/src/wearable-trends";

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

function clinicFixture(items: Array<{ patientId: string; rule: string; reading: string; recordedOn: string; createdAt: string; readingType?: "bp" | "glucose" }>) {
  return [{
    clinicKey: "willowbend" as const,
    worklist: {},
    gaps: {},
    measures: {},
    alerts: { items },
    followUps: [],
    uds: { rows: [] },
    circleRows: [],
    ignoredKinds: [],
    familyNotifyMisses: [],
  }];
}

test("family alert scoring follows the open clinic alert", () => {
  const families = buildPopulation().filter((f) => f.familyId === "FAM-08");
  const reading = generateDay(families[0], "2026-12-29", 29);
  reading.systolic = 150;
  reading.diastolic = 92;
  reading.groundTruth.bpStage2 = true;
  reading.groundTruth.problems = ["bp_stage2"];

  const earlierCatch = scoreDay(
    families,
    [reading],
    clinicFixture([{ patientId: "FAM-08", rule: "clinic_threshold", reading: "150/92 mmHg", recordedOn: "2026-12-20", createdAt: "2026-12-20T12:00:00.000Z", readingType: "bp" }]),
    new Map([["FAM-08", [{ metric: "Clinic alert", fired_at: "2026-12-20T12:00:00.000Z", recommendation: "A home reading matched one of the clinic alert rules. The clinic care team will review it." }]]]),
  ).find((s) => s.problem === "family_alert");
  assert.equal(earlierCatch?.kind, "catch");
  assert.match(earlierCatch?.detail || "", /corresponds to the open CareIQ blood pressure clinic alert/);

  const newClinicMiss = scoreDay(
    families,
    [reading],
    clinicFixture([{ patientId: "FAM-08", rule: "bp_stage2_repeated", reading: "150/92 mmHg", recordedOn: "2026-12-29", createdAt: "2026-12-29T12:00:00.000Z", readingType: "bp" }]),
    new Map([["FAM-08", [{ metric: "Clinic alert", fired_at: "2026-12-20T12:00:00.000Z" }]]]),
  ).find((s) => s.problem === "family_alert");
  assert.equal(newClinicMiss?.kind, "miss");
  assert.match(newClinicMiss?.detail || "", /new CareIQ blood pressure clinic alert was created today without a matching family alert/);

  const noneAtAll = scoreDay(
    families,
    [reading],
    clinicFixture([]),
    new Map(),
  ).find((s) => s.problem === "family_alert");
  assert.equal(noneAtAll?.kind, "miss");
  assert.match(noneAtAll?.detail || "", /no family alert at all/);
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

test("family scoring treats a glucose clinic_threshold alert separately from blood pressure", () => {
  const families = buildPopulation().filter((f) => f.familyId === "FAM-06");
  const reading = generateDay(families[0], "2026-12-29", 29);
  reading.glucose = 200;
  reading.systolic = 128;
  reading.diastolic = 78;
  reading.groundTruth.glucoseHighClinic = true;
  reading.groundTruth.bpStage2 = false;
  reading.groundTruth.bpSevere = false;
  reading.groundTruth.problems = ["glucose_high"];
  const scores = scoreDay(
    families,
    [reading],
    clinicFixture([
      { patientId: "FAM-06", rule: "clinic_threshold", reading: "142/88 mmHg", recordedOn: "2026-12-20", createdAt: "2026-12-20T12:00:00.000Z", readingType: "bp" },
      { patientId: "FAM-06", rule: "clinic_threshold", reading: "200 mg/dL", recordedOn: "2026-12-29", createdAt: "2026-12-29T12:00:00.000Z", readingType: "glucose" },
    ]),
    new Map([["FAM-06", [{ metric: "Clinic alert", fired_at: "2026-12-29T12:00:00.000Z", recommendation: "A home reading matched one of the clinic alert rules. The clinic care team will review it." }]]]),
  );
  const glucose = scores.find((s) => s.problem === "glucose");
  const family = scores.find((s) => s.problem === "family_alert" && (s.detail.includes("glucose")));
  assert.equal(glucose?.kind, "catch");
  assert.equal(family?.kind, "catch");
  assert.match(family?.detail || "", /open CareIQ glucose clinic alert/);
  assert.equal(scores.some((s) => s.problem === "blood_pressure"), false);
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
  assert.match(md, /## Wearables/);
});

test("every family has a named fake device and each used format parses", async () => {
  const families = buildPopulation();
  assert.equal(DEVICES.length, 20);
  assert.equal(new Set(DEVICES.map((row) => row.familyId)).size, 20);
  const summary = deviceSummary();
  for (const format of ["csv", "json", "xml", "zip"]) {
    assert.ok(summary.formats.includes(format as typeof summary.formats[number]));
  }
  for (const family of families) {
    const device = deviceFor(family.familyId);
    assert.match(device.deviceName, /^Fictional /);
    const reading = generateDay(family, "2026-12-29", 29);
    const generated = generateWearableMetrics(family, reading, device);
    const exported = buildExport(device, generated);
    const parsed = await parseExport(exported.fileName, exported.bytes);
    assert.equal(parsed.deviceType, device.deviceType);
    const stored = parsed.metrics.find((row) => row.date === reading.day);
    assert.ok(stored);
    assert.deepEqual(compareMetrics(generated, stored!), []);
  }
});

test("wearable trend stories cite public sources and unsupported alerts are gaps", () => {
  const families = buildPopulation();
  const day = "2026-12-29";
  const results = families.map((family) => {
    const reading = generateDay(family, day, 29);
    const device = deviceFor(family.familyId);
    const generated = generateWearableMetrics(family, reading, device);
    return {
      familyId: family.familyId,
      day,
      deviceName: device.deviceName,
      deviceType: device.deviceType,
      sourceFormat: device.sourceFormat,
      fileName: device.fileName,
      missed: false,
      parsed: true,
      stored: true,
      matched: true,
      generated,
      storedMetrics: generated,
      mismatch: [],
      error: null,
    };
  });
  const history = families.flatMap((family) => {
    const device = deviceFor(family.familyId);
    return [25, 26, 27, 28, 29].map((dayIndex) => {
      const reading = generateDay(family, `2026-12-${dayIndex}`, dayIndex);
      return { familyId: family.familyId, day: reading.day, metrics: generateWearableMetrics(family, reading, device) };
    });
  });
  const evaluated = evaluateWearableDay({
    day,
    families,
    results,
    history,
  });
  const rising = evaluated.findings.find((row) => row.story === "rising_hr");
  const sleep = evaluated.findings.find((row) => row.story === "poor_sleep");
  const spo2 = evaluated.findings.find((row) => row.story === "low_spo2");
  assert.ok(rising);
  assert.ok(rising?.sourceIds.includes("aha_hr"));
  assert.equal(rising?.hasAlert, false);
  assert.ok(sleep);
  assert.ok(sleep?.sourceIds.includes("cdc_sleep"));
  assert.ok(spo2);
  assert.ok(spo2?.sourceIds.includes("who_spo2"));
  assert.equal(evaluated.gaps.filter((gap) => gap.id === "gap-wearable-no-alert").length, 1);
  assert.ok(evaluated.gaps.some((gap) => gap.title.includes("resting heart rate") && gap.title.includes("SpO2")));
  const report = buildReport({
    day,
    historyDays: 29,
    families,
    readings: families.map((family) => generateDay(family, day, 29)),
    clinics: [],
    scores: [],
    issues: evaluated.gaps.map((gap) => ({
      id: gap.id,
      app: "CareIQ" as const,
      severity: "gap" as const,
      title: gap.title,
      detail: gap.detail,
      evidence: gap.evidence,
    })),
    probes: [],
    familyAlerts: new Map(),
    wearableResults: results,
    wearableFindings: evaluated.findings,
  });
  const md = renderMarkdown(report);
  assert.match(md, /## Wearables/);
  assert.match(md, /https:\/\/www.heart.org\/en\/health-topics\/high-blood-pressure\/the-facts-about-high-blood-pressure\/all-about-heart-rate-pulse/);
  assert.match(md, /no alert for wearable resting heart rate, steps, sleep, SpO2, HRV/);
  assert.match(md, /do not reach CareIQ clinic alerts/);
  assert.equal(deviceFor("FAM-17").metrics.includes("spo2"), false);
  assert.doesNotMatch(md, /\u2014/);
  assert.doesNotMatch(md, /\u2013/);
});
