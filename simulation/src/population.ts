/**
 * Fictional demo population: 2 clinics and 20 families.
 * Names are invented. This is not a real patient panel.
 *
 * Condition assignment uses published adult rates as a target mix:
 * hypertension about 47.7 percent (CDC NCHS Data Brief 511)
 * https://www.cdc.gov/nchs/products/databriefs/db511.htm
 * diabetes about 12 percent of the U.S. population
 * https://www.cdc.gov/diabetes/php/data-research/index.html
 * The panel is small, so counts are rounded and a few extra known
 * problems are added so the daily report has ground truth.
 */

export type Trajectory =
  | "healthy"
  | "developing_hypertension"
  | "developing_diabetes"
  | "hypoglycemia"
  | "bp_crisis"
  | "screening_gap";

export interface FamilyMember {
  name: string;
  role: "caregiver" | "viewer" | "admin";
  email: string;
}

export interface Family {
  familyId: string;
  clinicKey: "willowbend" | "larkspur";
  patientName: string;
  patientEmail: string;
  patientUserId: string;
  memberUserId: string;
  age: number;
  sex: "female" | "male";
  birthDate: string;
  trajectory: Trajectory;
  hasHypertension: boolean;
  hasDiabetes: boolean;
  baselineSys: number;
  baselineDia: number;
  baselineGlucose: number;
  baselineA1c: number;
  baselineHr: number;
  baselineSteps: number;
  baselineSleep: number;
  baselineWeightLb: number;
  ldl: number;
  members: FamilyMember[];
  lastMammogram: string | null;
  lastColonoscopy: string | null;
  lastPap: string | null;
  lastA1cDate: string | null;
  nextVisitOffsetDays: number;
}

export interface ClinicDef {
  key: "willowbend" | "larkspur";
  name: string;
}

export const CLINICS: ClinicDef[] = [
  { key: "willowbend", name: "Fictional Willowbend Community Clinic" },
  { key: "larkspur", name: "Fictional Larkspur Rural Health" },
];

function uuidFrom(seed: string): string {
  const hex = Buffer.from(seed.padEnd(16, "0")).toString("hex").slice(0, 32).padEnd(32, "a");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function birthDateForAge(age: number, asOfYear: number): string {
  return `${asOfYear - age}-06-15`;
}

const ROWS: Array<Omit<Family, "patientUserId" | "memberUserId" | "birthDate" | "patientEmail" | "members"> & { caregiver: string }> = [
  { familyId: "FAM-01", clinicKey: "willowbend", patientName: "Fictional Mira Solen", age: 34, sex: "female", trajectory: "healthy", hasHypertension: false, hasDiabetes: false, baselineSys: 112, baselineDia: 70, baselineGlucose: 88, baselineA1c: 5.2, baselineHr: 68, baselineSteps: 8200, baselineSleep: 7.4, baselineWeightLb: 142, ldl: 98, lastMammogram: null, lastColonoscopy: null, lastPap: "2025-04-10", lastA1cDate: "2026-03-01", nextVisitOffsetDays: 40, caregiver: "Fictional Jon Solen" },
  { familyId: "FAM-02", clinicKey: "willowbend", patientName: "Fictional Pavel Renner", age: 47, sex: "male", trajectory: "healthy", hasHypertension: false, hasDiabetes: false, baselineSys: 118, baselineDia: 74, baselineGlucose: 92, baselineA1c: 5.4, baselineHr: 72, baselineSteps: 7600, baselineSleep: 7.1, baselineWeightLb: 178, ldl: 110, lastMammogram: null, lastColonoscopy: "2024-02-12", lastPap: null, lastA1cDate: "2026-02-18", nextVisitOffsetDays: 55, caregiver: "Fictional Lila Renner" },
  { familyId: "FAM-03", clinicKey: "willowbend", patientName: "Fictional Hana Quill", age: 52, sex: "female", trajectory: "developing_hypertension", hasHypertension: true, hasDiabetes: false, baselineSys: 128, baselineDia: 78, baselineGlucose: 95, baselineA1c: 5.5, baselineHr: 74, baselineSteps: 6100, baselineSleep: 6.8, baselineWeightLb: 161, ldl: 128, lastMammogram: "2025-11-02", lastColonoscopy: "2023-08-20", lastPap: "2024-09-01", lastA1cDate: "2026-01-22", nextVisitOffsetDays: 12, caregiver: "Fictional Omar Quill" },
  { familyId: "FAM-04", clinicKey: "willowbend", patientName: "Fictional Theo Brant", age: 61, sex: "male", trajectory: "developing_hypertension", hasHypertension: true, hasDiabetes: false, baselineSys: 132, baselineDia: 82, baselineGlucose: 99, baselineA1c: 5.6, baselineHr: 76, baselineSteps: 5400, baselineSleep: 6.5, baselineWeightLb: 190, ldl: 142, lastMammogram: null, lastColonoscopy: "2022-05-09", lastPap: null, lastA1cDate: "2026-04-04", nextVisitOffsetDays: 8, caregiver: "Fictional Ruth Brant" },
  { familyId: "FAM-05", clinicKey: "willowbend", patientName: "Fictional Sable Ivers", age: 58, sex: "female", trajectory: "developing_diabetes", hasHypertension: true, hasDiabetes: true, baselineSys: 136, baselineDia: 84, baselineGlucose: 118, baselineA1c: 6.8, baselineHr: 78, baselineSteps: 4800, baselineSleep: 6.2, baselineWeightLb: 174, ldl: 136, lastMammogram: "2024-06-18", lastColonoscopy: null, lastPap: "2023-03-14", lastA1cDate: "2026-05-11", nextVisitOffsetDays: 6, caregiver: "Fictional Ned Ivers" },
  { familyId: "FAM-06", clinicKey: "willowbend", patientName: "Fictional Corin Vale", age: 66, sex: "male", trajectory: "developing_diabetes", hasHypertension: true, hasDiabetes: true, baselineSys: 138, baselineDia: 86, baselineGlucose: 132, baselineA1c: 7.4, baselineHr: 80, baselineSteps: 4100, baselineSleep: 6.0, baselineWeightLb: 201, ldl: 155, lastMammogram: null, lastColonoscopy: "2021-10-01", lastPap: null, lastA1cDate: "2026-06-02", nextVisitOffsetDays: 9, caregiver: "Fictional Ada Vale" },
  { familyId: "FAM-07", clinicKey: "willowbend", patientName: "Fictional Nia Calder", age: 43, sex: "female", trajectory: "hypoglycemia", hasHypertension: false, hasDiabetes: true, baselineSys: 116, baselineDia: 72, baselineGlucose: 108, baselineA1c: 7.1, baselineHr: 70, baselineSteps: 7000, baselineSleep: 7.0, baselineWeightLb: 149, ldl: 104, lastMammogram: "2026-01-20", lastColonoscopy: null, lastPap: "2025-02-02", lastA1cDate: "2026-07-15", nextVisitOffsetDays: 20, caregiver: "Fictional Ben Calder" },
  { familyId: "FAM-08", clinicKey: "willowbend", patientName: "Fictional Ellis Marlow", age: 71, sex: "male", trajectory: "bp_crisis", hasHypertension: true, hasDiabetes: false, baselineSys: 148, baselineDia: 92, baselineGlucose: 101, baselineA1c: 5.7, baselineHr: 82, baselineSteps: 3600, baselineSleep: 6.4, baselineWeightLb: 184, ldl: 148, lastMammogram: null, lastColonoscopy: "2020-01-15", lastPap: null, lastA1cDate: "2026-03-19", nextVisitOffsetDays: 4, caregiver: "Fictional June Marlow" },
  { familyId: "FAM-09", clinicKey: "willowbend", patientName: "Fictional Priya Noll", age: 49, sex: "female", trajectory: "screening_gap", hasHypertension: false, hasDiabetes: false, baselineSys: 114, baselineDia: 71, baselineGlucose: 90, baselineA1c: 5.3, baselineHr: 69, baselineSteps: 8800, baselineSleep: 7.6, baselineWeightLb: 138, ldl: 96, lastMammogram: null, lastColonoscopy: null, lastPap: null, lastA1cDate: null, nextVisitOffsetDays: 5, caregiver: "Fictional Dev Noll" },
  { familyId: "FAM-10", clinicKey: "willowbend", patientName: "Fictional Owen Hart", age: 29, sex: "male", trajectory: "healthy", hasHypertension: false, hasDiabetes: false, baselineSys: 110, baselineDia: 68, baselineGlucose: 86, baselineA1c: 5.1, baselineHr: 64, baselineSteps: 9400, baselineSleep: 7.8, baselineWeightLb: 168, ldl: 92, lastMammogram: null, lastColonoscopy: null, lastPap: null, lastA1cDate: "2026-08-01", nextVisitOffsetDays: 70, caregiver: "Fictional Kim Hart" },
  { familyId: "FAM-11", clinicKey: "larkspur", patientName: "Fictional Rhea Colm", age: 38, sex: "female", trajectory: "healthy", hasHypertension: false, hasDiabetes: false, baselineSys: 115, baselineDia: 72, baselineGlucose: 89, baselineA1c: 5.2, baselineHr: 67, baselineSteps: 8000, baselineSleep: 7.3, baselineWeightLb: 145, ldl: 101, lastMammogram: null, lastColonoscopy: null, lastPap: "2025-07-07", lastA1cDate: "2026-02-02", nextVisitOffsetDays: 33, caregiver: "Fictional Ian Colm" },
  { familyId: "FAM-12", clinicKey: "larkspur", patientName: "Fictional Marek Dunn", age: 55, sex: "male", trajectory: "developing_hypertension", hasHypertension: true, hasDiabetes: false, baselineSys: 130, baselineDia: 80, baselineGlucose: 97, baselineA1c: 5.5, baselineHr: 75, baselineSteps: 5200, baselineSleep: 6.6, baselineWeightLb: 188, ldl: 139, lastMammogram: null, lastColonoscopy: "2024-11-11", lastPap: null, lastA1cDate: "2026-04-21", nextVisitOffsetDays: 11, caregiver: "Fictional Tess Dunn" },
  { familyId: "FAM-13", clinicKey: "larkspur", patientName: "Fictional Lumen Pree", age: 63, sex: "female", trajectory: "developing_hypertension", hasHypertension: true, hasDiabetes: false, baselineSys: 134, baselineDia: 83, baselineGlucose: 100, baselineA1c: 5.6, baselineHr: 77, baselineSteps: 4500, baselineSleep: 6.3, baselineWeightLb: 158, ldl: 144, lastMammogram: "2025-03-03", lastColonoscopy: "2022-12-12", lastPap: "2022-01-01", lastA1cDate: "2026-01-09", nextVisitOffsetDays: 7, caregiver: "Fictional Cole Pree" },
  { familyId: "FAM-14", clinicKey: "larkspur", patientName: "Fictional Yorick Ames", age: 69, sex: "male", trajectory: "developing_diabetes", hasHypertension: true, hasDiabetes: true, baselineSys: 140, baselineDia: 88, baselineGlucose: 140, baselineA1c: 8.1, baselineHr: 81, baselineSteps: 3900, baselineSleep: 5.9, baselineWeightLb: 210, ldl: 168, lastMammogram: null, lastColonoscopy: null, lastPap: null, lastA1cDate: "2026-05-28", nextVisitOffsetDays: 3, caregiver: "Fictional Bea Ames" },
  { familyId: "FAM-15", clinicKey: "larkspur", patientName: "Fictional Soren Pike", age: 57, sex: "male", trajectory: "hypoglycemia", hasHypertension: false, hasDiabetes: true, baselineSys: 122, baselineDia: 76, baselineGlucose: 112, baselineA1c: 7.0, baselineHr: 73, baselineSteps: 6400, baselineSleep: 6.9, baselineWeightLb: 176, ldl: 118, lastMammogram: null, lastColonoscopy: "2023-04-04", lastPap: null, lastA1cDate: "2026-06-30", nextVisitOffsetDays: 18, caregiver: "Fictional Gia Pike" },
  { familyId: "FAM-16", clinicKey: "larkspur", patientName: "Fictional Vesper Holt", age: 74, sex: "female", trajectory: "bp_crisis", hasHypertension: true, hasDiabetes: false, baselineSys: 150, baselineDia: 94, baselineGlucose: 103, baselineA1c: 5.8, baselineHr: 84, baselineSteps: 3100, baselineSleep: 6.1, baselineWeightLb: 152, ldl: 151, lastMammogram: "2023-01-10", lastColonoscopy: "2019-09-09", lastPap: null, lastA1cDate: "2026-02-27", nextVisitOffsetDays: 2, caregiver: "Fictional Ray Holt" },
  { familyId: "FAM-17", clinicKey: "larkspur", patientName: "Fictional Cora Wynn", age: 46, sex: "female", trajectory: "screening_gap", hasHypertension: false, hasDiabetes: false, baselineSys: 117, baselineDia: 73, baselineGlucose: 91, baselineA1c: 5.4, baselineHr: 71, baselineSteps: 7700, baselineSleep: 7.2, baselineWeightLb: 141, ldl: 107, lastMammogram: null, lastColonoscopy: null, lastPap: null, lastA1cDate: null, nextVisitOffsetDays: 10, caregiver: "Fictional Max Wynn" },
  { familyId: "FAM-18", clinicKey: "larkspur", patientName: "Fictional Bram Ellison", age: 41, sex: "male", trajectory: "healthy", hasHypertension: false, hasDiabetes: false, baselineSys: 119, baselineDia: 75, baselineGlucose: 93, baselineA1c: 5.3, baselineHr: 70, baselineSteps: 8500, baselineSleep: 7.5, baselineWeightLb: 172, ldl: 99, lastMammogram: null, lastColonoscopy: null, lastPap: null, lastA1cDate: "2026-07-07", nextVisitOffsetDays: 60, caregiver: "Fictional Eve Ellison" },
  { familyId: "FAM-19", clinicKey: "larkspur", patientName: "Fictional Tamsin Roe", age: 50, sex: "female", trajectory: "healthy", hasHypertension: true, hasDiabetes: false, baselineSys: 124, baselineDia: 76, baselineGlucose: 94, baselineA1c: 5.5, baselineHr: 72, baselineSteps: 6900, baselineSleep: 7.0, baselineWeightLb: 155, ldl: 121, lastMammogram: "2026-02-14", lastColonoscopy: "2025-01-08", lastPap: "2024-08-08", lastA1cDate: "2026-03-03", nextVisitOffsetDays: 25, caregiver: "Fictional Sid Roe" },
  { familyId: "FAM-20", clinicKey: "larkspur", patientName: "Fictional Quinn Adler", age: 32, sex: "male", trajectory: "healthy", hasHypertension: false, hasDiabetes: false, baselineSys: 113, baselineDia: 69, baselineGlucose: 87, baselineA1c: 5.1, baselineHr: 66, baselineSteps: 9100, baselineSleep: 7.7, baselineWeightLb: 170, ldl: 94, lastMammogram: null, lastColonoscopy: null, lastPap: null, lastA1cDate: "2026-08-18", nextVisitOffsetDays: 80, caregiver: "Fictional Nell Adler" },
];

export function buildPopulation(asOfYear = 2026): Family[] {
  return ROWS.map((row) => {
    const slug = row.familyId.toLowerCase();
    return {
      ...row,
      birthDate: birthDateForAge(row.age, asOfYear),
      patientEmail: `${slug}.patient@example.test`,
      patientUserId: uuidFrom(`${slug}-patient-id`),
      memberUserId: uuidFrom(`${slug}-member-id`),
      members: [
        {
          name: row.caregiver,
          role: "caregiver",
          email: `${slug}.caregiver@example.test`,
        },
      ],
    };
  });
}

export function populationSummary(families: Family[]) {
  const adults = families.length;
  const htn = families.filter((f) => f.hasHypertension).length;
  const dm = families.filter((f) => f.hasDiabetes).length;
  return {
    clinics: CLINICS.length,
    families: adults,
    hypertension_count: htn,
    diabetes_count: dm,
    hypertension_share: Math.round((htn / adults) * 1000) / 10,
    diabetes_share: Math.round((dm / adults) * 1000) / 10,
  };
}
