import { NextRequest, NextResponse } from "next/server";
import { clinicAccess, NOT_LOGGED } from "@/lib/access-log";
import { chartsIn } from "@/lib/clinic/access";
import { enforceStaffClinic } from "@/lib/clinic/staff-auth";
import { SupabaseClinicStore } from "@/lib/clinic/supabase-store";
import { readClinicActor } from "@/lib/clinic/token";
import { getServiceClient } from "@/lib/supabase-server";
import { toPublicCircleAlert } from "@/lib/circle-alerts/status";
import type { Actor } from "@/lib/clinic/logic";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = { "cache-control": "private, no-store" };

async function staff(req: NextRequest): Promise<Actor | null> {
  const token = req.headers.get("x-care-circle-token") || req.cookies.get("sov_clinic")?.value || "";
  const actor = readClinicActor(token, process.env.CSRF_SECRET || "", Date.now());
  return enforceStaffClinic(new SupabaseClinicStore(), actor);
}

/**
 * Family alert delivery status for linked patients in the staff clinic.
 * Returns metric, time, and a delivery line. No phone numbers.
 */
export async function GET(req: NextRequest) {
  try {
    const actor = await staff(req);
    if (!actor || actor.kind !== "staff") {
      return NextResponse.json({ error: "authentication required" }, { status: 401, headers: HEADERS });
    }
    const patients = await new SupabaseClinicStore().listPatients(actor.clinicId);
    const linked = patients.filter((row) => row.patient_id);
    const alerts: Array<Record<string, unknown>> = [];
    for (const patient of linked) {
      const { data, error } = await getServiceClient()
        .from("care_circle_alerts")
        .select("id,metric,severity,recommendation,fired_at,delivery_count,delivery_summary")
        .eq("patient_id", patient.patient_id)
        .order("fired_at", { ascending: false })
        .limit(5);
      if (error) continue;
      for (const row of (data || []) as Array<Record<string, unknown>>) {
        const cleaned = toPublicCircleAlert(row);
        if (!cleaned) continue;
        alerts.push({
          ...cleaned,
          external_id: patient.external_id,
        });
      }
    }
    alerts.sort((a, b) => String(b.fired_at).localeCompare(String(a.fired_at)));
    const shown = alerts.slice(0, 40);
    const logged = await clinicAccess(actor)({ kind: "viewed", view: "family_alert_delivery", charts: chartsIn(shown), success: true });
    if (!logged) return NextResponse.json({ error: NOT_LOGGED }, { status: 503, headers: HEADERS });
    return NextResponse.json({ alerts: shown }, { headers: HEADERS });
  } catch {
    return NextResponse.json({ error: "family alert delivery unavailable" }, { status: 503, headers: HEADERS });
  }
}
