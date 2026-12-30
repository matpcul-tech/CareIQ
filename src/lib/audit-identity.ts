/**
 * Who an audit row is about. Ids only: no name, email, phone, or chart number.
 *
 * logAudit() attaches this to every row from the request's own signed cookies, so a
 * route cannot forget to say who was asking, and cannot claim to be somebody else.
 */

import type { Actor } from "./clinic/logic";

export type AuditActorKind = "staff" | "circle" | "patient" | "family" | "system" | "anonymous";

export interface AuditIdentity {
  actor_kind: AuditActorKind;
  /** clinic_staff.id, circle member id, patients.id, or the family member's user id. */
  actor_id: string | null;
  clinic_id: string | null;
  /** patients.id, when the row is about one patient's own CareIQ record. */
  patient_id: string | null;
}

export const ANONYMOUS: AuditIdentity = { actor_kind: "anonymous", actor_id: null, clinic_id: null, patient_id: null };
export const SYSTEM: AuditIdentity = { actor_kind: "system", actor_id: null, clinic_id: null, patient_id: null };

export function identityOfActor(actor: Actor | null): AuditIdentity {
  if (!actor) return ANONYMOUS;
  if (actor.kind === "staff") return { actor_kind: "staff", actor_id: actor.staffId, clinic_id: actor.clinicId, patient_id: null };
  if (actor.kind === "circle") return { actor_kind: "circle", actor_id: actor.memberId, clinic_id: null, patient_id: null };
  return { actor_kind: "patient", actor_id: actor.patientId, clinic_id: null, patient_id: actor.patientId };
}

/** One browser can hold a staff and a patient session. Clinic actions belong to the staff one. */
export function identityFor(action: string, clinicActor: Actor | null, patientId: string | null): AuditIdentity {
  const patient: Actor | null = patientId ? { kind: "patient", patientId } : null;
  return identityOfActor(action.startsWith("clinic.") ? clinicActor ?? patient : patient ?? clinicActor);
}
