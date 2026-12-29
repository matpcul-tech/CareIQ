import { getServiceClient } from "@/lib/supabase-server";
import { toPublicCircleAlert, type PublicCircleAlert } from "@/lib/circle-alerts/status";

export default async function FamilyAlertsCard({ patientId }: { patientId: string }) {
  let alerts: PublicCircleAlert[] = [];
  try {
    const { data } = await getServiceClient()
      .from("care_circle_alerts")
      .select("id,metric,severity,recommendation,fired_at,delivery_count,delivery_summary")
      .eq("patient_id", patientId)
      .order("fired_at", { ascending: false })
      .limit(8);
    alerts = ((data || []) as Array<Record<string, unknown>>)
      .map(toPublicCircleAlert)
      .filter((row): row is PublicCircleAlert => row !== null);
  } catch {
    alerts = [];
  }

  return (
    <div className="card md:col-span-2">
      <h2 className="mb-3 text-base font-bold">Family alerts</h2>
      <p className="mb-3 text-sm text-ink-mute">
        CareCircle shows these alerts in the app. Text delivery stays off unless the sending flag is on. The status line never includes a phone number.
      </p>
      {alerts.length === 0 ? (
        <p className="text-sm text-ink-mute">No family alerts yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {alerts.map((alert) => (
            <li key={alert.id} className="rounded-lg border border-sov-border/60 bg-sov-card/40 px-3 py-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{alert.metric}</span>
                <span className="text-xs uppercase text-ink-mute">{alert.severity}</span>
                <span className="text-xs text-ink-mute">{alert.fired_at.slice(0, 16).replace("T", " ")} UTC</span>
              </div>
              <p className="mt-1 text-ink-soft">{alert.recommendation}</p>
              <p className="mt-1 text-xs text-ink-mute">{alert.delivery_status}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
