import { noAccessLog } from "../src/lib/clinic/access";
import assert from "node:assert/strict";
import test from "node:test";
import { handleClinicHttp } from "../src/lib/clinic/http";
import { MemoryAlertQueueStore } from "../src/lib/clinic/alerts/queue";
import { MemoryClinicStore } from "../src/lib/clinic/store";
import { MemoryCircleAlertSink, notifyCircle } from "../src/lib/circle-alerts/notify";
import {
  CIRCLE_EMAIL_TEXT,
  CIRCLE_SMS_BODY,
  circleDeliveryFromDeps,
  deliveryStatusText,
  MemoryCircleMemberDirectory,
  MemoryCircleSendLedger,
  type CircleMemberContact,
} from "../src/lib/circle-alerts/deliver";
import { handleCircleAlertInbound } from "../src/lib/circle-alerts/inbound";
import { twilioSignature } from "../src/lib/clinic/twilio-inbound";
import { toPublicCircleAlert } from "../src/lib/circle-alerts/status";

const PATIENT = "11111111-2222-4333-8444-555555555555";

function member(partial: Partial<CircleMemberContact> & { id: string }): CircleMemberContact & { patient_id: string } {
  return {
    patient_id: PATIENT,
    member_email: `${partial.id}@example.test`,
    member_phone: "+15555550111",
    care_role: "caregiver",
    alert_level: "informational",
    sms_opt_in: true,
    email_opt_in: false,
    sms_stopped_at: null,
    ...partial,
  };
}

function setupDelivery(opts: {
  sending?: boolean;
  email?: boolean;
  members?: Array<CircleMemberContact & { patient_id: string }>;
  smsOk?: boolean;
  smsThrow?: boolean;
}) {
  const directory = new MemoryCircleMemberDirectory();
  directory.members = opts.members || [
    member({ id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000001" }),
    member({ id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000002", care_role: "viewer" }),
    member({ id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000003", sms_opt_in: false }),
    member({ id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000004", sms_stopped_at: "2026-11-01T00:00:00.000Z" }),
  ];
  const ledger = new MemoryCircleSendLedger();
  const smsBodies: string[] = [];
  const smsTo: string[] = [];
  const emailBodies: string[] = [];
  const delivery = circleDeliveryFromDeps({
    directory,
    ledger,
    env: {
      sendingFlag: opts.sending ? "on" : "",
      emailFlag: opts.email ? "on" : "",
    },
    nowIso: () => "2026-11-02T09:00:00.000Z",
    sms: {
      async send(to, body) {
        smsTo.push(to);
        smsBodies.push(body);
        if (opts.smsThrow) throw new Error("twilio down");
        return { ok: opts.smsOk !== false };
      },
    },
    email: {
      async send(_to, _subject, text) {
        emailBodies.push(text);
        return { ok: true };
      },
    },
  });
  return { directory, ledger, delivery, smsBodies, smsTo, emailBodies };
}

test("flag off sends nothing and records a dry run", async () => {
  const ctx = setupDelivery({ sending: false });
  const sink = new MemoryCircleAlertSink();
  const ok = await notifyCircle(sink, {
    patientId: PATIENT, kind: "reading_out_of_range", severity: "critical", firedAt: "2026-11-02T09:00:00Z",
  }, ctx.delivery);
  assert.equal(ok, true);
  assert.equal(ctx.smsBodies.length, 0);
  assert.equal(ctx.emailBodies.length, 0);
  const summary = sink.rows[0].delivery_summary;
  assert.equal(summary?.mode, "dry_run");
  assert.equal(summary?.sending_enabled, false);
  assert.equal(summary?.sms_would_send, 1);
  assert.equal(summary?.sms_sent, 0);
  assert.equal(sink.rows[0].delivery_count, 0);
  assert.match(deliveryStatusText(summary), /Text alerts are not turned on yet/);
  assert.match(deliveryStatusText(summary), /would text 1 family member/);
  assert.doesNotMatch(JSON.stringify(sink.rows[0]), /5555550/);
});

test("flag on sends to opted-in eligible members via a mocked provider", async () => {
  const ctx = setupDelivery({ sending: true, email: true, members: [
    member({ id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000001", email_opt_in: true }),
  ] });
  const sink = new MemoryCircleAlertSink();
  await notifyCircle(sink, {
    patientId: PATIENT, kind: "reading_out_of_range", severity: "critical", firedAt: "2026-11-02T09:00:00Z",
  }, ctx.delivery);
  assert.equal(ctx.smsBodies.length, 1);
  assert.equal(ctx.smsBodies[0], CIRCLE_SMS_BODY);
  assert.equal(ctx.emailBodies[0], CIRCLE_EMAIL_TEXT);
  assert.equal(sink.rows[0].delivery_count, 2);
  assert.equal(sink.rows[0].delivery_summary?.sms_sent, 1);
  assert.equal(sink.rows[0].delivery_summary?.email_sent, 1);
});

test("viewers and opted-out members are skipped", async () => {
  const ctx = setupDelivery({ sending: true });
  const outcome = await ctx.delivery.run({ patientId: PATIENT, severity: "critical", firedAt: "2026-11-02T09:00:00Z" });
  assert.equal(ctx.smsTo.length, 1);
  assert.equal(outcome.delivery_summary.skipped_viewer, 1);
  assert.equal(outcome.delivery_summary.skipped_not_opted_in, 1);
  assert.equal(outcome.delivery_summary.skipped_opt_out, 1);
  assert.equal(outcome.delivery_summary.sms_sent, 1);
});

test("repeats are limited per member", async () => {
  const ctx = setupDelivery({ sending: true, members: [member({ id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000001" })] });
  const first = await ctx.delivery.run({ patientId: PATIENT, severity: "critical", firedAt: "2026-11-02T09:00:00Z" });
  const second = await ctx.delivery.run({ patientId: PATIENT, severity: "critical", firedAt: "2026-11-02T09:10:00Z" });
  assert.equal(first.delivery_summary.sms_sent, 1);
  assert.equal(second.delivery_summary.sms_sent, 0);
  assert.equal(second.delivery_summary.skipped_rate_limit, 1);
  assert.equal(ctx.smsBodies.length, 1);
});

test("message body has no health details", () => {
  for (const body of [CIRCLE_SMS_BODY, CIRCLE_EMAIL_TEXT]) {
    assert.match(body, /CareCircle/);
    assert.match(body, /Open the app/);
    assert.match(body, /STOP/);
    assert.doesNotMatch(body, /blood|pressure|glucose|A1C|reading|patient|systolic|mmHg|\d{2,}/i);
  }
});

test("provider failure does not break alert creation", async () => {
  const store = new MemoryClinicStore();
  const queue = new MemoryAlertQueueStore();
  const sink = new MemoryCircleAlertSink();
  const clinic = await store.createClinic("Synthetic FQHC");
  const [patient] = await store.upsertPatients(clinic.id, [{
    external_id: "SYN-0077", age: 70, has_diabetes: true, has_hypertension: true, last_a1c: null, last_a1c_date: null,
    bp_systolic: null, bp_diastolic: null, last_bp_date: null, next_visit_date: null, patient_id: PATIENT,
  }]);
  const ctx = setupDelivery({ sending: true, smsThrow: true, members: [member({ id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000001" })] });
  const res = await handleClinicHttp(new Request("http://x/api/clinic", {
    method: "POST",
    body: JSON.stringify({ action: "reading", clinicPatientId: patient.id, recorded_on: "2026-11-02", kind: "bp", systolic: 187, diastolic: 123 }),
  }), {
    store, actor: { kind: "patient", patientId: PATIENT }, access: noAccessLog, smsEnv: {} as never, asOf: "2026-11-02",
    alertQueue: queue, circleAlerts: sink, circleDelivery: ctx.delivery, nowIso: () => "2026-11-02T09:00:00Z",
  });
  assert.equal(res.status, 200);
  assert.equal(sink.rows.length, 1);
  assert.equal(sink.rows[0].delivery_summary?.sms_failed, 1);
  assert.equal(sink.rows[0].metric, "Home reading out of range");
});

test("informational alerts stay in-app and do not text", async () => {
  const ctx = setupDelivery({ sending: true });
  const outcome = await ctx.delivery.run({ patientId: PATIENT, severity: "informational", firedAt: "2026-11-02T09:00:00Z" });
  assert.equal(outcome.delivery_summary.mode, "skipped_informational");
  assert.equal(ctx.smsBodies.length, 0);
});

test("public alert status strips member ids and phones", () => {
  const pub = toPublicCircleAlert({
    id: "alert-1",
    metric: "Home reading out of range",
    severity: "critical",
    recommendation: "A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one.",
    fired_at: "2026-11-02T09:00:00.000Z",
    delivery_count: 0,
    delivery_summary: {
      mode: "dry_run",
      sending_enabled: false,
      email_enabled: false,
      sms_would_send: 1,
      sms_sent: 0,
      sms_failed: 0,
      email_would_send: 0,
      email_sent: 0,
      email_failed: 0,
      skipped_viewer: 1,
      skipped_not_opted_in: 1,
      skipped_opt_out: 0,
      skipped_rate_limit: 0,
      skipped_no_destination: 0,
      members: [{ member_id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000001", role: "caregiver", sms: "dry_run", email: "skipped_not_opted_in" }],
    },
  });
  assert.ok(pub);
  assert.match(pub!.delivery_status, /Text alerts are not turned on yet/);
  assert.match(pub!.delivery_status, /would text 1 family member/);
  assert.doesNotMatch(JSON.stringify(pub), /aaaaaaaa|5555550|member_id/);
});

test("missing opt-in schema still writes the in-app alert and does not report a failure", async () => {
  const directory = new MemoryCircleMemberDirectory();
  directory.schemaReady = false;
  directory.members = [member({ id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000001" })];
  const delivery = circleDeliveryFromDeps({
    directory,
    ledger: new MemoryCircleSendLedger(),
    env: { sendingFlag: "", emailFlag: "" },
  });
  const sink = new MemoryCircleAlertSink();
  const ok = await notifyCircle(sink, {
    patientId: PATIENT, kind: "reading_out_of_range", severity: "critical", firedAt: "2026-11-02T09:00:00Z",
  }, delivery);
  assert.equal(ok, true);
  assert.equal(sink.rows.length, 1);
  assert.equal(sink.rows[0].delivery_summary?.note, "schema_not_ready");
  assert.match(deliveryStatusText(sink.rows[0].delivery_summary), /not set up yet/);
  assert.doesNotMatch(deliveryStatusText(sink.rows[0].delivery_summary), /failed|could not be completed/i);
});

test("STOP inbound marks the member opted out", async () => {
  const directory = new MemoryCircleMemberDirectory();
  directory.members = [member({ id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000001", member_phone: "+15555550111" })];
  const params = { From: "+15555550111", Body: "STOP" };
  const url = "https://example.test/api/circle/alerts/inbound";
  const signature = twilioSignature("token-example", url, params);
  const rawBody = new URLSearchParams(params).toString();
  const result = await handleCircleAlertInbound({
    url, signature, rawBody, authToken: "token-example", at: "2026-11-02T09:00:00.000Z",
  }, directory);
  assert.equal(result.status, 200);
  assert.equal(directory.members[0].sms_stopped_at, "2026-11-02T09:00:00.000Z");
});
