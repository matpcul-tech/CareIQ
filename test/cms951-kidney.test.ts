import assert from "node:assert/strict";
import test from "node:test";
import { ALL_MEASURES, CARE_GAP_UNSUPPORTED, evaluateCareGapPanel, evaluateCms951, GAP_TEXT } from "../src/lib/clinic/uds/care-gaps";
import { parsePanelCsv, templateCsv } from "../src/lib/clinic/uds/csv";
import { buildFollowUpList } from "../src/lib/clinic/followups/logic";
import { calendarYearPeriod, MEASURE_TITLES, type PanelPatient } from "../src/lib/clinic/uds/measures";
import { importUdsPanel, viewUdsPanel } from "../src/lib/clinic/uds/actions";
import { MemoryUdsPanelStore } from "../src/lib/clinic/uds/panel-store";
import { MemoryClinicStore } from "../src/lib/clinic/store";

const P = calendarYearPeriod(2026);
const pt = (over: Partial<PanelPatient> = {}): PanelPatient => ({
  patientId: "SYN-1", birthDate: "1970-06-01", sex: "female", hypertension: false, diabetes: true, bp: [], a1c: [], ...over,
});
const BOTH = { egfrDates: ["2026-03-01"], uacrDates: ["2026-03-01"] };

test("CMS951 needs both kidney tests in the period", () => {
  assert.equal(evaluateCms951(pt(BOTH), P).status, "met");
  assert.equal(evaluateCms951(pt({ egfrDates: ["2026-03-01"] }), P).status, "due");
  assert.equal(evaluateCms951(pt({ uacrDates: ["2026-03-01"] }), P).status, "due");
  assert.equal(evaluateCms951(pt(), P).status, "due");
  // Last year's tests do not count for this year.
  assert.equal(evaluateCms951(pt({ egfrDates: ["2025-12-31"], uacrDates: ["2025-12-31"] }), P).status, "due");
  assert.equal(evaluateCms951(pt({ egfrDates: ["2026-01-01"], uacrDates: ["2026-12-31"] }), P).status, "met");
  const due = evaluateCms951(pt(), P);
  assert.equal(due.needsOutreach, true);
  assert.equal(due.inNumerator, false);
});

test("CMS951 covers adults 18 to 85 at period start with diabetes and a visit", () => {
  assert.equal(evaluateCms951(pt({ ...BOTH, diabetes: false }), P).status, "not_in_denominator");
  assert.equal(evaluateCms951(pt({ ...BOTH, birthDate: "2008-01-01" }), P).status, "met"); // 18
  assert.equal(evaluateCms951(pt({ ...BOTH, birthDate: "2008-01-02" }), P).status, "not_in_denominator"); // 17
  assert.equal(evaluateCms951(pt({ ...BOTH, birthDate: "1940-01-02" }), P).status, "met"); // 85
  assert.equal(evaluateCms951(pt({ ...BOTH, birthDate: "1940-01-01" }), P).status, "not_in_denominator"); // 86
  assert.equal(evaluateCms951(pt({ ...BOTH, visitDates: ["2025-05-01"] }), P).status, "not_in_denominator");
});

test("CMS951 exclusions: ESRD, CKD stage 5, hospice, palliative care", () => {
  for (const [flag, reason] of [["esrd", "ESRD"], ["ckdStage5", "CKD stage 5"], ["hospice", "hospice"], ["palliativeCare", "palliative care"]] as const) {
    const r = evaluateCms951(pt({ [flag]: true }), P);
    assert.equal(r.status, "excluded", flag);
    assert.equal(r.exclusion, reason);
    assert.equal(r.needsOutreach, false);
  }
  // Dialysis and transplant alone are not exclusions for this measure.
  assert.equal(evaluateCms951(pt({ dialysis: true }), P).status, "due");
});

test("the panel reports CMS951 and lists the gap for staff", () => {
  assert.ok(ALL_MEASURES.includes("CMS951"));
  assert.equal(MEASURE_TITLES.CMS951, "Kidney Health Evaluation");
  const s = evaluateCareGapPanel([pt({ patientId: "A" }), pt({ patientId: "B", ...BOTH })], P);
  const rate = s.rates.find((r) => r.measure === "CMS951")!;
  assert.equal(rate.denominator, 2);
  assert.equal(rate.numerator, 1);
  const a = s.rows.find((r) => r.patientId === "A")!;
  assert.ok(a.gapsDue.includes(`CMS951: ${GAP_TEXT.CMS951}`));
  assert.ok(!s.rows.find((r) => r.patientId === "B")!.gapsDue.some((g) => g.startsWith("CMS951")));
  assert.ok(CARE_GAP_UNSUPPORTED.some((u) => u.startsWith("CMS951")));
});

test("the CSV template carries the kidney columns and they import", async () => {
  assert.match(templateCsv(), /egfr_dates/);
  assert.match(templateCsv(), /uacr_dates/);
  assert.match(templateCsv(), /ckd_stage_5/);
  const csv = [
    "patient_id,birth_date,sex,diabetes,egfr_dates,uacr_dates,ckd_stage_5",
    "K-1,1970-06-01,female,yes,2026-02-01;2026-08-01,2026-02-01,no",
    "K-2,1961-01-15,male,yes,2026-02-01,,no",
    "K-3,1955-03-03,male,yes,,,yes",
    "K-4,1980-04-04,female,yes,02/01/2026,,no",
  ].join("\n");
  const parsed = parsePanelCsv(csv);
  const k1 = parsed.patients.find((p) => p.patientId === "K-1")!;
  assert.deepEqual(k1.egfrDates, ["2026-02-01", "2026-08-01"]);
  assert.deepEqual(k1.uacrDates, ["2026-02-01"]);
  assert.equal(parsed.patients.find((p) => p.patientId === "K-3")!.ckdStage5, true);
  assert.ok(parsed.errors.some((e) => e.messages.some((m) => /eGFR date/.test(m))));
});

test("kidney dates survive the server import and the gap reaches the follow-up call list", async () => {
  const store = new MemoryClinicStore();
  const panel = new MemoryUdsPanelStore();
  const clinic = await store.createClinic("Synthetic FQHC");
  const admin = await store.addStaff(clinic.id, "provider", "Admin", null, { is_admin: true });
  const actor = { kind: "staff" as const, clinicId: clinic.id, staffId: admin.id, role: admin.role };
  const ok = await importUdsPanel(store, panel, actor, [
    pt({ patientId: "K-1", ...BOTH }),
    pt({ patientId: "K-2", egfrDates: ["2026-02-01"], ckdStage5: false }),
    pt({ patientId: "K-3", ckdStage5: true }),
  ]);
  assert.ok(ok.ok);
  const saved = await panel.listPanel(clinic.id);
  assert.deepEqual(saved.find((p) => p.patientId === "K-1")!.uacrDates, ["2026-03-01"]);
  assert.equal(saved.find((p) => p.patientId === "K-3")!.ckdStage5, true);

  const view = await viewUdsPanel(store, panel, actor, P);
  assert.ok(view.ok);
  if (!view.ok) return;
  const list = buildFollowUpList({
    today: "2026-12-12",
    alerts: [],
    appointments: [],
    calls: [],
    gaps: evaluateCareGapPanel(saved, P).rows.map((r) => ({ patientId: r.patientId, gapsDue: r.gapsDue })).filter((g) => g.gapsDue.length > 0),
  });
  const kidney = (id: string) => !!list.find((r) => r.patientId === id)?.reasons.some((x) => x.kind === "care_gap" && /Kidney tests due/.test(x.text));
  assert.equal(kidney("K-2"), true, "missing the urine test puts the patient on the call list");
  assert.equal(kidney("K-1"), false, "both tests done");
  assert.equal(kidney("K-3"), false, "CKD stage 5 is excluded");
});
