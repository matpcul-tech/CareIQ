/**
 * Deterministic daily readings for fictional patients.
 * Ranges stay near published adult patterns. This is simulated data.
 */

import type { Family } from "./population";

export interface DayReading {
  familyId: string;
  day: string;
  dayIndex: number;
  systolic: number;
  diastolic: number;
  glucose: number;
  heartRate: number;
  steps: number;
  sleepHours: number;
  weightLb: number;
  a1c: number | null;
  ldl: number | null;
  groundTruth: GroundTruth;
}

export interface GroundTruth {
  bpStage2: boolean;
  bpSevere: boolean;
  glucoseLow: boolean;
  glucoseLevel2Low: boolean;
  glucoseHighClinic: boolean;
  glucoseVeryHigh: boolean;
  a1cPoorControl: boolean;
  shortSleep: boolean;
  problems: string[];
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function noise(seed: string, span: number): number {
  return (hash(seed) % (span * 2 + 1)) - span;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export function addDays(iso: string, days: number): string {
  const t = Date.parse(`${iso}T00:00:00Z`) + days * 86400000;
  return new Date(t).toISOString().slice(0, 10);
}

export function generateDay(family: Family, day: string, dayIndex: number): DayReading {
  const nSys = noise(`${family.familyId}:${day}:sys`, 3);
  const nDia = noise(`${family.familyId}:${day}:dia`, 2);
  const nGlu = noise(`${family.familyId}:${day}:glu`, 6);
  let sys = family.baselineSys + nSys;
  let dia = family.baselineDia + nDia;
  let glucose = family.baselineGlucose + nGlu;
  let a1c = family.baselineA1c;
  const hr = clamp(family.baselineHr + noise(`${family.familyId}:${day}:hr`, 4), 48, 120);
  const steps = clamp(family.baselineSteps + noise(`${family.familyId}:${day}:st`, 800), 800, 16000);
  let sleep = clamp(family.baselineSleep + noise(`${family.familyId}:${day}:sl`, 1) * 0.2, 4, 10);
  const weight = clamp(family.baselineWeightLb + noise(`${family.familyId}:${day}:wt`, 1), 90, 280);

  if (family.trajectory === "developing_hypertension") {
    sys += Math.round(dayIndex * 0.7);
    dia += Math.round(dayIndex * 0.35);
  }
  if (family.trajectory === "developing_diabetes") {
    glucose += Math.round(dayIndex * 2.2);
    a1c = Math.round((family.baselineA1c + dayIndex * 0.06) * 10) / 10;
  }
  if (family.trajectory === "hypoglycemia" && dayIndex % 9 === 4) {
    glucose = 48 + (hash(`${family.familyId}:${day}:hypo`) % 5);
  }
  if (family.trajectory === "bp_crisis" && dayIndex % 11 === 6) {
    sys = 184 + (hash(`${family.familyId}:${day}:crs`) % 8);
    dia = 118 + (hash(`${family.familyId}:${day}:crd`) % 6);
  }
  if (family.trajectory === "healthy") {
    sys = clamp(sys, 100, 128);
    dia = clamp(dia, 60, 78);
    glucose = clamp(glucose, 75, 110);
  }

  sys = clamp(Math.round(sys), 90, 210);
  dia = clamp(Math.round(dia), 50, 130);
  glucose = clamp(Math.round(glucose), 40, 360);
  sleep = Math.round(sleep * 10) / 10;

  const a1cDue = dayIndex === 0 || dayIndex % 30 === 0 || family.trajectory === "developing_diabetes" && dayIndex % 14 === 0;
  const ldlDue = dayIndex === 0 || dayIndex % 30 === 0;
  const problems: string[] = [];
  const bpStage2 = sys >= 140 || dia >= 90;
  const bpSevere = sys > 180 || dia > 120;
  const glucoseLow = glucose < 70;
  const glucoseLevel2Low = glucose < 54;
  const glucoseHighClinic = glucose >= 180;
  const glucoseVeryHigh = glucose > 250;
  const a1cPoorControl = a1cDue && a1c > 9;
  const shortSleep = sleep < 7;
  if (bpSevere) problems.push("bp_severe");
  else if (bpStage2) problems.push("bp_stage2");
  if (glucoseLevel2Low) problems.push("glucose_level2_low");
  else if (glucoseLow) problems.push("glucose_low");
  if (glucoseVeryHigh) problems.push("glucose_very_high");
  else if (glucoseHighClinic) problems.push("glucose_high");
  if (a1cPoorControl) problems.push("a1c_poor_control");
  if (family.trajectory === "screening_gap") problems.push("screening_gap");

  return {
    familyId: family.familyId,
    day,
    dayIndex,
    systolic: sys,
    diastolic: dia,
    glucose,
    heartRate: hr,
    steps,
    sleepHours: sleep,
    weightLb: weight,
    a1c: a1cDue ? a1c : null,
    ldl: ldlDue ? family.ldl + (family.trajectory === "developing_diabetes" ? Math.round(dayIndex / 5) : 0) : null,
    groundTruth: {
      bpStage2,
      bpSevere,
      glucoseLow,
      glucoseLevel2Low,
      glucoseHighClinic,
      glucoseVeryHigh,
      a1cPoorControl,
      shortSleep,
      problems,
    },
  };
}
