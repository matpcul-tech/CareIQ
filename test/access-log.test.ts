import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { Pool } from "@neondatabase/serverless";

process.env.DATABASE_URL = "postgres://u:p@db.localtest.me/careiq";
process.env.ENCRYPTION_KEY = "00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff";

import { chartMeta, clinicAccess } from "../src/lib/access-log";
import { logAudit } from "../src/lib/audit";
import { identityFor } from "../src/lib/audit-identity";
import { chartsIn, type ClinicAccessEvent } from "../src/lib/clinic/access";
import { handleClinicHttp } from "../src/lib/clinic/http";
import type { Actor } from "../src/lib/clinic/logic";
import { MemoryClinicStore } from "../src/lib/clinic/store";

/** Stands in for the database and keeps every row sent to audit_log. */
function fakeDb(opts: { failAudit?: number; charts?: Record<string, string> } = {}) {
  const rows: Record<string, unknown>[] = [];
  let failures = opts.failAudit ?? 0;
  const real = Pool.prototype.query;
  Pool.prototype.query = (async (text: string, params: unknown[]) => {
    if (/INSERT INTO "public"\."audit_log"/.test(text)) {
      if (failures > 0) { failures--; throw Object.assign(new Error("down"), { code: "57014" }); }
      const cols = /\(([^)]*)\) VALUES/.exec(text)![1].split(",").map((c) => c.trim().replace(/"/g, ""));
      rows.push(Object.fromEntries(cols.map((c, i) => [c, params[i]])));
    }
    const out = /FROM "public"\."clinic_patients"/.test(text) ? Object.entries(opts.charts ?? {}).map(([external_id, id]) => ({ id, clinic_id: "clinic-1", external_id })) : [];
    return { rows: out, rowCount: out.length };
  }) as never;
  return { rows, meta: (i = 0) => rows[i].metadata as Record<string, unknown>, done: () => { Pool.prototype.query = real; } };
}

const nurse: Actor = { kind: "staff", clinicId: "clinic-1", staffId: "staff-7", role: "care_manager" };

test("a stored row says who, which clinic, which patients, and which screen, with no chart number", async () => {
  const db = fakeDb({ charts: { "SYN-0001": "pt-1", "SYN-0002": "pt-2", "SYN-0003": "pt-3" } });
  try {
    assert.equal(await clinicAccess(nurse)({ kind: "viewed", view: "worklist", charts: ["SYN-0001", "SYN-0003", "NOT-LINKED"], success: true }), true);
    assert.equal(db.rows.length, 1);
    assert.equal(db.rows[0].action, "clinic.record.viewed");
    const m = db.meta();
    assert.deepEqual([m.actor_kind, m.actor_id, m.clinic_id, m.view, m.record_count], ["staff", "staff-7", "clinic-1", "worklist", 3]);
    assert.deepEqual(m.clinic_patient_ids, ["pt-1", "pt-3"]);
    assert.doesNotMatch(JSON.stringify(db.rows), /SYN-|NOT-LINKED/);
  } finally { db.done(); }
});

test("a very long list is logged as the whole clinic", async () => {
  assert.deepEqual(await chartMeta("clinic-1", Array.from({ length: 501 }, (_, i) => `C${i}`)), { record_count: 501, whole_clinic: true });
});

test("a failed write is tried again; a lasting failure returns false and leaves the row in the server log", async () => {
  const entry = { sessionId: "s", action: "clinic.record.viewed" as const, dataType: "clinic_record" as const, success: true, metadata: { view: "worklist" }, actor: { actor_kind: "staff" as const, actor_id: "staff-7", clinic_id: "clinic-1", patient_id: null } };
  const lines: string[] = [];
  const err = console.error;
  console.error = (...a: unknown[]) => { lines.push(a.join(" ")); };
  let db = fakeDb({ failAudit: 1 });
  try {
    assert.equal(await logAudit(entry), true);
    assert.equal(db.rows.length, 1);
    db.done();
    db = fakeDb({ failAudit: 2 });
    assert.equal(await logAudit(entry), false);
    assert.equal(db.rows.length, 0);
    assert.match(lines.join("\n"), /not stored.*staff-7.*worklist|not stored.*worklist.*staff-7/);
  } finally { db.done(); console.error = err; }
});

test("keys that are not on the allow list never reach the row", async () => {
  const db = fakeDb();
  try {
    await logAudit({ sessionId: "s", action: "patient.record.viewed", dataType: "patient_record", success: true, metadata: { view: "x", name: "Ellis Marlow", bp: "192/121", clinic_patient_ids: "not-a-list-but-short" } });
    assert.doesNotMatch(JSON.stringify(db.rows), /Ellis|192/);
  } finally { db.done(); }
});

test("clinic actions belong to the staff session, patient actions to the patient, when one browser has both", () => {
  assert.equal(identityFor("clinic.alert.listed", nurse, "pat-1").actor_id, "staff-7");
  assert.deepEqual(identityFor("patient.record.viewed", nurse, "pat-1"), { actor_kind: "patient", actor_id: "pat-1", clinic_id: null, patient_id: "pat-1" });
  assert.equal(identityFor("patient.record.viewed", null, null).actor_kind, "anonymous");
});

test("chartsIn finds patients wherever a list keeps them", () => {
  assert.deepEqual(chartsIn({ items: [{ external_id: "A" }], measures: [{ patients: ["B", "A"] }], rows: [{ patientId: "C", age: 4 }], note: "D" }).sort(), ["A", "B", "C"]);
});

async function clinic() {
  const store = new MemoryClinicStore();
  const c = await store.createClinic("Synthetic");
  const s = await store.addStaff(c.id, "provider", "Synthetic Provider", null, { is_admin: true });
  const actor: Actor = { kind: "staff", clinicId: c.id, staffId: s.id, role: s.role };
  const events: ClinicAccessEvent[] = [];
  let store_ok = true;
  const deps = (a: Actor | null = actor) => ({ store, actor: a, smsEnv: {} as never, asOf: "2027-01-02", access: async (e: ClinicAccessEvent) => { events.push(e); return store_ok; } });
  const get = (view: string, a?: Actor | null) => handleClinicHttp(new Request(`http://x/api/clinic?view=${view}&clinicPatientId=pt-1`), deps(a));
  const post = (body: object) => handleClinicHttp(new Request("http://x/api/clinic", { method: "POST", body: JSON.stringify(body) }), deps());
  return { events, get, post, breakLog: () => { store_ok = false; } };
}

test("every clinic view leaves one row, allowed or refused", async () => {
  const src = readFileSync("src/lib/clinic/http.ts", "utf8");
  const views = [...src.matchAll(/if \(view === "(\w+)"\)/g)].map((m) => m[1]);
  assert.ok(views.length >= 7);
  for (const v of views) {
    const c = await clinic();
    const ok = (await c.get(v)).status === 200;
    assert.deepEqual(c.events.map((e) => [e.kind, e.view, e.success]), [["viewed", v, ok]], v);
    const refused = await clinic();
    assert.equal((await refused.get(v, { kind: "patient", patientId: "nobody" })).status === 200, false, v);
    assert.deepEqual(refused.events.map((e) => e.success), [false], v);
  }
});

test("every clinic action leaves one row", async () => {
  const src = readFileSync("src/lib/clinic/http.ts", "utf8");
  const actions = [...src.matchAll(/if \(action === "(\w+)"\)/g)].map((m) => m[1]);
  assert.ok(actions.length >= 20);
  for (const a of actions) {
    const c = await clinic();
    await c.post({ action: a, clinicPatientId: "pt-1" });
    assert.deepEqual(c.events.map((e) => [e.kind, e.view, e.clinicPatientId]), [[a === "insight" ? "viewed" : "changed", a, "pt-1"]], a);
  }
  const c = await clinic();
  assert.equal((await c.post({ action: "nope" })).status, 400);
  assert.equal(c.events.length, 0);
});

test("a staff view that cannot be logged is not shown; a saved change still goes through", async () => {
  const c = await clinic();
  c.breakLog();
  const r = await c.get("worklist");
  assert.equal(r.status, 503);
  assert.doesNotMatch(await r.text(), /items/);
  assert.equal((await c.post({ action: "thresholds", bp_systolic: 150 })).status, 200);
});

/**
 * The guard. Every route and page that can reach stored data must log, handler by
 * handler. A new screen that forgets fails here, before it ships.
 */
const NO_PATIENT_DATA: Record<string, string> = {
  "api/clinic/sign-in/route.ts POST": "looks up a staff email hash; the sign-in itself is logged at the callback",
  "api/clinic/invites/route.ts POST": "logged inside clinic/onboarding/logic.ts",
  "api/clinic/join/route.ts POST": "logged inside clinic/onboarding/logic.ts",
  "api/clinic/setup/route.ts POST": "logged inside clinic/onboarding/logic.ts",
  "api/clinic/invites/route.ts GET": "staff invite links, no patients",
  "page.tsx default": "home page, reads only whether someone is signed in",
  "api/clinic/settings/route.ts GET": "clinic name and time zone, no patients",
  "api/withings/connect/route.ts GET": "starts the Withings sign-in, reads nothing",
};
const DATA = /getServiceClient|Supabase\w*Store|supabase\w+Store|SupabaseCircleMemberDirectory|decryptJson|loadSavedHistory|readSession\(|onboardingDeps/;
const LOGS = /logAudit|auditAlerts|auditReminders|auditOnboarding|migrationAudit|patientViewed|patientChanged|systemChanged|clinicAccess/;

function functionsOf(src: string): Record<string, string> {
  const at = [...src.matchAll(/^(?:export )?(default )?(?:async )?function (\w+)|^export (default )?async function (\w+)/gm)].map((m) => ({ i: m.index!, name: /export default/.test(m[0]) ? "default" : m[2] || m[4], exported: /^export/.test(m[0]) }));
  return Object.fromEntries(at.map((f, k) => [(f.exported ? "" : "~") + f.name, src.slice(f.i, at[k + 1]?.i ?? src.length)]));
}

/** The text of a handler plus every function in the file it calls, and any library those pass to. */
function reach(fns: Record<string, string>, name: string, seen = new Set<string>()): string {
  if (seen.has(name)) return "";
  seen.add(name);
  const body = fns[name];
  return body + Object.keys(fns).filter((n) => n !== name && new RegExp(`\\b${n.replace("~", "")}\\(`).test(body)).map((n) => reach(fns, n, seen)).join("\n");
}

test("every route and page that reaches stored data writes to the access log", () => {
  const root = path.resolve("src/app");
  const files = (readdirSync(root, { recursive: true }) as string[]).filter((f) => /(^|\/)(route\.ts|page\.tsx)$/.test(f));
  assert.ok(files.length > 40);
  const missing: string[] = [];
  const used = new Set<string>();
  for (const f of files) {
    const fns = functionsOf(readFileSync(path.join(root, f), "utf8"));
    for (const name of Object.keys(fns).filter((n) => !n.startsWith("~"))) {
      const text = reach(fns, name);
      const key = `${f} ${name}`;
      if (!DATA.test(text) || LOGS.test(text)) continue;
      if (NO_PATIENT_DATA[key]) used.add(key);
      else missing.push(key);
    }
  }
  assert.deepEqual(missing, [], "add patientViewed / clinicAccess, or say in NO_PATIENT_DATA why it needs none");
  assert.deepEqual(Object.keys(NO_PATIENT_DATA).filter((k) => !used.has(k)), [], "remove exemptions that no longer apply");
});
