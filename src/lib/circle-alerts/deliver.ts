/**
 * Family alert phone delivery.
 *
 * Critical in-app alerts can notify opted-in care circle members by SMS,
 * and optionally by email. Sending is off unless CAREIQ_CIRCLE_ALERT_SENDING
 * is exactly "on". With the flag off, this records a dry run and sends nothing.
 *
 * Message text names no condition, metric, reading, or patient. Viewers are
 * skipped. STOP opt-outs are skipped. Repeat notices per member are limited.
 * A provider failure never throws to the caller.
 */

import { normalizePhone } from "../clinic/reminders/csv";

export const CIRCLE_ALERT_SENDING_FLAG = "CAREIQ_CIRCLE_ALERT_SENDING";
export const CIRCLE_ALERT_EMAIL_FLAG = "CAREIQ_CIRCLE_ALERT_EMAIL";

export const CIRCLE_SMS_BODY =
  "CareCircle: you have a new alert. Open the app to view it. Reply STOP to opt out.";

export const CIRCLE_EMAIL_SUBJECT = "CareCircle alert";
export const CIRCLE_EMAIL_TEXT =
  "You have a new CareCircle alert. Open the app to view it. Reply STOP to opt out of texts.";

export const SMS_WINDOW_MS = 60 * 60 * 1000;
export const SMS_WINDOW_MAX = 1;

export type DeliveryMode = "dry_run" | "live" | "skipped_informational";

export type MemberChannelStatus =
  | "dry_run"
  | "sent"
  | "failed"
  | "skipped_viewer"
  | "skipped_not_opted_in"
  | "skipped_opt_out"
  | "skipped_rate_limit"
  | "skipped_no_destination"
  | "skipped_email_off"
  | "not_attempted";

export interface CircleMemberContact {
  id: string;
  member_email: string | null;
  member_phone: string | null;
  care_role: string | null;
  alert_level: "critical" | "informational" | string;
  sms_opt_in: boolean;
  email_opt_in: boolean;
  sms_stopped_at: string | null;
}

export interface MemberDeliveryRow {
  member_id: string;
  role: string;
  sms: MemberChannelStatus;
  email: MemberChannelStatus;
}

export interface CircleDeliverySummary {
  mode: DeliveryMode;
  sending_enabled: boolean;
  email_enabled: boolean;
  sms_would_send: number;
  sms_sent: number;
  sms_failed: number;
  email_would_send: number;
  email_sent: number;
  email_failed: number;
  skipped_viewer: number;
  skipped_not_opted_in: number;
  skipped_opt_out: number;
  skipped_rate_limit: number;
  skipped_no_destination: number;
  members: MemberDeliveryRow[];
  note?: string;
}

export interface CircleDeliveryResult {
  delivery_count: number;
  delivery_summary: CircleDeliverySummary;
}

export interface CircleMemberDirectory {
  listMembers(patientId: string): Promise<CircleMemberContact[]>;
  markStopped?(phone: string, at: string): Promise<void>;
  clearStopped?(phone: string): Promise<void>;
  /** False when the opt-in columns from migration 0024 are not in the database yet. */
  schemaReady?: boolean;
}

export function isMissingSchemaError(error: { message?: string; code?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === "42703" || error.code === "42P01") return true;
  return /does not exist|undefined column|undefined table/i.test(error.message || "");
}

function familyMemberCount(n: number): string {
  return n === 1 ? "1 family member" : `${n} family members`;
}

export interface CircleSendLedger {
  countSince(memberId: string, channel: "sms" | "email", sinceIso: string): Promise<number>;
  record(entry: {
    member_id: string;
    patient_id: string;
    channel: "sms" | "email";
    status: string;
    at: string;
  }): Promise<void>;
}

export interface CircleSmsSender {
  send(to: string, body: string): Promise<{ ok: boolean }>;
}

export interface CircleEmailSender {
  send(to: string, subject: string, text: string): Promise<{ ok: boolean }>;
}

export interface CircleDeliveryEnv {
  sendingFlag?: string;
  emailFlag?: string;
}

export interface CircleDeliveryDeps {
  directory: CircleMemberDirectory;
  ledger: CircleSendLedger;
  sms?: CircleSmsSender;
  email?: CircleEmailSender;
  env?: CircleDeliveryEnv;
  nowIso?: () => string;
  phoneStopped?: (phone: string) => Promise<boolean>;
}

export function circleSendingOn(env: CircleDeliveryEnv | undefined): boolean {
  return (env?.sendingFlag || "") === "on";
}

export function circleEmailOn(env: CircleDeliveryEnv | undefined): boolean {
  return circleSendingOn(env) && (env?.emailFlag || "") === "on";
}

export function circleDeliveryEnvFromProcess(
  env: Record<string, string | undefined> = process.env,
): CircleDeliveryEnv {
  return {
    sendingFlag: env[CIRCLE_ALERT_SENDING_FLAG] || "",
    emailFlag: env[CIRCLE_ALERT_EMAIL_FLAG] || "",
  };
}

export function emptySummary(mode: DeliveryMode, sending: boolean, email: boolean): CircleDeliverySummary {
  return {
    mode,
    sending_enabled: sending,
    email_enabled: email,
    sms_would_send: 0,
    sms_sent: 0,
    sms_failed: 0,
    email_would_send: 0,
    email_sent: 0,
    email_failed: 0,
    skipped_viewer: 0,
    skipped_not_opted_in: 0,
    skipped_opt_out: 0,
    skipped_rate_limit: 0,
    skipped_no_destination: 0,
    members: [],
  };
}

function roleOf(member: CircleMemberContact): string {
  const role = (member.care_role || "caregiver").trim().toLowerCase();
  return role || "caregiver";
}

function bumpSkip(summary: CircleDeliverySummary, status: MemberChannelStatus): void {
  if (status === "skipped_viewer") summary.skipped_viewer += 1;
  else if (status === "skipped_not_opted_in") summary.skipped_not_opted_in += 1;
  else if (status === "skipped_opt_out") summary.skipped_opt_out += 1;
  else if (status === "skipped_rate_limit") summary.skipped_rate_limit += 1;
  else if (status === "skipped_no_destination") summary.skipped_no_destination += 1;
}

async function smsSkipReason(
  member: CircleMemberContact,
  deps: CircleDeliveryDeps,
  nowIso: string,
): Promise<MemberChannelStatus | null> {
  if (roleOf(member) === "viewer") return "skipped_viewer";
  if (!member.sms_opt_in) return "skipped_not_opted_in";
  if (member.sms_stopped_at) return "skipped_opt_out";
  const phone = normalizePhone(member.member_phone || "");
  if (!phone) return "skipped_no_destination";
  if (deps.phoneStopped && (await deps.phoneStopped(phone))) return "skipped_opt_out";
  const since = new Date(Date.parse(nowIso) - SMS_WINDOW_MS).toISOString();
  const recent = await deps.ledger.countSince(member.id, "sms", since);
  if (recent >= SMS_WINDOW_MAX) return "skipped_rate_limit";
  return null;
}

async function emailSkipReason(
  member: CircleMemberContact,
  deps: CircleDeliveryDeps,
  sending: boolean,
  emailEnabled: boolean,
  nowIso: string,
): Promise<MemberChannelStatus | null> {
  if (sending && !emailEnabled) return "skipped_email_off";
  if (roleOf(member) === "viewer") return "skipped_viewer";
  if (!member.email_opt_in) return "skipped_not_opted_in";
  const email = (member.member_email || "").trim();
  if (!email) return "skipped_no_destination";
  const since = new Date(Date.parse(nowIso) - SMS_WINDOW_MS).toISOString();
  const recent = await deps.ledger.countSince(member.id, "email", since);
  if (recent >= SMS_WINDOW_MAX) return "skipped_rate_limit";
  return null;
}

/**
 * Plan and, when the flag is on, send notices for one critical alert.
 * Never throws. Callers still write the in-app alert if this fails.
 */
export async function deliverCircleAlert(
  deps: CircleDeliveryDeps,
  input: { patientId: string; severity: "critical" | "informational"; firedAt: string },
): Promise<CircleDeliveryResult> {
  const sending = circleSendingOn(deps.env);
  const emailEnabled = circleEmailOn(deps.env);
  if (input.severity !== "critical") {
    return {
      delivery_count: 0,
      delivery_summary: emptySummary("skipped_informational", sending, emailEnabled),
    };
  }

  const nowIso = deps.nowIso ? deps.nowIso() : input.firedAt || new Date().toISOString();
  const summary = emptySummary(sending ? "live" : "dry_run", sending, emailEnabled);

  try {
    const members = await deps.directory.listMembers(input.patientId);
    if (deps.directory.schemaReady === false) {
      summary.note = "schema_not_ready";
      summary.mode = "dry_run";
      summary.sending_enabled = false;
      return { delivery_count: 0, delivery_summary: summary };
    }
    for (const member of members) {
      const smsSkip = await smsSkipReason(member, deps, nowIso);
      let smsStatus: MemberChannelStatus = smsSkip || (sending ? "failed" : "dry_run");
      if (!smsSkip) {
        summary.sms_would_send += 1;
        if (!sending) {
          smsStatus = "dry_run";
        } else {
          const phone = normalizePhone(member.member_phone || "") || "";
          let ok = false;
          try {
            ok = Boolean(deps.sms && phone && (await deps.sms.send(phone, CIRCLE_SMS_BODY)).ok);
          } catch {
            ok = false;
          }
          smsStatus = ok ? "sent" : "failed";
          if (ok) summary.sms_sent += 1;
          else summary.sms_failed += 1;
        }
        await deps.ledger.record({
          member_id: member.id,
          patient_id: input.patientId,
          channel: "sms",
          status: smsStatus,
          at: nowIso,
        }).catch(() => {});
      } else {
        bumpSkip(summary, smsSkip);
      }

      const emailSkip = await emailSkipReason(member, deps, sending, emailEnabled, nowIso);
      let emailStatus: MemberChannelStatus = emailSkip || (sending ? "failed" : "dry_run");
      if (!emailSkip) {
        summary.email_would_send += 1;
        if (!sending) {
          emailStatus = "dry_run";
        } else {
          const to = (member.member_email || "").trim();
          let ok = false;
          try {
            ok = Boolean(deps.email && to && (await deps.email.send(to, CIRCLE_EMAIL_SUBJECT, CIRCLE_EMAIL_TEXT)).ok);
          } catch {
            ok = false;
          }
          emailStatus = ok ? "sent" : "failed";
          if (ok) summary.email_sent += 1;
          else summary.email_failed += 1;
        }
        await deps.ledger.record({
          member_id: member.id,
          patient_id: input.patientId,
          channel: "email",
          status: emailStatus,
          at: nowIso,
        }).catch(() => {});
      }

      summary.members.push({
        member_id: member.id,
        role: roleOf(member),
        sms: smsStatus,
        email: emailStatus,
      });
    }
  } catch {
    summary.note = "delivery_failed";
  }

  return {
    delivery_count: summary.sms_sent + summary.email_sent,
    delivery_summary: summary,
  };
}

export function deliveryStatusText(summary: CircleDeliverySummary | null | undefined): string {
  if (!summary) return "No text update for this alert yet.";
  if (summary.mode === "skipped_informational") {
    return "This alert is in the app only. It does not send a text.";
  }
  if (summary.note === "schema_not_ready") {
    return "Text alerts are not set up yet. Family members can still see this alert in the app.";
  }
  if (summary.note === "delivery_failed") {
    return "This alert was saved in the app. The text notice could not be completed.";
  }
  if (summary.mode === "dry_run") {
    const parts = [
      `Text alerts are not turned on yet. When they are, this alert would text ${familyMemberCount(summary.sms_would_send)}.`,
    ];
    if (summary.skipped_viewer > 0) {
      parts.push(`${familyMemberCount(summary.skipped_viewer)} can view the alert and would not get a text.`);
    }
    if (summary.skipped_not_opted_in > 0) {
      parts.push(`${familyMemberCount(summary.skipped_not_opted_in)} ${summary.skipped_not_opted_in === 1 ? "has" : "have"} not asked for texts.`);
    }
    if (summary.skipped_opt_out > 0) {
      parts.push(`${familyMemberCount(summary.skipped_opt_out)} asked to stop texts.`);
    }
    if (summary.skipped_rate_limit > 0) {
      parts.push(`${familyMemberCount(summary.skipped_rate_limit)} already got a recent text.`);
    }
    return parts.join(" ");
  }
  const sent = `This alert texted ${familyMemberCount(summary.sms_sent)}.`;
  if (summary.sms_failed > 0) {
    return `${sent} ${familyMemberCount(summary.sms_failed)} could not be reached.`;
  }
  return sent;
}

export class MemoryCircleMemberDirectory implements CircleMemberDirectory {
  members: Array<CircleMemberContact & { patient_id: string }> = [];
  schemaReady = true;

  async listMembers(patientId: string): Promise<CircleMemberContact[]> {
    return this.members.filter((row) => row.patient_id === patientId).map((row) => ({ ...row }));
  }

  async markStopped(phone: string, at: string): Promise<void> {
    const normalized = normalizePhone(phone);
    if (!normalized) return;
    for (const row of this.members) {
      if (normalizePhone(row.member_phone || "") === normalized) row.sms_stopped_at = at;
    }
  }

  async clearStopped(phone: string): Promise<void> {
    const normalized = normalizePhone(phone);
    if (!normalized) return;
    for (const row of this.members) {
      if (normalizePhone(row.member_phone || "") === normalized) row.sms_stopped_at = null;
    }
  }
}

export class MemoryCircleSendLedger implements CircleSendLedger {
  rows: Array<{ member_id: string; patient_id: string; channel: "sms" | "email"; status: string; at: string }> = [];

  async countSince(memberId: string, channel: "sms" | "email", sinceIso: string): Promise<number> {
    return this.rows.filter((row) =>
      row.member_id === memberId &&
      row.channel === channel &&
      row.at >= sinceIso &&
      (row.status === "sent" || row.status === "dry_run" || row.status === "failed"),
    ).length;
  }

  async record(entry: {
    member_id: string;
    patient_id: string;
    channel: "sms" | "email";
    status: string;
    at: string;
  }): Promise<void> {
    this.rows.push({ ...entry });
  }
}

export interface CircleDelivery {
  run(input: {
    patientId: string;
    severity: "critical" | "informational";
    firedAt: string;
  }): Promise<CircleDeliveryResult>;
}

export function circleDeliveryFromDeps(deps: CircleDeliveryDeps): CircleDelivery {
  return {
    run: (input) => deliverCircleAlert(deps, input),
  };
}
