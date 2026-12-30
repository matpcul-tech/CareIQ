import "server-only";

import { cookies, headers } from "next/headers";
import { ANONYMOUS, identityFor, type AuditIdentity } from "@/lib/audit-identity";
import { readClinicActor } from "@/lib/clinic/token";
import { sha256Hex } from "@/lib/crypto";
import { readSession } from "@/lib/session";
import { getServiceClient } from "@/lib/supabase-server";

export type AuditAction =
  | "auth.magic_link.requested"
  | "auth.magic_link.consumed"
  | "auth.session.expired"
  | "auth.session.rotated"
  | "auth.session.invalid"
  | "patient.profile.created"
  | "patient.profile.read"
  | "patient.profile.updated"
  | "patient.history.created"
  | "patient.history.read"
  | "patient.history.updated"
  | "patient.lab_file.uploaded"
  | "patient.lab_file.read"
  | "patient.lab_file.deleted"
  | "patient.wearable.uploaded"
  | "patient.wearable.read"
  | "shield.invoked"
  | "shield.failed"
  | "shield.unavailable"
  | "shield.decrypt"
  | "rate_limit.exceeded"
  | "csrf.failed"
  | "validation.failed"
  | "carecircle.invite.created"
  | "clinic.alert.created"
  | "clinic.alert.acknowledged"
  | "clinic.alert.resolved"
  | "clinic.alert.listed"
  | "clinic.appointments.imported"
  | "clinic.reminders.viewed"
  | "clinic.reminders.dispatched"
  | "clinic.reminders.template"
  | "clinic.reminders.inbound"
  | "clinic.setup.redeemed"
  | "clinic.setup.failed"
  | "clinic.invite_link.created"
  | "clinic.invite_link.redeemed"
  | "clinic.invite_link.failed"
  | "clinic.invite_link.revoked"
  | "clinic.followups.viewed"
  | "clinic.followups.call_logged"
  | "clinic.settings.time_zone"
  | "patient.e2e.migration.read"
  | "patient.e2e.migration.finished"
  | "patient.record.viewed"
  | "patient.record.changed"
  | "clinic.record.viewed"
  | "clinic.record.changed"
  | "system.record.changed";

export type DataType =
  | "none"
  | "profile"
  | "health_history"
  | "lab_file"
  | "wearable"
  | "session"
  | "auth"
  | "ai_inference"
  | "care_circle_invites"
  | "clinic_alert"
  | "clinic_reminder"
  | "clinic_onboarding"
  | "clinic_followup"
  | "e2e_migration"
  | "patient_record"
  | "clinic_record";

/** Arrays only for clinic_patient_ids. */
export type AuditMetadata = Record<string, string | number | boolean | null | string[]>;

export interface AuditEntry {
  sessionId: string;
  action: AuditAction;
  dataType: DataType;
  success: boolean;
  metadata?: AuditMetadata;
  /** Only when the request's cookies cannot say who it is (sign-in, webhooks, family tokens). */
  actor?: AuditIdentity;
}

/** Who is asking, from the signed cookies on this request. */
function identityOfRequest(action: string): AuditIdentity {
  try {
    const token = headers().get("x-care-circle-token") || cookies().get("sov_clinic")?.value || "";
    return identityFor(action, readClinicActor(token, process.env.CSRF_SECRET || "", Date.now()), readSession().patientId);
  } catch {
    return ANONYMOUS; // not inside a request
  }
}

/**
 * Writes one append-only row. True when it is in the table. It tries twice. When both
 * fail, the same row (ids only) goes to the server log so the access still leaves a
 * record, and the caller decides whether to go on. Never throws.
 */
export async function logAudit(entry: AuditEntry): Promise<boolean> {
  const row = {
    session_id: entry.sessionId ? sha256Hex(entry.sessionId) : "anonymous",
    action: entry.action,
    data_type: entry.dataType,
    success: entry.success,
    metadata: { ...sanitizeMetadata(entry.metadata), ...(entry.actor ?? identityOfRequest(entry.action)) },
  };
  let reason = "unknown";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { error } = await getServiceClient().from("audit_log").insert(row);
      if (!error) return true;
      reason = error.code || "unknown";
    } catch (err) {
      reason = (err as Error)?.name || "unknown";
    }
  }
  // eslint-disable-next-line no-console
  console.error("[audit] not stored", reason, JSON.stringify(row));
  return false;
}

/** A longer list than this is logged as the whole clinic (whole_clinic: true) instead. */
export const MAX_LISTED = 500;

const ALLOWED_META_KEYS = new Set<string>([
  "duration_ms",
  "byte_count",
  "metric_count",
  "device_type",
  "file_type",
  "step",
  "anonymized_hash",
  "rate_limit_remaining",
  "reason_code",
  "model_id",
  "shield_version",
  "invite_id",
  "expires_in_days",
  "requester_hash",
  "patient_hash",
  "fields_accessed",
  "requester_role",
  "alert_id",
  "severity",
  "migrated_count",
  "superseded_count",
  "failed_count",
  "outcome",
  // What was opened or changed, and which clinic patient (clinic_patients.id) it was.
  "view",
  "clinic_patient_id",
  "target_id",
  "clinic_patient_ids",
  "record_count",
  "whole_clinic",
]);

function sanitizeMetadata(
  meta?: AuditMetadata,
): AuditMetadata | null {
  if (!meta) return null;
  const out: AuditMetadata = {};
  for (const [k, v] of Object.entries(meta)) {
    if (!ALLOWED_META_KEYS.has(k)) continue;
    if (k === "clinic_patient_ids") {
      if (Array.isArray(v)) out[k] = v.filter((x) => typeof x === "string").slice(0, MAX_LISTED);
    } else if (Array.isArray(v)) {
      continue;
    } else if (typeof v === "string" && v.length > 256) {
      out[k] = v.slice(0, 256);
    } else {
      out[k] = v;
    }
  }
  return out;
}
