/**
 * Fake wearable and home device assignments for the 20 fictional families.
 * Each device writes an export format that CareIQ's wearable importer accepts.
 */

import type { DeviceType, SourceFormat } from "../../src/lib/wearable/model";

export type WearableMetricKey =
  | "heartRate"
  | "steps"
  | "sleepHours"
  | "spo2"
  | "calories"
  | "bpSystolic"
  | "bpDiastolic"
  | "glucose"
  | "weightLb"
  | "hrv";

export type TrendStory = "rising_hr" | "falling_steps" | "poor_sleep" | "low_spo2";

export interface DeviceAssignment {
  familyId: string;
  deviceName: string;
  deviceType: DeviceType;
  sourceFormat: SourceFormat;
  fileName: string;
  metrics: WearableMetricKey[];
  trend?: TrendStory;
  missMod?: number;
  missRem?: number;
}

const WATCH: WearableMetricKey[] = ["heartRate", "steps", "sleepHours", "spo2", "calories", "hrv", "weightLb"];
const WATCH_NO_SPO2: WearableMetricKey[] = ["heartRate", "steps", "sleepHours", "calories", "hrv", "weightLb"];
const RING: WearableMetricKey[] = ["heartRate", "sleepHours", "spo2", "hrv"];
const CUFF: WearableMetricKey[] = ["bpSystolic", "bpDiastolic", "heartRate"];
const METER: WearableMetricKey[] = ["glucose"];
const SCALE: WearableMetricKey[] = ["weightLb", "bpSystolic", "bpDiastolic", "heartRate"];

export const DEVICES: DeviceAssignment[] = [
  { familyId: "FAM-01", deviceName: "Fictional Fitbit Charge 6", deviceType: "fitbit", sourceFormat: "json", fileName: "fitbit-FAM-01.json", metrics: WATCH },
  { familyId: "FAM-02", deviceName: "Fictional Apple Watch Series 10", deviceType: "apple_watch", sourceFormat: "zip", fileName: "apple-health-FAM-02.zip", metrics: WATCH, trend: "low_spo2" },
  { familyId: "FAM-03", deviceName: "Fictional Garmin Venu 3", deviceType: "garmin", sourceFormat: "csv", fileName: "garmin-FAM-03.csv", metrics: WATCH },
  { familyId: "FAM-04", deviceName: "Fictional Samsung Galaxy Watch 7", deviceType: "samsung", sourceFormat: "csv", fileName: "com.samsung.health.FAM-04.csv", metrics: WATCH },
  { familyId: "FAM-05", deviceName: "Fictional Google Pixel Watch 3", deviceType: "google_fit", sourceFormat: "json", fileName: "Google Fit FAM-05.json", metrics: WATCH },
  { familyId: "FAM-06", deviceName: "Fictional Omron Evolv cuff", deviceType: "omron", sourceFormat: "csv", fileName: "omron-FAM-06.csv", metrics: CUFF },
  { familyId: "FAM-07", deviceName: "Fictional Dexcom G7 meter export", deviceType: "dexcom", sourceFormat: "csv", fileName: "dexcom-FAM-07.csv", metrics: METER },
  { familyId: "FAM-08", deviceName: "Fictional Apple Watch Ultra 2", deviceType: "apple_watch", sourceFormat: "xml", fileName: "export.xml", metrics: WATCH },
  { familyId: "FAM-09", deviceName: "Fictional Fitbit Sense 2", deviceType: "fitbit", sourceFormat: "json", fileName: "fitbit-FAM-09.json", metrics: WATCH, missMod: 11, missRem: 7 },
  { familyId: "FAM-10", deviceName: "Fictional Garmin Forerunner 265", deviceType: "garmin", sourceFormat: "csv", fileName: "garmin-FAM-10.csv", metrics: WATCH, trend: "rising_hr" },
  { familyId: "FAM-11", deviceName: "Fictional Samsung Galaxy Watch 6", deviceType: "samsung", sourceFormat: "csv", fileName: "com.samsung.health.FAM-11.csv", metrics: WATCH },
  { familyId: "FAM-12", deviceName: "Fictional Withings ScanWatch", deviceType: "withings", sourceFormat: "csv", fileName: "withings-FAM-12.csv", metrics: SCALE },
  { familyId: "FAM-13", deviceName: "Fictional Omron Platinum cuff", deviceType: "omron", sourceFormat: "csv", fileName: "omron-FAM-13.csv", metrics: CUFF },
  { familyId: "FAM-14", deviceName: "Fictional FreeStyle Libre 3 export", deviceType: "libre", sourceFormat: "csv", fileName: "libre-FAM-14.csv", metrics: METER },
  { familyId: "FAM-15", deviceName: "Fictional Fitbit Inspire 3", deviceType: "fitbit", sourceFormat: "json", fileName: "fitbit-FAM-15.json", metrics: WATCH, trend: "falling_steps" },
  { familyId: "FAM-16", deviceName: "Fictional Garmin Instinct 2", deviceType: "garmin", sourceFormat: "csv", fileName: "garmin-FAM-16.csv", metrics: WATCH },
  { familyId: "FAM-17", deviceName: "Fictional Apple Watch SE", deviceType: "apple_watch", sourceFormat: "zip", fileName: "apple-health-FAM-17.zip", metrics: WATCH_NO_SPO2, trend: "poor_sleep" },
  { familyId: "FAM-18", deviceName: "Fictional Samsung Galaxy Ring", deviceType: "samsung", sourceFormat: "csv", fileName: "com.samsung.health.FAM-18.csv", metrics: RING, missMod: 7, missRem: 1 },
  { familyId: "FAM-19", deviceName: "Fictional Oura Ring Gen 3", deviceType: "oura", sourceFormat: "csv", fileName: "oura-FAM-19.csv", metrics: RING },
  { familyId: "FAM-20", deviceName: "Fictional Polar Vantage V3", deviceType: "polar", sourceFormat: "csv", fileName: "polar-FAM-20.csv", metrics: WATCH },
];

export function deviceFor(familyId: string): DeviceAssignment {
  const found = DEVICES.find((row) => row.familyId === familyId);
  if (!found) throw new Error(`No fake device assigned for ${familyId}`);
  return found;
}

export function deviceSummary() {
  const formats = [...new Set(DEVICES.map((row) => row.sourceFormat))].sort();
  const types = [...new Set(DEVICES.map((row) => row.deviceType))].sort();
  return { families: DEVICES.length, formats, types };
}
