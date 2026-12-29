import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { encryptJson } from "../src/lib/crypto";
import { loadRecentBpForPatient, type RecentBpClient, type RecentBpQuery } from "../src/lib/local-health/recent-bp-load";
import { buildWeeklyPlan } from "../src/lib/local-health";

process.env.ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || randomBytes(32).toString("hex");

type Row = Record<string, unknown>;

class FakeQuery implements RecentBpQuery {
  private filters: Array<{ col: string; val?: string; vals?: string[] }> = [];
  constructor(private rows: Row[], private fail: boolean) {}
  select() { return this; }
  eq(column: string, value: string) {
    this.filters.push({ col: column, val: value });
    return this;
  }
  in(column: string, values: string[]) {
    this.filters.push({ col: column, vals: values });
    return this;
  }
  then<TResult1 = { data: unknown; error: { message?: string } | null }, TResult2 = never>(
    onfulfilled?: ((value: { data: unknown; error: { message?: string } | null }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ) {
    const result = this.fail
      ? { data: null, error: { message: "store unavailable" } }
      : {
          data: this.rows.filter((row) => this.filters.every((f) => {
            if (f.vals) return f.vals.includes(String(row[f.col]));
            return String(row[f.col]) === f.val;
          })),
          error: null,
        };
    return Promise.resolve(result).then(onfulfilled, onrejected);
  }
}

function fakeClient(tables: Record<string, Row[]>, failTable?: string): RecentBpClient & { seen: string[] } {
  const seen: string[] = [];
  return {
    seen,
    from(table: string) {
      seen.push(table);
      return new FakeQuery(tables[table] ?? [], failTable === table);
    },
  };
}

const PATIENT = "patient-a";
const OTHER = "patient-b";
const CLINIC_A = "clinic-row-a";
const CLINIC_B = "clinic-row-b";

function payload(sys: number, dia: number, on: string) {
  return encryptJson({
    patientExternalId: "SYN-A",
    readingKind: "bp",
    systolic: sys,
    diastolic: dia,
    glucose: null,
    recordedOn: on,
    rule: "bp_crisis",
  }, `clinic_alert:clinic-1:${CLINIC_A}`);
}

test("loader reads only the signed in patient's home readings and alerts", async () => {
  const sb = fakeClient({
    clinic_patients: [
      { id: CLINIC_A, clinic_id: "clinic-1", patient_id: PATIENT, bp_systolic: 147, bp_diastolic: 90, last_bp_date: "2026-12-29" },
      { id: CLINIC_B, clinic_id: "clinic-1", patient_id: OTHER, bp_systolic: 191, bp_diastolic: 120, last_bp_date: "2026-12-28" },
    ],
    home_readings: [
      { clinic_patient_id: CLINIC_A, kind: "bp", systolic: 191, diastolic: 120, recorded_on: "2026-12-28" },
      { clinic_patient_id: CLINIC_A, kind: "bp", systolic: 147, diastolic: 90, recorded_on: "2026-12-29" },
      { clinic_patient_id: CLINIC_B, kind: "bp", systolic: 200, diastolic: 130, recorded_on: "2026-12-28" },
    ],
    circle_alerts: [
      { clinic_patient_id: CLINIC_A, metric: "bp", value_text: "191/120", created_on: "2026-12-28" },
      { clinic_patient_id: CLINIC_B, metric: "bp", value_text: "200/130", created_on: "2026-12-28" },
    ],
    clinic_alert_queue: [
      {
        clinic_id: "clinic-1",
        clinic_patient_id: CLINIC_A,
        severity: "critical",
        status: "new",
        payload_encrypted: payload(191, 120, "2026-12-28"),
      },
    ],
  });

  const loaded = await loadRecentBpForPatient(sb, PATIENT, "2026-12-29");
  assert.equal(loaded.unavailable, false);
  assert.ok(loaded.readings.some((r) => r.systolic === 191 && r.diastolic === 120 && r.recordedOn === "2026-12-28"));
  assert.equal(loaded.readings.some((r) => r.systolic === 200), false);
  assert.equal(loaded.alerts.length, 1);
  assert.equal(loaded.alerts[0].status, "new");
  assert.equal(loaded.alerts[0].readingKind, "bp");

  const plan = buildWeeklyPlan({
    ageYears: 45,
    bmi: 24,
    moderateMinutesPerWeek: 60,
    bpSystolic: 147,
    bpDiastolic: 90,
    asOfDate: loaded.asOfDate,
    recentBpReadings: loaded.readings,
    bpAlerts: loaded.alerts,
  });
  assert.equal(plan.status, "contact_care_team");
});

test("loader fail safe marks recent readings unavailable", async () => {
  const sb = fakeClient({ clinic_patients: [] }, "clinic_patients");
  const loaded = await loadRecentBpForPatient(sb, PATIENT, "2026-12-29");
  assert.equal(loaded.unavailable, true);
  const plan = buildWeeklyPlan({
    bpSystolic: 118,
    bpDiastolic: 76,
    recentBpUnavailable: loaded.unavailable,
  });
  assert.equal(plan.status, "contact_care_team");
});

test("clinical page loads recent blood pressure for the session patient only", async () => {
  const src = await readFile(path.resolve(__dirname, "../src/app/clinical/page.tsx"), "utf8");
  assert.match(src, /loadRecentBpForPatient\(sb, session\.patientId/);
  assert.match(src, /wearableBpReadings\(metrics\)/);
  const loader = await readFile(path.resolve(__dirname, "../src/lib/local-health/recent-bp-load.ts"), "utf8");
  assert.match(loader, /\.eq\("patient_id", patientId\)/);
  assert.match(loader, /\.in\("clinic_patient_id", ids\)/);
  assert.equal(loader.includes("list(clinicId)"), false);
  assert.equal(/[\u2013\u2014]/.test(loader), false);
});
