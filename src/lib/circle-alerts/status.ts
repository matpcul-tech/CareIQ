/**
 * Public delivery status for family alerts. Drops member ids from the
 * stored summary before it reaches a browser. Never returns a phone number.
 */

import { deliveryStatusText, type CircleDeliverySummary } from "./deliver";

export interface PublicCircleAlert {
  id: string;
  metric: string;
  severity: "critical" | "informational";
  recommendation: string;
  fired_at: string;
  delivery_count: number;
  delivery_status: string;
}

export function publicDeliverySummary(raw: unknown): CircleDeliverySummary | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Partial<CircleDeliverySummary>;
  if (row.mode !== "dry_run" && row.mode !== "live" && row.mode !== "skipped_informational") return null;
  return {
    mode: row.mode,
    sending_enabled: row.sending_enabled === true,
    email_enabled: row.email_enabled === true,
    sms_would_send: Number(row.sms_would_send) || 0,
    sms_sent: Number(row.sms_sent) || 0,
    sms_failed: Number(row.sms_failed) || 0,
    email_would_send: Number(row.email_would_send) || 0,
    email_sent: Number(row.email_sent) || 0,
    email_failed: Number(row.email_failed) || 0,
    skipped_viewer: Number(row.skipped_viewer) || 0,
    skipped_not_opted_in: Number(row.skipped_not_opted_in) || 0,
    skipped_opt_out: Number(row.skipped_opt_out) || 0,
    skipped_rate_limit: Number(row.skipped_rate_limit) || 0,
    skipped_no_destination: Number(row.skipped_no_destination) || 0,
    members: [],
    ...(row.note === "delivery_failed" || row.note === "schema_not_ready" ? { note: row.note } : {}),
  };
}

export function toPublicCircleAlert(row: Record<string, unknown>): PublicCircleAlert | null {
  if (typeof row.id !== "string" || typeof row.metric !== "string" || typeof row.fired_at !== "string") {
    return null;
  }
  const summary = publicDeliverySummary(row.delivery_summary);
  return {
    id: row.id,
    metric: row.metric.slice(0, 80),
    severity: row.severity === "critical" ? "critical" : "informational",
    recommendation: typeof row.recommendation === "string" ? row.recommendation.slice(0, 300) : "",
    fired_at: row.fired_at,
    delivery_count: typeof row.delivery_count === "number" ? row.delivery_count : 0,
    delivery_status: deliveryStatusText(summary),
  };
}
