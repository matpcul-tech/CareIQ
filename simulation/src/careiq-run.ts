/**
 * Drive the real CareIQ clinic HTTP handler, UDS panel, and follow-up list
 * with in-memory stores. No live database, SMS, email, or model call.
 */

import { noAccessLog } from "../../src/lib/clinic/access";
import { handleClinicHttp } from "../../src/lib/clinic/http";
import { MemoryClinicStore } from "../../src/lib/clinic/store";
import { MemoryAlertQueueStore, listAlertQueue } from "../../src/lib/clinic/alerts/queue";
import { MemoryUdsPanelStore } from "../../src/lib/clinic/uds/panel-store";
import { viewUdsPanel } from "../../src/lib/clinic/uds/actions";
import { calendarYearPeriod } from "../../src/lib/clinic/uds/measures";
import { buildFollowUpList } from "../../src/lib/clinic/followups/logic";
import { MemoryCircleAlertSink, type CircleAlertRow } from "../../src/lib/circle-alerts/notify";
import {
  circleDeliveryFromDeps,
  MemoryCircleMemberDirectory,
  MemoryCircleSendLedger,
  type CircleDelivery,
} from "../../src/lib/circle-alerts/deliver";
import { uspstfList } from "../../src/lib/uspstf";
import type { Actor } from "../../src/lib/clinic/logic";
import type { Family } from "./population";
import type { DayReading } from "./generator";
import { addDays } from "./generator";

export interface ClinicRuntime {
  key: string;
  name: string;
  store: MemoryClinicStore;
  queue: MemoryAlertQueueStore;
  panel: MemoryUdsPanelStore;
  circle: MemoryCircleAlertSink;
  circleDelivery: CircleDelivery;
  circleDirectory: MemoryCircleMemberDirectory;
  circleLedger: MemoryCircleSendLedger;
  clinicId: string;
  staffActor: Actor;
  patients: Map<string, { clinicPatientId: string; family: Family }>;
}

export interface CareIqDayResult {
  clinicKey: string;
  worklist: unknown;
  gaps: unknown;
  measures: unknown;
  alerts: unknown;
  followUps: unknown;
  uds: unknown;
  circleRows: CircleAlertRow[];
  ignoredKinds: Array<{ familyId: string; requested: string; storedKind: string | null; status: number }>;
  familyNotifyMisses: Array<{ familyId: string; reason: string }>;
}

function jsonReq(method: string, url: string, body?: unknown): Request {
  return new Request(url, {
    method,
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
}

export async function openClinicRuntime(key: string, name: string, families: Family[], asOf: string): Promise<ClinicRuntime> {
  const store = new MemoryClinicStore();
  const clinic = await store.createClinic(name);
  const staff = await store.addStaff(clinic.id, "provider", `Fictional Dr. ${key}`, "555-010-0100", { is_admin: true });
  const staffActor: Actor = { kind: "staff", clinicId: clinic.id, staffId: staff.id, role: "provider" };
  const patients = new Map<string, { clinicPatientId: string; family: Family }>();
  const panelPatients = [];

  for (const family of families) {
    const saved = await store.upsertPatients(clinic.id, [{
      external_id: family.familyId,
      age: family.age,
      has_diabetes: family.hasDiabetes,
      has_hypertension: family.hasHypertension,
      last_a1c: family.baselineA1c,
      last_a1c_date: family.lastA1cDate,
      bp_systolic: family.baselineSys,
      bp_diastolic: family.baselineDia,
      last_bp_date: addDays(asOf, -2),
      next_visit_date: addDays(asOf, family.nextVisitOffsetDays),
      patient_id: family.patientUserId,
      sex: family.sex,
      last_fit_date: null,
      last_colonoscopy_date: family.lastColonoscopy,
      last_mammogram_date: family.lastMammogram,
      last_pap_date: family.lastPap,
    }]);
    const row = saved[0];
    patients.set(family.familyId, { clinicPatientId: row.id, family });
    const patientActor: Actor = { kind: "patient", patientId: family.patientUserId };
    await handleClinicHttp(jsonReq("POST", "http://sim.local/api/clinic", {
      action: "add_member",
      clinicPatientId: row.id,
      role: "caregiver",
      displayName: family.members[0].name,
    }), {
      store,
      actor: patientActor,
      access: noAccessLog, smsEnv: {},
      asOf,
    });
    panelPatients.push({
      patientId: family.familyId,
      birthDate: family.birthDate,
      sex: family.sex,
      hypertension: family.hasHypertension,
      diabetes: family.hasDiabetes,
      bp: [{ date: addDays(asOf, -2), systolic: family.baselineSys, diastolic: family.baselineDia, source: "csv" as const }],
      a1c: family.lastA1cDate ? [{ date: family.lastA1cDate, value: family.baselineA1c, source: "csv" as const }] : [],
      visitDates: [addDays(asOf, -20)],
      mammograms: family.lastMammogram ? [family.lastMammogram] : [],
      colorectalScreens: family.lastColonoscopy ? [{ date: family.lastColonoscopy, type: "colonoscopy" as const }] : [],
      cervicalScreens: family.lastPap ? [{ date: family.lastPap, type: "cytology" as const }] : [],
      phqResults: family.trajectory === "screening_gap" ? [] : [{ date: addDays(asOf, -15), tool: "phq2" as const, score: 0 }],
      tobaccoScreens: family.trajectory === "screening_gap" ? [] : [{ date: addDays(asOf, -15), user: false }],
      statin: family.hasDiabetes && family.age >= 40,
    });
  }

  const panel = new MemoryUdsPanelStore();
  await panel.replacePanel(clinic.id, panelPatients);
  const circleDirectory = new MemoryCircleMemberDirectory();
  const circleLedger = new MemoryCircleSendLedger();
  for (const family of families) {
    seedFamilyCircle(circleDirectory, family);
  }
  return {
    key,
    name,
    store,
    queue: new MemoryAlertQueueStore(),
    panel,
    circle: new MemoryCircleAlertSink(),
    circleDirectory,
    circleLedger,
    circleDelivery: circleDeliveryFromDeps({
      directory: circleDirectory,
      ledger: circleLedger,
      env: { sendingFlag: "", emailFlag: "" },
    }),
    clinicId: clinic.id,
    staffActor,
    patients,
  };
}

function seedFamilyCircle(directory: MemoryCircleMemberDirectory, family: Family): void {
  const n = family.familyId.replace(/\D/g, "").padStart(2, "0");
  directory.members.push(
    {
      patient_id: family.patientUserId,
      id: `aaaaaaaa-0001-4000-8000-0000000000${n}`,
      member_email: family.members[0].email,
      member_phone: `+15555551${n}01`,
      care_role: "caregiver",
      alert_level: "informational",
      sms_opt_in: true,
      email_opt_in: true,
      sms_stopped_at: null,
    },
    {
      patient_id: family.patientUserId,
      id: `aaaaaaaa-0002-4000-8000-0000000000${n}`,
      member_email: `viewer-${family.familyId.toLowerCase()}@example.test`,
      member_phone: `+15555551${n}02`,
      care_role: "viewer",
      alert_level: "informational",
      sms_opt_in: true,
      email_opt_in: true,
      sms_stopped_at: null,
    },
    {
      patient_id: family.patientUserId,
      id: `aaaaaaaa-0003-4000-8000-0000000000${n}`,
      member_email: `pending-${family.familyId.toLowerCase()}@example.test`,
      member_phone: `+15555551${n}03`,
      care_role: "caregiver",
      alert_level: "critical",
      sms_opt_in: false,
      email_opt_in: false,
      sms_stopped_at: null,
    },
    {
      patient_id: family.patientUserId,
      id: `aaaaaaaa-0004-4000-8000-0000000000${n}`,
      member_email: `stopped-${family.familyId.toLowerCase()}@example.test`,
      member_phone: `+15555551${n}04`,
      care_role: "caregiver",
      alert_level: "informational",
      sms_opt_in: true,
      email_opt_in: false,
      sms_stopped_at: "2026-01-01T00:00:00.000Z",
    },
  );
}

async function probeIgnoredKinds(asOf: string): Promise<CareIqDayResult["ignoredKinds"]> {
  const store = new MemoryClinicStore();
  const clinic = await store.createClinic("Fictional probe clinic");
  const patientUserId = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
  const saved = await store.upsertPatients(clinic.id, [{
    external_id: "PROBE-01",
    age: 40,
    has_diabetes: false,
    has_hypertension: false,
    last_a1c: null,
    last_a1c_date: null,
    bp_systolic: null,
    bp_diastolic: null,
    last_bp_date: null,
    next_visit_date: null,
    patient_id: patientUserId,
    sex: "female",
  }]);
  const actor: Actor = { kind: "patient", patientId: patientUserId };
  const out: CareIqDayResult["ignoredKinds"] = [];
  for (const kind of ["heart_rate", "steps", "sleep", "weight"] as const) {
    const res = await handleClinicHttp(jsonReq("POST", "http://sim.local/api/clinic", {
      action: "reading",
      clinicPatientId: saved[0].id,
      kind,
      systolic: 70,
      diastolic: 0,
      recorded_on: asOf,
    }), { store, actor, access: noAccessLog, smsEnv: {}, asOf });
    const stored = (await store.listReadings(saved[0].id)).slice(-1)[0];
    out.push({ familyId: "PROBE-01", requested: kind, storedKind: stored?.kind ?? null, status: res.status });
  }
  return out;
}

export async function runCareIqDay(runtime: ClinicRuntime, readings: DayReading[], asOf: string): Promise<CareIqDayResult> {
  const ignoredKinds: CareIqDayResult["ignoredKinds"] = [];
  const familyNotifyMisses: CareIqDayResult["familyNotifyMisses"] = [];
  const beforeCircle = runtime.circle.rows.length;
  if (runtime.key === "willowbend") {
    const probe = await probeIgnoredKinds(asOf);
    ignoredKinds.push(...probe);
  }

  for (const reading of readings) {
    const linked = runtime.patients.get(reading.familyId);
    if (!linked) continue;
    const actor: Actor = { kind: "patient", patientId: linked.family.patientUserId };
    const deps = {
      store: runtime.store,
      actor,
      access: noAccessLog, smsEnv: {},
      asOf,
      alertQueue: runtime.queue,
      circleAlerts: runtime.circle,
      circleDelivery: runtime.circleDelivery,
      nowIso: () => `${asOf}T12:00:00.000Z`,
    };

    const bpRes = await handleClinicHttp(jsonReq("POST", "http://sim.local/api/clinic", {
      action: "reading",
      clinicPatientId: linked.clinicPatientId,
      kind: "bp",
      systolic: reading.systolic,
      diastolic: reading.diastolic,
      recorded_on: asOf,
    }), deps);
    if (!bpRes.ok) {
      familyNotifyMisses.push({ familyId: reading.familyId, reason: `BP reading HTTP ${bpRes.status}` });
    }

    if (linked.family.hasDiabetes || reading.glucose >= 180 || reading.glucose < 70) {
      await handleClinicHttp(jsonReq("POST", "http://sim.local/api/clinic", {
        action: "reading",
        clinicPatientId: linked.clinicPatientId,
        kind: "glucose",
        glucose: reading.glucose,
        recorded_on: asOf,
      }), deps);
    }

    if (reading.a1c != null) {
      await runtime.store.updatePatient(linked.clinicPatientId, {
        last_a1c: reading.a1c,
        last_a1c_date: asOf,
      });
    }


    const queuedToday = (await runtime.queue.list(runtime.clinicId)).filter((a) => a.clinicPatientId === linked.clinicPatientId && a.createdAt.startsWith(asOf));
    const circleToday = runtime.circle.rows.filter((r) => r.patient_id === linked.family.patientUserId && r.fired_at.startsWith(asOf));
    if (queuedToday.length > 0 && circleToday.length === 0) {
      familyNotifyMisses.push({
        familyId: reading.familyId,
        reason: "Clinic alert queue fired but no in-app CareCircle row was written for this patient today",
      });
    }
  }

  const worklist = await handleClinicHttp(jsonReq("GET", "http://sim.local/api/clinic?view=worklist"), {
    store: runtime.store, actor: runtime.staffActor, access: noAccessLog, smsEnv: {}, asOf,
  }).then((r) => r.json());
  const gaps = await handleClinicHttp(jsonReq("GET", "http://sim.local/api/clinic?view=gaps"), {
    store: runtime.store, actor: runtime.staffActor, access: noAccessLog, smsEnv: {}, asOf,
  }).then((r) => r.json());
  const measures = await handleClinicHttp(jsonReq("GET", "http://sim.local/api/clinic?view=measures"), {
    store: runtime.store, actor: runtime.staffActor, access: noAccessLog, smsEnv: {}, asOf,
  }).then((r) => r.json());
  const alerts = await listAlertQueue(runtime.queue, async () => {}, runtime.staffActor, { includeResolved: false });
  const uds = await viewUdsPanel(runtime.store, runtime.panel, runtime.staffActor, calendarYearPeriod(Number(asOf.slice(0, 4))));
  const followUps = buildFollowUpList({
    today: asOf,
    alerts: alerts.ok ? alerts.data.items.map((a) => ({
      patientId: a.patientId,
      severity: a.severity,
      status: a.status,
      createdAt: a.createdAt,
      guidance: a.guidance,
    })) : [],
    gaps: uds.ok ? uds.data.rows.map((r) => ({ patientId: r.patientId, gapsDue: r.gapsDue })) : [],
    appointments: [...runtime.patients.values()].map((p) => ({
      patientId: p.family.familyId,
      date: addDays(asOf, p.family.nextVisitOffsetDays),
      visitType: "follow-up",
      reachable: true,
      optedOut: false,
    })),
    calls: [],
  });

  return {
    clinicKey: runtime.key,
    worklist,
    gaps,
    measures,
    alerts: alerts.ok ? alerts.data : alerts,
    followUps,
    uds: uds.ok ? uds.data : uds,
    circleRows: runtime.circle.rows.slice(beforeCircle),
    ignoredKinds,
    familyNotifyMisses,
  };
}

export function uspstfFor(family: Family) {
  return uspstfList({ age: family.age, sex: family.sex, smoking: "never" });
}
