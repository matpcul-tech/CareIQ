import assert from "node:assert/strict";
import test from "node:test";
import { albuminuriaSentence, kdigoACategory } from "../src/lib/clinical-info";
import { CORE_PANEL_CLINICIAN_REVIEWED, corePanelSchedule, type CorePanelItem } from "../src/lib/core-panel";
import { extractBiomarkersFromText, parseUacrLine } from "../src/lib/lab-pdf-parser";
import { resolveLabEntry, resolveLabs } from "../src/lib/lab-values";

const NOW = new Date("2026-12-12T12:00:00Z");
const byId = (items: CorePanelItem[]) => Object.fromEntries(items.map((i) => [i.id, i]));

test("albuminuria categories follow the KDIGO lines at 30 and 300 mg/g", () => {
  assert.equal(kdigoACategory(0), "A1");
  assert.equal(kdigoACategory(29.9), "A1");
  assert.equal(kdigoACategory(30), "A2");
  assert.equal(kdigoACategory(300), "A2");
  assert.equal(kdigoACategory(301), "A3");
  assert.equal(kdigoACategory(-1), null);
  assert.equal(kdigoACategory(Number.NaN), null);
  const s = albuminuriaSentence("A2", 84.4);
  assert.match(s, /84 mg\/g/);
  assert.match(s, /A2/);
  assert.match(s, /not a diagnosis/);
});

test("the urine kidney test is read from common lab report lines", () => {
  for (const [line, value] of [
    ["Albumin/Creatinine Ratio, Urine   12   0-29   mg/g creat", 12],
    ["Microalbumin/Creatinine Ratio 84 H <30 mcg/mg creat", 84],
    ["MICROALB/CREAT RATIO, RANDOM URINE 7 mg/g", 7],
    ["Alb/Creat Ratio: 345 High 0-29 mg/g", 345],
    ["UACR 22 mg/g", 22],
    ["Urine Albumin-Creatinine Ratio 31", 31],
  ] as const) {
    const r = parseUacrLine(line);
    assert.ok(r, line);
    assert.equal(r.key, "uacr");
    assert.equal(r.value, value, line);
  }
});

test("the urine kidney reader does not grab other tests or values it cannot stage", () => {
  for (const line of [
    "Albumin 4.4 g/dL 3.8-4.9",
    "Creatinine 0.91 mg/dL 0.57-1.00",
    "Creatinine, Urine 120 mg/dL",
    "Microalbumin, Urine 1.2 mg/dL",
    "BUN/Creatinine Ratio 14 9-23",
    "Chol/HDL Ratio 3.1",
    "Albumin/Creatinine Ratio <5 mg/g",
    "Albumin/Creatinine Ratio 3.4 mg/mmol",
    "Albumin/Creatinine Ratio see note",
  ]) {
    assert.equal(parseUacrLine(line), null, line);
  }
});

test("a full report yields the urine test alongside the serum tests, unchanged", () => {
  const text = [
    "Creatinine                0.91     mg/dL    0.57-1.00",
    "eGFR                      88       mL/min/1.73m2  >59",
    "Albumin                   4.4      g/dL     3.8-4.9",
    "BUN/Creatinine Ratio      14                9-23",
    "Albumin/Creatinine Ratio, Urine   41 H   0-29   mg/g creat",
  ].join("\n");
  const v = Object.fromEntries(extractBiomarkersFromText(text).map((b) => [b.key, b.value]));
  assert.equal(v.uacr, 41);
  assert.equal(v.creatinine, 0.91);
  assert.equal(v.egfr, 88);
  assert.equal(v.albumin, 4.4);
});

test("lab values resolve the urine test and its collection date", () => {
  const history = { biomarkers: { uacr: { value: 41, date_collected: "2026-03-01" }, a1c: 6.1 }, manualLabs: { egfr: 72 } };
  assert.equal(resolveLabs(history).uacr, 41);
  assert.deepEqual(resolveLabEntry(history, "uacr"), { value: 41, dateCollected: "2026-03-01" });
  assert.deepEqual(resolveLabEntry(history, "a1c"), { value: 6.1 });
  assert.deepEqual(resolveLabEntry(history, "egfr"), { value: 72 });
  assert.deepEqual(resolveLabEntry(history, "ldl"), {});
  assert.deepEqual(resolveLabEntry(null, "uacr"), {});
});

test("with diabetes on file, both kidney tests and cholesterol are yearly and A1C is every 6 months", () => {
  const { items, needsAge } = corePanelSchedule({
    age: 52, diabetes: true,
    a1c: { value: 7.4, dateCollected: "2026-08-01" },
    lipids: { value: 190, dateCollected: "2025-11-01" },
    egfr: { value: 71, dateCollected: "2026-06-15" },
  }, NOW);
  assert.equal(needsAge, false);
  const i = byId(items);
  assert.equal(i.a1c.status, "up_to_date");
  assert.equal(i.a1c.dueDate, "2027-02-01");
  assert.equal(i.lipids.status, "due");
  assert.equal(i.lipids.everyMonths, 12);
  assert.equal(i.egfr.status, "up_to_date");
  assert.equal(i.uacr.status, "no_result");
  assert.equal(i.uacr.everyMonths, 12);
});

test("without diabetes: 3-year A1C from 35, yearly in the prediabetes range, 5-year cholesterol", () => {
  const normal = byId(corePanelSchedule({ age: 40, diabetes: false, a1c: { value: 5.3, dateCollected: "2024-01-10" }, lipids: { value: 180, dateCollected: "2023-01-10" } }, NOW).items);
  assert.equal(normal.a1c.everyMonths, 36);
  assert.equal(normal.a1c.status, "up_to_date");
  assert.equal(normal.lipids.everyMonths, 60);
  assert.equal(normal.lipids.status, "up_to_date");
  assert.equal(normal.egfr.status, "not_scheduled");
  assert.equal(normal.uacr.status, "not_scheduled");

  const pre = byId(corePanelSchedule({ age: 40, diabetes: false, a1c: { value: 6.0, dateCollected: "2025-10-01" } }, NOW).items);
  assert.equal(pre.a1c.everyMonths, 12);
  assert.equal(pre.a1c.status, "due");

  const young = byId(corePanelSchedule({ age: 28, diabetes: false }, NOW).items);
  assert.equal(young.a1c.status, "ask");
  assert.equal(young.lipids.status, "no_result");
});

test("high blood pressure alone points to the care team for kidney tests, with no invented interval", () => {
  const i = byId(corePanelSchedule({ age: 60, diabetes: false, hypertension: true }, NOW).items);
  assert.equal(i.egfr.status, "ask");
  assert.equal(i.uacr.status, "ask");
  assert.equal(i.uacr.everyMonths, undefined);
});

test("undated and future-dated results are never called up to date", () => {
  const i = byId(corePanelSchedule({ age: 50, diabetes: true, a1c: { value: 7 }, egfr: { value: 80, dateCollected: "2027-05-01" } }, NOW).items);
  assert.equal(i.a1c.status, "date_unknown");
  assert.equal(i.egfr.status, "date_unknown");
});

test("no age and no diabetes on file asks for a date of birth", () => {
  assert.deepEqual(corePanelSchedule({ age: null, diabetes: null }, NOW), { items: [], needsAge: true });
  assert.deepEqual(corePanelSchedule({}, NOW), { items: [], needsAge: true });
});

test("the schedule stays marked as a draft until a clinician signs off", () => {
  assert.equal(CORE_PANEL_CLINICIAN_REVIEWED, false);
});
