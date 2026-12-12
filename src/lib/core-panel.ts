/**
 * Core lab panel schedule.
 *
 * Says, for four core tests, whether a result is on file and whether the
 * next one is due. It reads only what is already on file: age, a recorded
 * diabetes or high blood pressure diagnosis, the latest A1C, and the date
 * each result was collected.
 *
 * DRAFT. The intervals below are taken from the published sources cited on
 * each item. They have not yet been reviewed by a clinician for this
 * product, and CORE_PANEL_CLINICIAN_REVIEWED stays false until one signs
 * off. The card says so on screen.
 *
 * This is a reminder list, not a diagnosis and not an order. A care team
 * decides what a person actually needs. A complete blood count and liver
 * tests are left out on purpose: no guideline sets a routine schedule for
 * them in adults without symptoms.
 */

export const CORE_PANEL_CLINICIAN_REVIEWED = false;

export type CorePanelTestId = "a1c" | "lipids" | "egfr" | "uacr";

export type CorePanelStatus =
  /** A dated result is on file and the next one is not due yet. */
  | "up_to_date"
  /** A dated result is on file and the interval has passed. */
  | "due"
  /** A result is on file with no collection date, so timing is unknown. */
  | "date_unknown"
  /** Recommended for this person and nothing is on file. */
  | "no_result"
  /** No fixed schedule applies. Worth raising with the care team. */
  | "ask"
  /** Not on the routine schedule for this person. */
  | "not_scheduled";

export interface CorePanelResult {
  value?: number;
  /** YYYY-MM-DD */
  dateCollected?: string;
}

export interface CorePanelInputs {
  age?: number | null;
  /** A recorded diagnosis. null means the conditions list was not answered. */
  diabetes?: boolean | null;
  hypertension?: boolean | null;
  a1c?: CorePanelResult;
  /** Any cholesterol result: total, LDL, HDL or triglycerides. */
  lipids?: CorePanelResult;
  egfr?: CorePanelResult;
  uacr?: CorePanelResult;
}

export interface CorePanelItem {
  id: CorePanelTestId;
  title: string;
  status: CorePanelStatus;
  /** Months between tests for this person, when a schedule applies. */
  everyMonths?: number;
  lastDate?: string;
  /** YYYY-MM-DD the next test falls due, when it can be worked out. */
  dueDate?: string;
  /** Plain-language reason this schedule applies. */
  why: string;
  source: { label: string; url: string };
}

const ADA = {
  label: "American Diabetes Association, Standards of Care in Diabetes",
  url: "https://diabetesjournals.org/care/issue/49/Supplement_1",
};
const IHS = {
  label: "Indian Health Service, Diabetes Standards of Care, Recommendations At-a-Glance",
  url: "https://www.ihs.gov/diabetes/clinician-resources/soc/soc-recataglance/",
};
const ACC_AHA = {
  label: "ACC/AHA Guideline on the Primary Prevention of Cardiovascular Disease (2019)",
  url: "https://doi.org/10.1161/CIR.0000000000000678",
};
const KDIGO = {
  label: "KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD",
  url: "https://kdigo.org/guidelines/ckd-evaluation-and-management/",
};

const TITLES: Record<CorePanelTestId, string> = {
  a1c: "A1C (blood sugar)",
  lipids: "Cholesterol panel",
  egfr: "Kidney blood test (creatinine and eGFR)",
  uacr: "Kidney urine test (albumin-creatinine ratio)",
};

function parseDate(s: string | undefined): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function addMonths(d: Date, months: number): Date {
  const out = new Date(d.getTime());
  const day = out.getUTCDate();
  out.setUTCMonth(out.getUTCMonth() + months);
  // Clamp month overflow (Jan 31 + 1 month should be the end of Feb).
  if (out.getUTCDate() !== day) out.setUTCDate(0);
  return out;
}

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function hasValue(r: CorePanelResult | undefined): boolean {
  return !!r && typeof r.value === "number" && Number.isFinite(r.value);
}

function scheduled(
  id: CorePanelTestId,
  result: CorePanelResult | undefined,
  everyMonths: number,
  why: string,
  source: { label: string; url: string },
  now: Date,
): CorePanelItem {
  const base = { id, title: TITLES[id], everyMonths, why, source };
  if (!hasValue(result)) return { ...base, status: "no_result" };
  const last = parseDate(result?.dateCollected);
  // A date in the future is a typing mistake, not a result from tomorrow.
  if (!last || last.getTime() > now.getTime()) return { ...base, status: "date_unknown" };
  const due = addMonths(last, everyMonths);
  return {
    ...base,
    lastDate: iso(last),
    dueDate: iso(due),
    status: due.getTime() <= now.getTime() ? "due" : "up_to_date",
  };
}

function unscheduled(
  id: CorePanelTestId,
  result: CorePanelResult | undefined,
  status: "ask" | "not_scheduled",
  why: string,
  source: { label: string; url: string },
): CorePanelItem {
  const last = parseDate(result?.dateCollected);
  return { id, title: TITLES[id], status, why, source, ...(last ? { lastDate: iso(last) } : {}) };
}

export function corePanelSchedule(input: CorePanelInputs, now: Date = new Date()): { items: CorePanelItem[]; needsAge: boolean } {
  const age = typeof input.age === "number" && Number.isFinite(input.age) && input.age > 0 ? input.age : null;
  const diabetes = input.diabetes === true;
  const hypertension = input.hypertension === true;
  if (age == null && !diabetes) return { items: [], needsAge: true };
  const adult = age == null ? true : age >= 18;
  const a1cValue = hasValue(input.a1c) ? (input.a1c!.value as number) : null;
  const prediabetes = !diabetes && a1cValue != null && a1cValue >= 5.7 && a1cValue < 6.5;
  const items: CorePanelItem[] = [];

  // A1C
  if (diabetes) {
    items.push(scheduled("a1c", input.a1c, 6, "Diabetes is on file. A1C is checked every 3 to 6 months.", IHS, now));
  } else if (prediabetes) {
    items.push(scheduled("a1c", input.a1c, 12, "The A1C on file is in the prediabetes range. Testing is repeated every year.", ADA, now));
  } else if (age != null && age >= 35) {
    items.push(scheduled("a1c", input.a1c, 36, "Adults 35 and older are screened, and a normal result is repeated at least every 3 years.", ADA, now));
  } else {
    items.push(unscheduled("a1c", input.a1c, "ask", "Under 35 with no diabetes on file. Testing earlier depends on risk factors, so ask your care team.", ADA));
  }

  // Cholesterol
  if (diabetes) {
    items.push(scheduled("lipids", input.lipids, 12, "Diabetes is on file. A cholesterol panel is checked every year.", IHS, now));
  } else if (age != null && age >= 20) {
    items.push(scheduled("lipids", input.lipids, 60, "Adults 20 and older have risk factors, including cholesterol, checked about every 5 years (4 to 6).", ACC_AHA, now));
  } else {
    items.push(unscheduled("lipids", input.lipids, "not_scheduled", "Routine cholesterol checks start at age 20.", ACC_AHA));
  }

  // Kidney: blood and urine. The urine test is the early signal in diabetes.
  for (const id of ["egfr", "uacr"] as const) {
    const result = id === "egfr" ? input.egfr : input.uacr;
    if (diabetes) {
      items.push(scheduled(id, result, 12, "Diabetes is on file. Both kidney tests are checked at least every year.", IHS, now));
    } else if (hypertension && adult) {
      items.push(unscheduled(id, result, "ask", "High blood pressure is on file. People at risk for kidney disease are tested with both a blood and a urine test. Ask your care team how often.", KDIGO));
    } else {
      items.push(unscheduled(id, result, "not_scheduled", "No diabetes or high blood pressure is on file, so there is no routine schedule for this test.", KDIGO));
    }
  }

  return { items, needsAge: false };
}

export const CORE_PANEL_STATUS_LABEL: Record<CorePanelStatus, string> = {
  up_to_date: "On file",
  due: "Due",
  date_unknown: "On file, date not recorded",
  no_result: "No result on file",
  ask: "Ask your care team",
  not_scheduled: "No routine schedule",
};
