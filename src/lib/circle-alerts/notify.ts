/**
 * In-app CareCircle alerts, with optional family phone delivery.
 *
 * When CareIQ fires an alert for a patient, it writes one row to
 * public.care_circle_alerts (shared database). CareCircle reads that
 * table through its server route and RLS, so only care circle members of the
 * patient see it.
 *
 * Only app data is shared: alert type, severity, timestamp, and a fixed
 * templated sentence. Reading values, lab values, thresholds, and free text
 * never go into the row.
 *
 * Critical alerts can also plan SMS (and optional email) through a delivery
 * helper. Sending stays off unless CAREIQ_CIRCLE_ALERT_SENDING is on.
 * A delivery failure must never fail the reading save or the in-app alert.
 */

import type { AlertRule, AlertSeverity } from "../clinic/alerts/rules";
import type { CircleDelivery, CircleDeliverySummary } from "./deliver";

export type CircleAlertKind =
  | "reading_out_of_range"
  | "clinic_alert_rule"
  | "wellness_check_missed";

/** care_circle_alerts.severity only allows these two values. */
export type CircleAlertSeverity = "critical" | "informational";

export interface CircleAlertRow {
  patient_id: string;
  metric: string;
  severity: CircleAlertSeverity;
  recommendation: string;
  fired_at: string;
  delivery_count: number;
  delivery_summary: CircleDeliverySummary | null;
}

export const CIRCLE_ALERT_TEXT: Record<CircleAlertKind, { metric: string; text: string }> = {
  reading_out_of_range: {
    metric: "Home reading out of range",
    text: "A home reading was outside the safe range. The care team has been alerted. Please check in with your loved one.",
  },
  clinic_alert_rule: {
    metric: "Clinic alert",
    text: "A home reading matched one of the clinic alert rules. The clinic care team will review it.",
  },
  wellness_check_missed: {
    metric: "Missed wellness check-in",
    text: "A daily wellness check-in was missed. Please check on your loved one.",
  },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Maps a clinic alert queue rule to the in-app alert kind. */
export function kindForRule(rule: AlertRule): CircleAlertKind {
  return rule === "clinic_threshold" ? "clinic_alert_rule" : "reading_out_of_range";
}

/** The table allows critical and informational. High maps to critical. */
export function circleSeverity(severity: AlertSeverity): CircleAlertSeverity {
  return severity === "informational" ? "informational" : "critical";
}

/**
 * Builds the row. Takes only the kind, severity, and time, so no reading or
 * lab value can reach it. Returns null when there is no CareIQ patient id
 * (a clinic patient that is not linked has no care circle).
 */
export function buildCircleAlert(input: {
  patientId: string | null | undefined;
  kind: CircleAlertKind;
  severity: CircleAlertSeverity;
  firedAt: string;
}): CircleAlertRow | null {
  if (!input.patientId || !UUID.test(input.patientId)) return null;
  const template = CIRCLE_ALERT_TEXT[input.kind];
  if (!template) return null;
  const at = new Date(input.firedAt);
  return {
    patient_id: input.patientId,
    metric: template.metric,
    severity: input.severity === "critical" ? "critical" : "informational",
    recommendation: template.text,
    fired_at: Number.isNaN(at.getTime()) ? new Date().toISOString() : at.toISOString(),
    delivery_count: 0,
    delivery_summary: null,
  };
}

export interface CircleAlertSink {
  insert(row: CircleAlertRow): Promise<void>;
}

export class MemoryCircleAlertSink implements CircleAlertSink {
  rows: CircleAlertRow[] = [];
  async insert(row: CircleAlertRow) {
    this.rows.push(structuredClone(row));
  }
}

/**
 * Builds and writes the alert. Never throws: an in-app alert failure must not
 * fail the reading save or the wellness tick that fired it.
 */
export async function notifyCircle(
  sink: CircleAlertSink | undefined,
  input: Parameters<typeof buildCircleAlert>[0],
  delivery?: CircleDelivery,
): Promise<boolean> {
  if (!sink) return false;
  const row = buildCircleAlert(input);
  if (!row) return false;
  if (delivery) {
    try {
      const outcome = await delivery.run({
        patientId: row.patient_id,
        severity: row.severity,
        firedAt: row.fired_at,
      });
      row.delivery_count = outcome.delivery_count;
      row.delivery_summary = outcome.delivery_summary;
    } catch {
      row.delivery_count = 0;
      row.delivery_summary = {
        mode: row.severity === "critical" ? "dry_run" : "skipped_informational",
        sending_enabled: false,
        email_enabled: false,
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
        note: "delivery_failed",
      };
    }
  }
  try {
    await sink.insert(row);
    return true;
  } catch {
    return false;
  }
}
