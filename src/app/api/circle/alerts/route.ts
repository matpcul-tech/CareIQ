import { NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase-server";
import { patientViewed } from "@/lib/access-log";
import { readSession } from "@/lib/session";
import { toPublicCircleAlert } from "@/lib/circle-alerts/status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Family alerts for the signed-in patient, including a delivery status line.
 * Phone numbers and member ids are not returned.
 */
export async function GET() {
  const session = readSession();
  if (!session.patientId) {
    return NextResponse.json({ error: "authentication required" }, { status: 401 });
  }
  try {
    const { data, error } = await getServiceClient()
      .from("care_circle_alerts")
      .select("id,metric,severity,recommendation,fired_at,delivery_count,delivery_summary")
      .eq("patient_id", session.patientId)
      .order("fired_at", { ascending: false })
      .limit(20);
    if (error) {
      return NextResponse.json({ error: "could not load alerts" }, { status: 500 });
    }
    const alerts = ((data || []) as Array<Record<string, unknown>>)
      .map(toPublicCircleAlert)
      .filter((row) => row !== null);
    await patientViewed("family_alerts", alerts.length);
    return NextResponse.json(
      { alerts },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "could not load alerts" }, { status: 503 });
  }
}
