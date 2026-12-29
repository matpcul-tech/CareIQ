"use client";

import { useEffect, useState } from "react";

interface FamilyAlertRow {
  id: string;
  external_id: string;
  metric: string;
  severity: string;
  fired_at: string;
  delivery_status: string;
}

export default function FamilyDelivery() {
  const [items, setItems] = useState<FamilyAlertRow[] | null>(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/clinic/circle-alerts", { credentials: "same-origin" });
      if (cancelled) return;
      if (res.status === 401 || res.status === 403) {
        setItems(null);
        return;
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(typeof body.error === "string" ? body.error : "Could not load family alert delivery");
        setItems([]);
        return;
      }
      setItems(Array.isArray(body.alerts) ? body.alerts as FamilyAlertRow[] : []);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (items === null) return null;

  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <h2 className="font-semibold">Family alert delivery</h2>
      <p className="text-xs text-ink-mute">
        Critical CareCircle alerts can notify opted-in loved ones. Sending stays off unless the clinic turns the flag on. This list shows the dry run or send result. Phone numbers are not shown.
      </p>
      {status && <p className="text-sm text-red-700">{status}</p>}
      {items.length === 0 && <p className="mt-2 text-sm text-ink-soft">No family alerts recorded yet.</p>}
      <ul className="mt-3 space-y-3">
        {items.map((alert) => (
          <li key={alert.id} className="rounded-lg border border-slate-100 p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono">{alert.external_id}</span>
              <span>{alert.metric}</span>
              <span className="text-xs uppercase">{alert.severity}</span>
              <span className="text-ink-mute">{alert.fired_at.slice(0, 16).replace("T", " ")} UTC</span>
            </div>
            <p className="mt-1 text-ink-soft">{alert.delivery_status}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
