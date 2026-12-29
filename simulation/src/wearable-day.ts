/**
 * Build fake device exports, parse them with CareIQ's real importer,
 * and store the encrypted daily summary the upload route would store.
 */

import { zipSync, strToU8 } from "fflate";
import { decryptJson, encryptJson } from "../../src/lib/crypto";
import { parseWearableSummary, type DailyMetric, type WearableSummary } from "../../src/lib/wearable/model";
import { prepareWearableBytes } from "../../src/lib/wearable/prepare";
import type pg from "pg";
import { deviceFor, type DeviceAssignment, type WearableMetricKey } from "./devices";
import type { DayReading } from "./generator";
import type { Family } from "./population";

export interface WearableDayResult {
  familyId: string;
  day: string;
  deviceName: string;
  deviceType: string;
  sourceFormat: string;
  fileName: string;
  missed: boolean;
  parsed: boolean;
  stored: boolean;
  matched: boolean;
  generated: DailyMetric | null;
  storedMetrics: DailyMetric | null;
  mismatch: string[];
  error: string | null;
}

export interface StoredWearableDay {
  familyId: string;
  day: string;
  metrics: DailyMetric;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export function missedWear(device: DeviceAssignment, dayIndex: number): boolean {
  if (device.missMod == null || device.missRem == null) return false;
  return dayIndex % device.missMod === device.missRem;
}

export function generateWearableMetrics(family: Family, reading: DayReading, device: DeviceAssignment): DailyMetric {
  const metric: DailyMetric = { date: reading.day };
  let heartRate = reading.heartRate;
  let steps = reading.steps;
  let sleepHours = reading.sleepHours;
  let spo2 = 97;
  if (device.trend === "rising_hr") {
    heartRate = clamp(Math.round(family.baselineHr + reading.dayIndex * 1.4), 48, 130);
  }
  if (device.trend === "falling_steps") {
    steps = clamp(Math.round(family.baselineSteps - reading.dayIndex * 180), 600, 16000);
  }
  if (device.trend === "poor_sleep") {
    sleepHours = round1(clamp(family.baselineSleep - reading.dayIndex * 0.08, 4.2, 9));
  }
  if (device.trend === "low_spo2") {
    spo2 = reading.dayIndex >= 8 ? 91 : reading.dayIndex >= 4 ? 94 : 97;
  }
  const values: Record<WearableMetricKey, number> = {
    heartRate,
    steps,
    sleepHours,
    spo2,
    calories: clamp(Math.round(steps * 0.04 + 180), 80, 2000),
    bpSystolic: reading.systolic,
    bpDiastolic: reading.diastolic,
    glucose: reading.glucose,
    weightLb: reading.weightLb,
    hrv: clamp(Math.round(48 - (heartRate - 60) * 0.3), 12, 90),
  };
  for (const key of device.metrics) metric[key] = values[key];
  return metric;
}

function csvEscape(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function csvFor(device: DeviceAssignment, metric: DailyMetric): string {
  if (device.deviceType === "omron") {
    return `Date,Systolic,Diastolic,Heart Rate\n${metric.date},${metric.bpSystolic},${metric.bpDiastolic},${metric.heartRate}\n`;
  }
  if (device.deviceType === "dexcom" || device.deviceType === "libre") {
    return `Date,Glucose (mg/dL)\n${metric.date},${metric.glucose}\n`;
  }
  if (device.deviceType === "withings") {
    return `Date,Weight (lb),Systolic,Diastolic,Heart Rate\n${metric.date},${metric.weightLb},${metric.bpSystolic},${metric.bpDiastolic},${metric.heartRate}\n`;
  }
  if (device.deviceType === "samsung") {
    const headers = ["start_time"];
    const row = [`${metric.date}T08:00:00`];
    if (metric.heartRate != null) { headers.push("heart_rate"); row.push(String(metric.heartRate)); }
    if (metric.steps != null) { headers.push("step_count"); row.push(String(metric.steps)); }
    if (metric.sleepHours != null) { headers.push("sleep_hours"); row.push(String(metric.sleepHours)); }
    if (metric.spo2 != null) { headers.push("spo2"); row.push(String(metric.spo2)); }
    if (metric.calories != null) { headers.push("calories"); row.push(String(metric.calories)); }
    if (metric.hrv != null) { headers.push("hrv"); row.push(String(metric.hrv)); }
    if (metric.weightLb != null) { headers.push("Weight (lb)"); row.push(String(metric.weightLb)); }
    return `${headers.join(",")}\n${row.map(csvEscape).join(",")}\n`;
  }
  const headers = ["Date"];
  const row = [metric.date];
  if (metric.heartRate != null) { headers.push("Heart Rate"); row.push(String(metric.heartRate)); }
  if (metric.steps != null) { headers.push("Steps"); row.push(String(metric.steps)); }
  if (metric.sleepHours != null) { headers.push("Sleep Hours"); row.push(String(metric.sleepHours)); }
  if (metric.spo2 != null) { headers.push("SpO2"); row.push(String(metric.spo2)); }
  if (metric.calories != null) { headers.push("Calories"); row.push(String(metric.calories)); }
  if (metric.hrv != null) { headers.push("HRV"); row.push(String(metric.hrv)); }
  if (metric.weightLb != null) { headers.push("Weight (lb)"); row.push(String(metric.weightLb)); }
  if (metric.bpSystolic != null) { headers.push("Systolic"); row.push(String(metric.bpSystolic)); }
  if (metric.bpDiastolic != null) { headers.push("Diastolic"); row.push(String(metric.bpDiastolic)); }
  if (metric.glucose != null) { headers.push("Glucose (mg/dL)"); row.push(String(metric.glucose)); }
  return `${headers.join(",")}\n${row.map(csvEscape).join(",")}\n`;
}

function jsonFor(device: DeviceAssignment, metric: DailyMetric): string {
  return JSON.stringify({
    device: device.deviceType,
    records: [{ ...metric }],
  });
}

function appleXml(metric: DailyMetric): string {
  const start = `${metric.date} 08:00:00 +0000`;
  const lines = ['<?xml version="1.0"?>', "<HealthData>"];
  if (metric.heartRate != null) {
    lines.push(`<Record type="HKQuantityTypeIdentifierHeartRate" startDate="${start}" value="${metric.heartRate}" unit="count/min"/>`);
  }
  if (metric.steps != null) {
    lines.push(`<Record type="HKQuantityTypeIdentifierStepCount" startDate="${start}" value="${metric.steps}" unit="count"/>`);
  }
  if (metric.spo2 != null) {
    lines.push(`<Record type="HKQuantityTypeIdentifierOxygenSaturation" startDate="${start}" value="${metric.spo2}" unit="%"/>`);
  }
  if (metric.calories != null) {
    lines.push(`<Record type="HKQuantityTypeIdentifierActiveEnergyBurned" startDate="${start}" value="${metric.calories}" unit="kcal"/>`);
  }
  if (metric.hrv != null) {
    lines.push(`<Record type="HKQuantityTypeIdentifierHeartRateVariabilitySDNN" startDate="${start}" value="${metric.hrv}" unit="ms"/>`);
  }
  if (metric.weightLb != null) {
    lines.push(`<Record type="HKQuantityTypeIdentifierBodyMass" startDate="${start}" value="${metric.weightLb}" unit="lb"/>`);
  }
  if (metric.sleepHours != null) {
    const sleepStart = Date.parse(`${metric.date}T22:00:00Z`);
    const sleepEnd = new Date(sleepStart + metric.sleepHours * 3_600_000).toISOString().replace("T", " ").replace(".000Z", " +0000");
    const sleepStartText = `${metric.date} 22:00:00 +0000`;
    lines.push(`<Record type="HKCategoryTypeIdentifierSleepAnalysis" startDate="${sleepStartText}" endDate="${sleepEnd}" value="HKCategoryValueSleepAnalysisAsleep"/>`);
  }
  lines.push("</HealthData>");
  return lines.join("");
}

export function buildExport(device: DeviceAssignment, metric: DailyMetric): { fileName: string; bytes: Uint8Array } {
  if (device.sourceFormat === "json") {
    return { fileName: device.fileName, bytes: strToU8(jsonFor(device, metric)) };
  }
  if (device.sourceFormat === "csv") {
    return { fileName: device.fileName, bytes: strToU8(csvFor(device, metric)) };
  }
  const xml = appleXml(metric);
  if (device.sourceFormat === "xml") {
    return { fileName: device.fileName, bytes: strToU8(xml) };
  }
  return { fileName: device.fileName, bytes: zipSync({ "export.xml": strToU8(xml) }) };
}

function metricKeys(metric: DailyMetric): WearableMetricKey[] {
  return (Object.keys(metric) as Array<keyof DailyMetric>).filter((key) => key !== "date") as WearableMetricKey[];
}

export function compareMetrics(generated: DailyMetric, stored: DailyMetric): string[] {
  const mismatches: string[] = [];
  if (generated.date !== stored.date) mismatches.push(`date ${generated.date} vs ${stored.date}`);
  for (const key of metricKeys(generated)) {
    const left = generated[key];
    const right = stored[key];
    if (typeof left !== "number" || typeof right !== "number" || Math.abs(left - right) > 0.05) {
      mismatches.push(`${key} generated ${left} stored ${right}`);
    }
  }
  for (const key of metricKeys(stored)) {
    if (generated[key] == null) mismatches.push(`${key} stored ${stored[key]} was not generated`);
  }
  return mismatches;
}

export async function parseExport(fileName: string, bytes: Uint8Array): Promise<WearableSummary> {
  const prepared = await prepareWearableBytes(fileName, bytes);
  if (!prepared.ok) {
    const reason = "error" in prepared ? prepared.error : "column mapping required";
    throw new Error(`Importer rejected ${fileName}: ${reason}`);
  }
  return parseWearableSummary(prepared.summary);
}

export async function storeWearableSummary(
  pool: pg.Pool,
  family: Family,
  day: string,
  fileName: string,
  summary: WearableSummary,
): Promise<DailyMetric> {
  const encrypted = encryptJson(
    {
      device: summary.deviceType,
      sourceFormat: summary.sourceFormat,
      metrics: summary.metrics,
      ingestedAt: `${day}T12:00:00.000Z`,
    },
    `wearable:${family.patientUserId}`,
  );
  await pool.query(
    `insert into public.wearable_data(patient_id, family_id, day, data_encrypted, device_type, source_format, file_name)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (family_id, day) do update set
       data_encrypted = excluded.data_encrypted,
       device_type = excluded.device_type,
       source_format = excluded.source_format,
       file_name = excluded.file_name,
       uploaded_at = now()`,
    [family.patientUserId, family.familyId, day, encrypted, summary.deviceType, summary.sourceFormat, fileName],
  );
  const saved = await pool.query(
    "select data_encrypted from public.wearable_data where family_id = $1 and day = $2",
    [family.familyId, day],
  );
  const plain = decryptJson<{ metrics: DailyMetric[] }>(saved.rows[0].data_encrypted, `wearable:${family.patientUserId}`);
  const stored = plain.metrics.find((row) => row.date === day);
  if (!stored) throw new Error(`Stored wearable summary for ${family.familyId} on ${day} had no matching day`);
  return stored;
}

export async function ingestFamilyDay(
  pool: pg.Pool,
  family: Family,
  reading: DayReading,
): Promise<WearableDayResult> {
  const device = deviceFor(family.familyId);
  const base: WearableDayResult = {
    familyId: family.familyId,
    day: reading.day,
    deviceName: device.deviceName,
    deviceType: device.deviceType,
    sourceFormat: device.sourceFormat,
    fileName: device.fileName,
    missed: false,
    parsed: false,
    stored: false,
    matched: false,
    generated: null,
    storedMetrics: null,
    mismatch: [],
    error: null,
  };
  if (missedWear(device, reading.dayIndex)) {
    return { ...base, missed: true };
  }
  try {
    const generated = generateWearableMetrics(family, reading, device);
    const exported = buildExport(device, generated);
    const summary = await parseExport(exported.fileName, exported.bytes);
    if (summary.deviceType !== device.deviceType) {
      throw new Error(`Importer labeled ${exported.fileName} as ${summary.deviceType}, expected ${device.deviceType}`);
    }
    const stored = await storeWearableSummary(pool, family, reading.day, exported.fileName, summary);
    const mismatch = compareMetrics(generated, stored);
    return {
      ...base,
      parsed: true,
      stored: true,
      matched: mismatch.length === 0,
      generated,
      storedMetrics: stored,
      mismatch,
    };
  } catch (err) {
    return { ...base, error: (err as Error).message };
  }
}

export async function loadWearableHistory(pool: pg.Pool, families: Family[]): Promise<StoredWearableDay[]> {
  const byId = new Map(families.map((family) => [family.patientUserId, family]));
  const rows = await pool.query("select patient_id, family_id, day::text as day, data_encrypted from public.wearable_data order by day");
  const out: StoredWearableDay[] = [];
  for (const row of rows.rows) {
    const family = byId.get(row.patient_id);
    if (!family) continue;
    const plain = decryptJson<{ metrics: DailyMetric[] }>(row.data_encrypted, `wearable:${family.patientUserId}`);
    const day = String(row.day).slice(0, 10);
    const metrics = plain.metrics.find((item) => item.date === day) || plain.metrics[plain.metrics.length - 1];
    if (metrics) out.push({ familyId: row.family_id, day, metrics });
  }
  return out;
}
