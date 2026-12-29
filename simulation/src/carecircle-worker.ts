/**
 * Long-lived CareCircle worker. Runs with cwd set to the cloned CareCircle
 * tree so @/ imports resolve. Talks to local Postgres through the Neon shim.
 */

import { createHmac } from "node:crypto";
import { createInterface } from "node:readline";
import { NextRequest } from "next/server";

function sign(secret: string, ts: string, raw: string): string {
  return createHmac("sha256", secret).update(`${ts}:${raw}`).digest("hex");
}

async function handle(job: any): Promise<unknown> {
  if (job.op === "ping") return { ok: true };

  if (job.op === "post_alerts") {
    const alertsMod = "@/app/api/alerts/route";
    const { POST } = await import(alertsMod);
    const body = JSON.stringify({ patient_id: job.patientId, vitals: job.vitals });
    const ts = String(Math.floor(Date.now() / 1000));
    const secret = process.env.CAREIQ_ALERT_SIGNING_KEY || "";
    const req = new NextRequest("http://127.0.0.1/api/alerts", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-alert-timestamp": ts,
        "x-alert-signature": sign(secret, ts, body),
      },
      body,
    });
    const res = await POST(req);
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  }

  if (job.op === "get_circle_alerts") {
    const neonMod = "@/lib/neon-compat";
    const circleMod = "@/app/api/circle/alerts/route";
    const { signJwt } = await import(neonMod);
    const { GET } = await import(circleMod);
    const token = signJwt(job.memberUserId, job.memberEmail, "access", 3600).token;
    const req = new NextRequest(`http://127.0.0.1/api/circle/alerts?patient_id=${job.patientId}`, {
      method: "GET",
      headers: { authorization: `Bearer ${token}` },
    });
    const res = await GET(req);
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  }

  return { error: "unknown op" };
}

const rl = createInterface({ input: process.stdin });
rl.on("line", async (line) => {
  try {
    const result = await handle(JSON.parse(line));
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } catch (err) {
    process.stdout.write(`${JSON.stringify({ error: String((err as Error)?.stack || err) })}\n`);
  }
});
