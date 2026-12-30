import "server-only";

import { headers } from "next/headers";
import { logAudit, MAX_LISTED, type AuditMetadata } from "@/lib/audit";
import { identityOfActor, SYSTEM } from "@/lib/audit-identity";
import type { ClinicAccessLog } from "@/lib/clinic/access";
import type { Actor } from "@/lib/clinic/logic";
import { SupabaseClinicStore } from "@/lib/clinic/supabase-store";

/**
 * One line for a route to record that patient data was opened or changed.
 * test/access-log.test.ts fails when a route that touches patient data has none.
 *
 * Staff views: the caller must check the result and show nothing when it is false.
 * A patient opening their own record is still shown it; logAudit has then written
 * the row to the server log instead.
 */

const session = () => {
  try {
    return headers().get("x-session-id") || "";
  } catch {
    return "";
  }
};

export const NOT_LOGGED = "This view could not be recorded in the access log, so it was not opened. Try again.";

export function patientViewed(view: string, recordCount?: number): Promise<boolean> {
  return logAudit({ sessionId: session(), action: "patient.record.viewed", dataType: "patient_record", success: true, metadata: { view, record_count: recordCount ?? null } });
}

export function patientChanged(view: string, success = true): Promise<boolean> {
  return logAudit({ sessionId: session(), action: "patient.record.changed", dataType: "patient_record", success, metadata: { view } });
}

/** A webhook or other automatic write, with no person signed in. */
export function systemChanged(view: string, success = true): Promise<boolean> {
  return logAudit({ sessionId: "", action: "system.record.changed", dataType: "patient_record", success, metadata: { view }, actor: SYSTEM });
}

/**
 * Which patients a list showed, as clinic_patients ids. Chart numbers never go in the
 * log. A chart with no row in the clinic list (a panel import) counts in record_count.
 */
export async function chartMeta(clinicId: string | null, charts: string[] | undefined): Promise<AuditMetadata> {
  if (!charts) return {};
  if (!clinicId || charts.length === 0) return { record_count: charts.length };
  if (charts.length > MAX_LISTED) return { record_count: charts.length, whole_clinic: true };
  try {
    const ids = new Map((await new SupabaseClinicStore().listPatients(clinicId)).map((p) => [p.external_id, p.id]));
    return { record_count: charts.length, clinic_patient_ids: charts.flatMap((c) => ids.get(c) ?? []) };
  } catch {
    return { record_count: charts.length, whole_clinic: true }; // cannot name them: count it as everyone
  }
}

/** Thrown when a staff view could not be logged. The routes answer 503 and show nothing. */
export class AccessNotLogged extends Error {
  constructor() {
    super("access log unavailable");
    this.name = "AccessNotLogged";
  }
}

/** For the clinic routes. The actor is the one the route checked against the staff table. */
export function clinicAccess(actor: Actor | null): ClinicAccessLog {
  const who = identityOfActor(actor);
  return async (e) =>
    logAudit({
      sessionId: session(),
      action: e.kind === "viewed" ? "clinic.record.viewed" : "clinic.record.changed",
      dataType: "clinic_record",
      success: e.success,
      metadata: {
        view: e.view,
        clinic_patient_id: e.clinicPatientId || null,
        target_id: e.targetId || null,
        ...(await chartMeta(who.clinic_id, e.charts)),
        requester_role: actor && actor.kind !== "patient" ? actor.role : actor ? "patient" : null,
      },
      actor: who,
    });
}
