import { NextRequest, NextResponse } from "next/server";
import { handleCircleAlertInbound } from "@/lib/circle-alerts/inbound";
import { systemChanged } from "@/lib/access-log";
import { SupabaseCircleMemberDirectory } from "@/lib/circle-alerts/supabase-delivery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Twilio STOP, HELP, START webhook for family alert texts. Fails closed until Twilio is set up. */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  try {
    const result = await handleCircleAlertInbound(
      {
        url: req.url,
        webhookUrl: process.env.TWILIO_CIRCLE_ALERT_WEBHOOK_URL || "",
        signature: req.headers.get("x-twilio-signature") || "",
        rawBody,
        authToken: process.env.TWILIO_AUTH_TOKEN || "",
        at: new Date().toISOString(),
      },
      new SupabaseCircleMemberDirectory(),
    );
    if (result.status === 200) await systemChanged("family_text_reply");
    return new NextResponse(result.body || null, {
      status: result.status,
      headers: { "content-type": "text/xml", "cache-control": "private, no-store" },
    });
  } catch {
    return new NextResponse(null, { status: 503 });
  }
}
