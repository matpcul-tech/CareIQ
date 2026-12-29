/**
 * Load recent blood pressure sources for the signed in patient only.
 * Queries are scoped to that patient's id. Alert payloads stay encrypted
 * until this server module decrypts them with the existing clinic AAD.
 * If a needed source cannot be read, unavailable is true so the weekly
 * plan can fail safe.
 */

import "server-only";

import { decryptJson } from "@/lib/crypto";
import type { AlertPayload } from "@/lib/clinic/alerts/queue";
import type { BpAlertSignal, RecentBpReading } from "./weekly-plan";

export interface RecentBpContext {
  readings: RecentBpReading[];
  alerts: BpAlertSignal[];
  unavailable: boolean;
  asOfDate: string;
}

export interface RecentBpQueryResult {
  data: unknown;
  error: { message?: string } | null;
}

export interface RecentBpQuery {
  select(columns: string): RecentBpQuery;
  eq(column: string, value: string): RecentBpQuery;
  in(column: string, values: string[]): RecentBpQuery;
  then: Promise<RecentBpQueryResult>["then"];
}

export interface RecentBpClient {
  from(table: string): RecentBpQuery;
}

interface ClinicPatientRow {
  id: string;
  clinic_id: string;
  patient_id: string | null;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  last_bp_date: string | null;
}

interface HomeReadingRow {
  clinic_patient_id: string;
  kind: string;
  systolic: number | null;
  diastolic: number | null;
  recorded_on: string;
}

interface CircleAlertRow {
  clinic_patient_id: string;
  metric: string;
  value_text: string;
  created_on: string;
}

interface QueueAlertRow {
  clinic_id: string;
  clinic_patient_id: string;
  severity: BpAlertSignal["severity"];
  status: BpAlertSignal["status"];
  payload_encrypted: string;
}

const asRows = <T>(data: unknown): T[] => (Array.isArray(data) ? data as T[] : []);

const num = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

const day = (value: unknown): string | null => {
  if (typeof value !== "string" || !value) return null;
  return value.slice(0, 10);
};

function parseBpText(text: string): { systolic: number; diastolic: number } | null {
  const match = text.trim().match(/^(\d+)\s*\/\s*(\d+)/);
  if (!match) return null;
  return { systolic: Number(match[1]), diastolic: Number(match[2]) };
}

async function run(query: RecentBpQuery): Promise<RecentBpQueryResult> {
  return await query;
}

export async function loadRecentBpForPatient(
  sb: RecentBpClient,
  patientId: string,
  asOfDate: string,
): Promise<RecentBpContext> {
  const empty: RecentBpContext = { readings: [], alerts: [], unavailable: false, asOfDate };
  if (!patientId) return { ...empty, unavailable: true };

  try {
    const linked = await run(
      sb.from("clinic_patients")
        .select("id, clinic_id, patient_id, bp_systolic, bp_diastolic, last_bp_date")
        .eq("patient_id", patientId),
    );
    if (linked.error) return { ...empty, unavailable: true };

    const clinicPatients = asRows<ClinicPatientRow>(linked.data).filter((row) => row.patient_id === patientId);
    if (clinicPatients.length === 0) return empty;

    const ids = clinicPatients.map((row) => row.id);
    const readings: RecentBpReading[] = [];
    const alerts: BpAlertSignal[] = [];

    for (const row of clinicPatients) {
      const sys = num(row.bp_systolic);
      const dia = num(row.bp_diastolic);
      if (sys != null && dia != null) {
        readings.push({
          systolic: sys,
          diastolic: dia,
          recordedOn: day(row.last_bp_date),
          source: "clinic snapshot",
        });
      }
    }

    const home = await run(
      sb.from("home_readings")
        .select("clinic_patient_id, kind, systolic, diastolic, recorded_on")
        .in("clinic_patient_id", ids),
    );
    if (home.error) return { ...empty, unavailable: true };
    for (const row of asRows<HomeReadingRow>(home.data)) {
      if (!ids.includes(row.clinic_patient_id) || row.kind !== "bp") continue;
      const sys = num(row.systolic);
      const dia = num(row.diastolic);
      if (sys == null || dia == null) continue;
      readings.push({
        systolic: sys,
        diastolic: dia,
        recordedOn: day(row.recorded_on),
        source: "clinic home reading",
      });
    }

    const circle = await run(
      sb.from("circle_alerts")
        .select("clinic_patient_id, metric, value_text, created_on")
        .in("clinic_patient_id", ids),
    );
    if (circle.error) return { ...empty, unavailable: true };
    for (const row of asRows<CircleAlertRow>(circle.data)) {
      if (!ids.includes(row.clinic_patient_id) || row.metric !== "bp") continue;
      const parsed = parseBpText(row.value_text || "");
      if (!parsed) continue;
      readings.push({
        systolic: parsed.systolic,
        diastolic: parsed.diastolic,
        recordedOn: day(row.created_on),
        source: "clinic alert reading",
      });
    }

    const queue = await run(
      sb.from("clinic_alert_queue")
        .select("clinic_id, clinic_patient_id, severity, status, payload_encrypted")
        .in("clinic_patient_id", ids),
    );
    if (queue.error) return { ...empty, unavailable: true };
    for (const row of asRows<QueueAlertRow>(queue.data)) {
      if (!ids.includes(row.clinic_patient_id)) continue;
      try {
        const payload = decryptJson<AlertPayload>(
          row.payload_encrypted,
          `clinic_alert:${row.clinic_id}:${row.clinic_patient_id}`,
        );
        alerts.push({
          severity: row.severity,
          status: row.status,
          readingKind: payload.readingKind,
          rule: payload.rule,
          systolic: payload.systolic,
          diastolic: payload.diastolic,
          recordedOn: payload.recordedOn,
        });
      } catch {
        // A critical alert we cannot read might be a blood pressure crisis.
        if (row.severity === "critical" && row.status !== "resolved") {
          return { ...empty, unavailable: true };
        }
      }
    }

    return { readings, alerts, unavailable: false, asOfDate };
  } catch {
    return { ...empty, unavailable: true };
  }
}
