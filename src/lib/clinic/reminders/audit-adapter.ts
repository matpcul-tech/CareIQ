import "server-only";

import { AccessNotLogged, chartMeta } from "@/lib/access-log";
import { logAudit } from "@/lib/audit";
import type { ReminderAudit } from "./actions";

/** Audit entries carry the action, a count, the staff role, and patient row ids. No phone, name, or message text. */
export function auditReminders(sessionId: string): ReminderAudit {
  return async (e) => {
    const stored = await logAudit({ sessionId, action: e.action, dataType: "clinic_reminder", success: true, metadata: { metric_count: e.count, requester_role: e.actorRole, ...(await chartMeta(e.clinicId ?? null, e.charts)) } });
    if (!stored && e.action === "clinic.reminders.viewed") throw new AccessNotLogged();
  };
}
