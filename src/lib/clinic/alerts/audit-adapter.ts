import "server-only";

import { chartMeta } from "@/lib/access-log";
import { logAudit } from "@/lib/audit";
import type { AlertAudit } from "./queue";

/**
 * Writes clinic alert events to the append-only audit_log. No reading values or notes.
 * The alert queue is the one staff view that still opens when its log row cannot be
 * stored: a critical reading must reach the clinic. logAudit keeps the row in the server log.
 */
export function auditAlerts(sessionId: string): AlertAudit {
  return async (event) => {
    await logAudit({
      sessionId,
      action: event.action,
      dataType: "clinic_alert",
      success: event.success,
      metadata: { alert_id: event.alertId, severity: event.severity, requester_role: event.actorRole, clinic_patient_id: event.clinicPatientId ?? null, ...(await chartMeta(event.clinicId ?? null, event.charts)) },
    });
  };
}
