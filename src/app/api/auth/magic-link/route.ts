import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { getServiceClient } from "@/lib/supabase-server";
import { emailSchema } from "@/lib/validate";
import { getPublicOrigin } from "@/lib/origin";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const sessionId = headers().get("x-session-id") || "";

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    await logAudit({
      sessionId,
      action: "validation.failed",
      dataType: "auth",
      success: false,
      metadata: { reason_code: "json_parse" },
    });
    return NextResponse.json({ error: "invalid request" }, { status: 400 });
  }

  const parsed = emailSchema.safeParse(body);
  if (!parsed.success) {
    await logAudit({
      sessionId,
      action: "validation.failed",
      dataType: "auth",
      success: false,
      metadata: { reason_code: "invalid_email" },
    });
    return NextResponse.json({ error: "valid email required" }, { status: 400 });
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "auth service not configured" }, { status: 503 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const origin = getPublicOrigin(req);
  const emailRedirectTo = `${origin}/auth/callback`;

  try {
    const sb = getServiceClient();
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo },
    });
    if (error) {
      await logAudit({
        sessionId,
        action: "auth.magic_link.requested",
        dataType: "auth",
        success: false,
        metadata: { reason_code: "otp_send_failed" },
      });
      return NextResponse.json({ error: error.message || "unable to send magic link" }, { status: 502 });
    }
    await logAudit({
      sessionId,
      action: "auth.magic_link.requested",
      dataType: "auth",
      success: true,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    await logAudit({
      sessionId,
      action: "auth.magic_link.requested",
      dataType: "auth",
      success: false,
      metadata: { reason_code: "unexpected" },
    });
    return NextResponse.json({ error: "unable to send magic link" }, { status: 500 });
  }
}
