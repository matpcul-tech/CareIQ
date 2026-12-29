import "server-only";

import { getServiceClient } from "@/lib/supabase-server";
import { hashEmail } from "@/lib/crypto";
import {
  circleDeliveryEnvFromProcess,
  circleDeliveryFromDeps,
  isMissingSchemaError,
  type CircleDelivery,
  type CircleMemberContact,
  type CircleMemberDirectory,
  type CircleSendLedger,
} from "./deliver";
import { circleEmailSender, circleSmsSender, circleTwilioEnvFromProcess } from "./providers";
import { normalizePhone } from "../clinic/reminders/csv";

function asMember(row: Record<string, unknown>): CircleMemberContact | null {
  if (typeof row.id !== "string") return null;
  return {
    id: row.id,
    member_email: typeof row.member_email === "string" ? row.member_email : null,
    member_phone: typeof row.member_phone === "string" ? row.member_phone : null,
    care_role: typeof row.care_role === "string" ? row.care_role : "caregiver",
    alert_level: row.alert_level === "critical" ? "critical" : "informational",
    sms_opt_in: row.sms_opt_in === true,
    email_opt_in: row.email_opt_in === true,
    sms_stopped_at: typeof row.sms_stopped_at === "string" ? row.sms_stopped_at : null,
  };
}

export class SupabaseCircleMemberDirectory implements CircleMemberDirectory {
  schemaReady = true;

  async listMembers(patientId: string): Promise<CircleMemberContact[]> {
    const full = await getServiceClient()
      .from("care_circle")
      .select("id,member_email,member_phone,care_role,alert_level,sms_opt_in,email_opt_in,sms_stopped_at")
      .eq("patient_id", patientId);
    if (!full.error) {
      this.schemaReady = true;
      return ((full.data || []) as Array<Record<string, unknown>>)
        .map(asMember)
        .filter((row): row is CircleMemberContact => row !== null);
    }
    if (!isMissingSchemaError(full.error)) throw new Error("care_circle list failed");
    this.schemaReady = false;
    const legacy = await getServiceClient()
      .from("care_circle")
      .select("id,member_email,member_phone,care_role,alert_level")
      .eq("patient_id", patientId);
    if (legacy.error) throw new Error("care_circle list failed");
    return ((legacy.data || []) as Array<Record<string, unknown>>)
      .map(asMember)
      .filter((row): row is CircleMemberContact => row !== null);
  }

  async markStopped(phone: string, at: string): Promise<void> {
    const normalized = normalizePhone(phone);
    if (!normalized) return;
    const { data, error } = await getServiceClient()
      .from("care_circle")
      .select("id,member_phone");
    if (error) throw new Error("care_circle stop lookup failed");
    const ids = ((data || []) as Array<{ id: string; member_phone: string | null }>)
      .filter((row) => normalizePhone(row.member_phone || "") === normalized)
      .map((row) => row.id);
    for (const id of ids) {
      const updated = await getServiceClient()
        .from("care_circle")
        .update({ sms_stopped_at: at, sms_opt_in: false })
        .eq("id", id);
      if (updated.error && !isMissingSchemaError(updated.error)) throw new Error("care_circle stop update failed");
    }
  }

  async clearStopped(phone: string): Promise<void> {
    const normalized = normalizePhone(phone);
    if (!normalized) return;
    const { data, error } = await getServiceClient()
      .from("care_circle")
      .select("id,member_phone");
    if (error) throw new Error("care_circle start lookup failed");
    const ids = ((data || []) as Array<{ id: string; member_phone: string | null }>)
      .filter((row) => normalizePhone(row.member_phone || "") === normalized)
      .map((row) => row.id);
    for (const id of ids) {
      const updated = await getServiceClient()
        .from("care_circle")
        .update({ sms_stopped_at: null })
        .eq("id", id);
      if (updated.error && !isMissingSchemaError(updated.error)) throw new Error("care_circle start update failed");
    }
  }
}

export class SupabaseCircleSendLedger implements CircleSendLedger {
  async countSince(memberId: string, channel: "sms" | "email", sinceIso: string): Promise<number> {
    const { data, error } = await getServiceClient()
      .from("care_circle_alert_sends")
      .select("id,status,created_at")
      .eq("member_id", memberId)
      .eq("channel", channel)
      .gte("created_at", sinceIso);
    if (error) {
      if (isMissingSchemaError(error)) return 0;
      throw new Error("care_circle_alert_sends read failed");
    }
    return ((data || []) as Array<{ status: string }>).filter((row) =>
      row.status === "sent" || row.status === "dry_run" || row.status === "failed",
    ).length;
  }

  async record(entry: {
    member_id: string;
    patient_id: string;
    channel: "sms" | "email";
    status: string;
    at: string;
  }): Promise<void> {
    const { error } = await getServiceClient().from("care_circle_alert_sends").insert({
      member_id: entry.member_id,
      patient_id: entry.patient_id,
      channel: entry.channel,
      status: entry.status,
      created_at: entry.at,
    });
    if (error && !isMissingSchemaError(error)) throw new Error("care_circle_alert_sends insert failed");
  }
}

async function reminderPhoneStopped(phone: string): Promise<boolean> {
  try {
    const phoneHash = hashEmail(`phone:${phone}`);
    const { data, error } = await getServiceClient()
      .from("reminder_opt_outs")
      .select("phone_hash")
      .eq("phone_hash", phoneHash)
      .maybeSingle();
    if (error) return false;
    return Boolean(data);
  } catch {
    return false;
  }
}

export function createSupabaseCircleDelivery(fetchImpl: typeof fetch = fetch): CircleDelivery {
  return circleDeliveryFromDeps({
    directory: new SupabaseCircleMemberDirectory(),
    ledger: new SupabaseCircleSendLedger(),
    sms: circleSmsSender(circleTwilioEnvFromProcess(), fetchImpl),
    email: circleEmailSender(fetchImpl),
    env: circleDeliveryEnvFromProcess(),
    phoneStopped: reminderPhoneStopped,
  });
}
