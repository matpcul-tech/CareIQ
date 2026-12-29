/**
 * One command daily simulation.
 *   npm run sim:day
 * Seeds about 30 days on the first run so the first report has history.
 */

import { spawn } from "node:child_process";
import { mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { applySafeEnv, installNetworkGuard } from "./isolation";
import { applySchema, getMeta, setMeta, simDatabaseUrl, withPool } from "./pg";
import { buildPopulation, CLINICS, type Family } from "./population";
import { addDays, generateDay, type DayReading } from "./generator";
import { openClinicRuntime, runCareIqDay, type ClinicRuntime } from "./careiq-run";
import { scoreDay } from "./compare";
import { collectIssues } from "./issues";
import { buildReport, renderMarkdown } from "./report";
import { ingestFamilyDay, loadWearableHistory, wearableDayDone, type WearableDayResult } from "./wearable-day";
import { CAREIQ_FAMILY_METRICS } from "./compare";
import { evaluateWearableDay } from "./wearable-trends";
import type pg from "pg";

const CARE_OS_SHA = "8c9bd879650259a8576b572c814dc0b9c4069e1e";
const SEED_DAYS = Math.max(1, Number(process.env.SIM_SEED_DAYS || 30));
const KEEP_DAYS = 45;

interface RuntimeState {
  startDay: string;
  lastDay: string | null;
  clinics: Record<string, SerializedClinic>;
}

interface SerializedClinic {
  store: unknown;
  queueRows: unknown;
  panelRows: unknown;
  circleRows: unknown;
}

function todayUtc(): string {
  return process.env.SIM_DAY || new Date().toISOString().slice(0, 10);
}

async function ensureCareOs(): Promise<void> {
  const dest = path.join(process.cwd(), "simulation/.cache/care-os");
  try {
    await access(path.join(dest, "src/app/api/alerts/route.ts"));
  } catch {
    await mkdir(path.join(process.cwd(), "simulation/.cache"), { recursive: true });
    await run("git", ["clone", "--depth", "1", "https://github.com/matpcul-tech/care-os.git", dest]);
  }
  try {
    await access(path.join(dest, "node_modules/next"));
  } catch {
    await run("npm", ["install", "--ignore-scripts"], dest);
  }
  const sha = (await run("git", ["rev-parse", "HEAD"], dest)).trim();
  if (sha !== CARE_OS_SHA) {
    console.warn(`CareCircle checkout is ${sha}, expected pinned ${CARE_OS_SHA}. Continuing with the checked out public tree.`);
  }
}

function run(cmd: string, args: string[], cwd = process.cwd()): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => { out += d.toString(); });
    child.stderr.on("data", (d) => { err += d.toString(); });
    child.on("close", (code) => {
      if (code === 0) resolve(out);
      else reject(new Error(`${cmd} ${args.join(" ")} failed: ${err || out}`));
    });
  });
}

function workerEnv(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    DATABASE_URL: simDatabaseUrl(),
    NODE_OPTIONS: `--require ${path.join(process.cwd(), "simulation/neon-preload.cjs")}`,
    NODE_PATH: path.join(process.cwd(), "node_modules"),
  };
}

let worker: ReturnType<typeof spawn> | null = null;
let workerBuf = "";
const workerWaiters: Array<(value: any) => void> = [];

function startWorker(): void {
  if (worker) return;
  const dest = path.join(process.cwd(), "simulation/.cache/care-os");
  worker = spawn(
    path.join(process.cwd(), "node_modules/.bin/tsx"),
    [path.join(process.cwd(), "simulation/src/carecircle-worker.ts")],
    {
      cwd: dest,
      env: {
        ...workerEnv(),
        AUTH_SECRET: process.env.AUTH_SECRET,
        CAREIQ_ALERT_SIGNING_KEY: process.env.CAREIQ_ALERT_SIGNING_KEY,
      },
      stdio: ["pipe", "pipe", "pipe"],
    },
  );
  worker.stdout?.on("data", (chunk) => {
    workerBuf += chunk.toString();
    let idx = workerBuf.indexOf("\n");
    while (idx >= 0) {
      const line = workerBuf.slice(0, idx);
      workerBuf = workerBuf.slice(idx + 1);
      const waiter = workerWaiters.shift();
      if (waiter) {
        try { waiter(JSON.parse(line || "{}")); }
        catch { waiter({ error: line }); }
      }
      idx = workerBuf.indexOf("\n");
    }
  });
  worker.stderr?.on("data", (chunk) => {
    const text = chunk.toString();
    if (text.trim()) console.error(text.trim());
  });
}

function stopWorker(): void {
  if (worker) {
    worker.kill("SIGTERM");
    worker = null;
  }
}

function callWorker(job: unknown): Promise<any> {
  startWorker();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("CareCircle worker timed out")), 20000);
    workerWaiters.push((value) => {
      clearTimeout(timer);
      resolve(value);
    });
    worker!.stdin!.write(`${JSON.stringify(job)}\n`);
  });
}

async function postCircleAlerts(patientId: string, vitals: Record<string, number | null>): Promise<any> {
  return callWorker({ op: "post_alerts", patientId, vitals });
}

async function getCircleAlerts(memberUserId: string, memberEmail: string, patientId: string): Promise<any> {
  return callWorker({ op: "get_circle_alerts", memberUserId, memberEmail, patientId });
}

async function seedCareCircleDb(pool: pg.Pool, families: Family[]): Promise<void> {
  for (const family of families) {
    await pool.query(
      `insert into auth.users (id, aud, role, email, email_confirmed_at, confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
       values ($1, 'authenticated', 'authenticated', $2, now(), now(), '{}'::jsonb, '{}'::jsonb, now(), now())
       on conflict (id) do nothing`,
      [family.patientUserId, family.patientEmail],
    );
    await pool.query(
      `insert into auth.users (id, aud, role, email, email_confirmed_at, confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
       values ($1, 'authenticated', 'authenticated', $2, now(), now(), '{}'::jsonb, '{}'::jsonb, now(), now())
       on conflict (id) do nothing`,
      [family.memberUserId, family.members[0].email],
    );
    await pool.query(
      `insert into public.care_circle (patient_id, member_email, member_name, relationship, alert_level, member_user_id, member_phone, care_role)
       values ($1, $2, $3, 'caregiver', 'informational', $4, null, 'caregiver')
       on conflict do nothing`,
      [family.patientUserId, family.members[0].email, family.members[0].name, family.memberUserId],
    );
  }
}

function serializeClinic(runtime: ClinicRuntime): SerializedClinic {
  return {
    store: {
      clinics: runtime.store.clinics,
      staff: runtime.store.staff,
      thresholds: [...runtime.store.thresholds.entries()],
      patients: runtime.store.patients,
      members: runtime.store.members,
      readings: runtime.store.readings,
      alerts: runtime.store.alerts,
      messages: runtime.store.messages,
      checkins: runtime.store.checkins,
      outreach: runtime.store.outreach,
      minutes: runtime.store.minutes,
      screens: runtime.store.screens,
      safety: runtime.store.safety,
    },
    queueRows: runtime.queue.rows,
    panelRows: [...runtime.panel.rows.entries()],
    circleRows: runtime.circle.rows,
  };
}

async function restoreClinic(runtime: ClinicRuntime, saved: SerializedClinic): Promise<void> {
  const store = saved.store as any;
  runtime.store.clinics = store.clinics;
  runtime.store.staff = store.staff;
  runtime.store.thresholds = new Map(store.thresholds);
  runtime.store.patients = store.patients;
  runtime.store.members = store.members;
  runtime.store.readings = store.readings;
  runtime.store.alerts = store.alerts;
  runtime.store.messages = store.messages;
  runtime.store.checkins = store.checkins;
  runtime.store.outreach = store.outreach;
  runtime.store.minutes = store.minutes;
  runtime.store.screens = store.screens;
  runtime.store.safety = store.safety;
  runtime.queue.rows = saved.queueRows as any;
  runtime.panel.rows = new Map(saved.panelRows as any);
  runtime.circle.rows = saved.circleRows as any;
  runtime.clinicId = runtime.store.clinics[0].id;
  const staff = runtime.store.staff[0];
  runtime.staffActor = { kind: "staff", clinicId: runtime.clinicId, staffId: staff.id, role: "provider" };
  runtime.patients.clear();
  const families = buildPopulation();
  for (const family of families.filter((f) => f.clinicKey === runtime.key)) {
    const row = runtime.store.patients.find((p) => p.external_id === family.familyId);
    if (row) runtime.patients.set(family.familyId, { clinicPatientId: row.id, family });
  }
}

async function persistCircleRows(pool: pg.Pool, rows: Array<{ patient_id: string; metric: string; severity: string; recommendation: string; fired_at: string }>): Promise<void> {
  for (const row of rows) {
    await pool.query(
      `insert into public.care_circle_alerts (patient_id, metric, severity, recommendation, fired_at, delivery_count, delivery_summary)
       values ($1, $2, $3, $4, $5, 0, null)`,
      [row.patient_id, row.metric, row.severity, row.recommendation, row.fired_at],
    );
  }
}

async function runOneDay(opts: {
  pool: pg.Pool;
  day: string;
  dayIndex: number;
  families: Family[];
  runtimes: Map<string, ClinicRuntime>;
  writeReport: boolean;
}): Promise<void> {
  const readings = opts.families.map((f) => generateDay(f, opts.day, opts.dayIndex));
  for (const reading of readings) {
    const family = opts.families.find((f) => f.familyId === reading.familyId)!;
    await opts.pool.query(
      `insert into public.sim_reading(day, family_id, clinic_id, payload) values ($1, $2, $3, $4::jsonb)`,
      [opts.day, reading.familyId, family.clinicKey, JSON.stringify(reading)],
    );
  }

  const wearableResults: WearableDayResult[] = [];
  for (const family of opts.families) {
    const reading = readings.find((r) => r.familyId === family.familyId)!;
    wearableResults.push(await ingestFamilyDay(opts.pool, family, reading));
  }

  const clinicResults = [];
  for (const clinic of CLINICS) {
    const runtime = opts.runtimes.get(clinic.key)!;
    const clinicReadings = readings.filter((r) => opts.families.find((f) => f.familyId === r.familyId)?.clinicKey === clinic.key);
    const result = await runCareIqDay(runtime, clinicReadings, opts.day);
    clinicResults.push(result);
    await persistCircleRows(opts.pool, result.circleRows);
  }

  const circlePost = new Map<string, { status: number; flagged: boolean; metrics: string[] }>();
  const circleGet = new Map<string, { status: number; metrics: string[] }>();
  const familyAlerts = new Map<string, Array<{ metric: string; fired_at: string }>>();
  const workerErrors: string[] = [];

  for (const family of opts.families) {
    const reading = readings.find((r) => r.familyId === family.familyId)!;
    try {
      const got = await getCircleAlerts(family.memberUserId, family.members[0].email, family.patientUserId);
      if (got?.error) workerErrors.push(String(got.error));
      if (got.error) workerErrors.push(String(got.error));
      const alerts = Array.isArray(got.body?.alerts) ? got.body.alerts : [];
      const parsed = alerts
        .map((a: { metric: string; fired_at: string; severity?: string; recommendation?: string }) => ({
          metric: a.metric,
          fired_at: a.fired_at,
          severity: a.severity,
          recommendation: a.recommendation,
        }))
        .filter((a: { metric: string }) => CAREIQ_FAMILY_METRICS.includes(a.metric));
      circleGet.set(family.familyId, { status: got.status || 0, metrics: parsed.map((a: { metric: string }) => a.metric) });
      familyAlerts.set(family.familyId, parsed);
    } catch (err) {
      workerErrors.push((err as Error).message);
    }
    try {
      const posted = await postCircleAlerts(family.patientUserId, {
        a1c: reading.a1c,
        ldl: reading.ldl,
        bp_systolic: reading.systolic,
        bp_diastolic: reading.diastolic,
        glucose: reading.glucose,
      });
      if (posted?.error) workerErrors.push(String(posted.error));
      if (posted.error) workerErrors.push(String(posted.error));
      const flags = Array.isArray(posted.body?.flags) ? posted.body.flags : [];
      circlePost.set(family.familyId, {
        status: posted.status || 0,
        flagged: Boolean(posted.body?.flagged),
        metrics: flags.map((f: { metric: string }) => f.metric),
      });
    } catch (err) {
      workerErrors.push((err as Error).message);
    }
  }

  if (!opts.writeReport) return;

  const history = await opts.pool.query("select count(*)::int as n from public.sim_day");
  const scores = scoreDay(opts.families, readings, clinicResults, familyAlerts);
  const wearableEval = evaluateWearableDay({
    day: opts.day,
    families: opts.families,
    results: wearableResults,
    history: await loadWearableHistory(opts.pool, opts.families),
  });
  const collected = collectIssues({
    families: opts.families,
    readings,
    clinics: clinicResults,
    circlePost,
    circleGet,
    workerErrors,
    wearableGaps: wearableEval.gaps,
  });
  const report = buildReport({
    day: opts.day,
    historyDays: history.rows[0].n,
    families: opts.families,
    readings,
    clinics: clinicResults,
    scores,
    issues: collected.issues,
    probes: collected.probes,
    familyAlerts,
    wearableResults,
    wearableFindings: wearableEval.findings,
  });
  const md = renderMarkdown(report);
  await opts.pool.query(
    `insert into public.sim_day(day, report_json, report_md) values ($1, $2::jsonb, $3)
     on conflict (day) do update set report_json = excluded.report_json, report_md = excluded.report_md`,
    [opts.day, JSON.stringify(report), md],
  );
  const outDir = path.join(process.cwd(), "simulation/reports");
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, `${opts.day}.json`), JSON.stringify(report, null, 2));
  await writeFile(path.join(outDir, `${opts.day}.md`), md);
  await writeFile(path.join(outDir, "latest.json"), JSON.stringify(report, null, 2));
  await writeFile(path.join(outDir, "latest.md"), md);
  if (opts.day === (process.env.SIM_DAY || new Date().toISOString().slice(0, 10))) console.log(md);
}

async function backfillWearables(pool: pg.Pool, families: Family[], startDay: string, lastDay: string | null): Promise<void> {
  if (!lastDay) return;
  let cursor = startDay;
  let index = 0;
  while (cursor <= lastDay) {
    for (const family of families) {
      if (await wearableDayDone(pool, family.familyId, cursor)) continue;
      const reading = generateDay(family, cursor, index);
      await ingestFamilyDay(pool, family, reading);
    }
    cursor = addDays(cursor, 1);
    index += 1;
  }
}

async function main() {
  const db = simDatabaseUrl();
  applySafeEnv(db);
  installNetworkGuard();
  await ensureCareOs();
  startWorker();
  const ping = await callWorker({ op: "ping" });
  if (!ping?.ok) throw new Error(`CareCircle worker ping failed: ${JSON.stringify(ping)}`);

  try {
  await withPool(async (pool) => {
    await applySchema(pool);
    const families = buildPopulation();
    await seedCareCircleDb(pool, families);
    const today = todayUtc();
    let state = await getMeta<RuntimeState>(pool, "runtime");
    if (!state) {
      state = { startDay: addDays(today, -(SEED_DAYS - 1)), lastDay: null, clinics: {} };
    }

    const runtimes = new Map<string, ClinicRuntime>();
    for (const clinic of CLINICS) {
      const clinicFamilies = families.filter((f) => f.clinicKey === clinic.key);
      const runtime = await openClinicRuntime(clinic.key, clinic.name, clinicFamilies, state.startDay);
      if (state.clinics[clinic.key]) await restoreClinic(runtime, state.clinics[clinic.key]);
      runtimes.set(clinic.key, runtime);
    }

    if (state.lastDay === today) {
      const existing = await pool.query("select report_md from public.sim_day where day = $1", [today]);
      if (existing.rows[0]) {
        console.log(existing.rows[0].report_md);
        return;
      }
    }

    let cursor = state.lastDay ? addDays(state.lastDay, 1) : state.startDay;
    let index = state.lastDay ? Math.round((Date.parse(`${state.lastDay}T00:00:00Z`) - Date.parse(`${state.startDay}T00:00:00Z`)) / 86400000) + 1 : 0;
    await backfillWearables(pool, families, state.startDay, state.lastDay);
    while (cursor <= today) {
      await runOneDay({ pool, day: cursor, dayIndex: index, families, runtimes, writeReport: true });
      state.lastDay = cursor;
      for (const clinic of CLINICS) state.clinics[clinic.key] = serializeClinic(runtimes.get(clinic.key)!);
      await setMeta(pool, "runtime", state);
      cursor = addDays(cursor, 1);
      index += 1;
    }
    const cutoff = addDays(today, -(KEEP_DAYS - 1));
    await pool.query("delete from public.sim_day where day < $1", [cutoff]);
    await pool.query("delete from public.sim_reading where day < $1", [cutoff]);
    await pool.query("delete from public.care_circle_alerts where fired_at < $1::date", [cutoff]);
    await pool.query("delete from public.phi_access_log where created_at < $1::date", [cutoff]);
    await pool.query(
      `delete from public.wearable_data where id in (
         select wearable_id from public.sim_wearable_day where day < $1 and wearable_id is not null
       )`,
      [cutoff],
    );
    await pool.query("delete from public.sim_wearable_day where day < $1", [cutoff]);
    await pool.query("delete from public.audit_log where ts < $1::date", [cutoff]);
  });
  } finally {
    stopWorker();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
