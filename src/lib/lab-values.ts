/**
 * Resolve lab values from a decrypted health_history record.
 *
 * /api/onboard/manual-labs stores parsed and typed labs under
 * `biomarkers.<key>` (for example `biomarkers.a1c.value`). Older records
 * kept them under `manualLabs.<camelKey>` as plain numbers. Read
 * `biomarkers` first and fall back to `manualLabs`. Both plain numbers and
 * `{ value }` objects are accepted in either place.
 */

export interface ResolvedLabs {
  a1c?: number;
  ldl?: number;
  hdl?: number;
  fastingGlucose?: number;
  bpSystolic?: number;
  bpDiastolic?: number;
  triglycerides?: number;
  egfr?: number;
  /** Urine albumin-creatinine ratio, mg/g. */
  uacr?: number;
  tsh?: number;
  vitaminD?: number;
  totalCholesterol?: number;
  weight?: number;
  height?: number;
}

export interface LabHistoryLike {
  manualLabs?: object | null;
  biomarkers?: object | null;
}

function toNumber(raw: unknown): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string" && raw.trim() !== "") {
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  }
  if (raw && typeof raw === "object" && "value" in raw) {
    return toNumber((raw as { value: unknown }).value);
  }
  return undefined;
}

// resolved key -> [biomarker keys, legacy manualLabs keys]
const KEY_MAP: Record<keyof ResolvedLabs, [string[], string[]]> = {
  a1c: [["a1c"], ["a1c"]],
  ldl: [["ldl"], ["ldl"]],
  hdl: [["hdl"], ["hdl"]],
  fastingGlucose: [["fasting_glucose"], ["fastingGlucose", "fasting_glucose"]],
  triglycerides: [["triglycerides"], ["triglycerides"]],
  bpSystolic: [["bp_systolic"], ["bpSystolic"]],
  bpDiastolic: [["bp_diastolic"], ["bpDiastolic"]],
  egfr: [["egfr"], ["egfr"]],
  uacr: [["uacr"], ["uacr"]],
  tsh: [["tsh"], ["tsh"]],
  vitaminD: [["vitamin_d"], ["vitaminD", "vitamin_d"]],
  totalCholesterol: [["total_cholesterol"], ["totalCholesterol", "total_cholesterol"]],
  weight: [["weight"], ["weight"]],
  height: [["height"], ["height"]],
};

export interface ResolvedLabEntry {
  value?: number;
  /** YYYY-MM-DD, when the result carries a collection date. */
  dateCollected?: string;
}

/**
 * One lab with its collection date. Dates exist only on structured
 * `biomarkers` entries; a legacy `manualLabs` number comes back undated.
 */
export function resolveLabEntry(history: LabHistoryLike | null | undefined, key: keyof ResolvedLabs): ResolvedLabEntry {
  if (!history) return {};
  const bio = (history.biomarkers ?? {}) as Record<string, unknown>;
  const manual = (history.manualLabs ?? {}) as Record<string, unknown>;
  const [bioKeys, legacyKeys] = KEY_MAP[key];
  for (const k of bioKeys) {
    const value = toNumber(bio[k]);
    if (value === undefined) continue;
    const raw = bio[k];
    const date = raw && typeof raw === "object" ? (raw as { date_collected?: unknown }).date_collected : undefined;
    return typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? { value, dateCollected: date } : { value };
  }
  for (const k of legacyKeys) {
    const value = toNumber(manual[k]);
    if (value !== undefined) return { value };
  }
  return {};
}

export function resolveLabs(history: LabHistoryLike | null | undefined): ResolvedLabs {
  const out: ResolvedLabs = {};
  if (!history) return out;
  const bio = (history.biomarkers ?? {}) as Record<string, unknown>;
  const manual = (history.manualLabs ?? {}) as Record<string, unknown>;
  for (const key of Object.keys(KEY_MAP) as (keyof ResolvedLabs)[]) {
    const [bioKeys, legacyKeys] = KEY_MAP[key];
    let v: number | undefined;
    for (const k of bioKeys) {
      v = toNumber(bio[k]);
      if (v !== undefined) break;
    }
    if (v === undefined) {
      for (const k of legacyKeys) {
        v = toNumber(manual[k]);
        if (v !== undefined) break;
      }
    }
    if (v !== undefined) out[key] = v;
  }
  return out;
}
