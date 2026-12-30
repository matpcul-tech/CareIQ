import { NextRequest, NextResponse } from "next/server";
import { patientChanged, patientViewed } from "@/lib/access-log";
import { readSession } from "@/lib/session";
import { handleEnroll, handleStatus } from "@/lib/e2e-server";
import { supabaseE2eStore } from "@/lib/e2e-store";
import { isClientEncEnabled } from "@/lib/e2e/flag";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!isClientEncEnabled()) return NextResponse.json({ error: "not found" }, { status: 404 });
  const r = await handleStatus(readSession().patientId, supabaseE2eStore());
  if (r.status < 400) await patientViewed("key_status");
  return NextResponse.json(r.body, { status: r.status });
}

export async function POST(req: NextRequest) {
  if (!isClientEncEnabled()) return NextResponse.json({ error: "not found" }, { status: 404 });
  const body = await req.json().catch(() => null);
  const r = await handleEnroll(readSession().patientId, body, supabaseE2eStore());
  await patientChanged("key_enrollment", r.status < 400);
  return NextResponse.json(r.body, { status: r.status });
}
