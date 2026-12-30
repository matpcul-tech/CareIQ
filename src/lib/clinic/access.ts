/** What the clinic handlers tell the access log. Ids and counts only, never a reading, name, or note. */
export interface ClinicAccessEvent {
  kind: "viewed" | "changed";
  /** The screen or action, for example "worklist" or "reading". */
  view: string;
  /** clinic_patients.id when it was about one patient. Null for a list of the whole clinic. */
  clinicPatientId?: string | null;
  /** A member or event id, for actions that name one of those instead. */
  targetId?: string | null;
  /** Chart numbers of the patients a list showed. The log stores their row ids, not these. */
  charts?: string[];
  /** False when the person was refused. */
  success: boolean;
}

/** True when the row was stored. */
export type ClinicAccessLog = (e: ClinicAccessEvent) => Promise<boolean>;

/** For the in-memory simulation and tests that are not about the log. Never for a route. */
export const noAccessLog: ClinicAccessLog = async () => true;

/** Every patient a response names, wherever the list keeps the chart number. */
export function chartsIn(data: unknown): string[] {
  const out = new Set<string>();
  const walk = (v: unknown, key: string, depth: number) => {
    if (depth > 6 || v == null) return;
    if (typeof v === "string") {
      if (key === "external_id" || key === "patientId" || key === "patients") out.add(v);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key, depth + 1));
    else if (typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k, depth + 1);
  };
  walk(data, "", 0);
  return [...out];
}

export const uuidOrNull = (v: unknown): string | null => (typeof v === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(v) ? v : null);
