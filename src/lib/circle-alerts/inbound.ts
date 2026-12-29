/**
 * Inbound STOP, HELP, START for family alert texts.
 * Signature verified with the Twilio auth token. The reply never includes
 * a patient name, phone number, or health detail.
 */

import { parseTwilioBody, validTwilioSignature } from "../clinic/twilio-inbound";
import { normalizePhone } from "../clinic/reminders/csv";
import type { CircleMemberDirectory } from "./deliver";

export const CIRCLE_ALERT_HELP_REPLY =
  "CareCircle alert texts. Open the app for the alert. Reply STOP to opt out.";

function xmlEscape(s: string): string {
  return s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c]!));
}

export function circleInboundKeyword(body: string): "stop" | "start" | "help" | null {
  const word = body.trim().toLowerCase();
  if (word === "stop" || word === "stopall" || word === "unsubscribe" || word === "cancel" || word === "end" || word === "quit") {
    return "stop";
  }
  if (word === "start" || word === "unstop" || word === "yes") return "start";
  if (word === "help" || word === "info") return "help";
  return null;
}

export async function handleCircleAlertInbound(
  input: { url: string; webhookUrl?: string; signature: string; rawBody: string; authToken: string; at: string },
  directory: CircleMemberDirectory,
): Promise<{ status: number; body: string; keyword: string | null }> {
  if (!input.authToken) return { status: 503, body: "", keyword: null };
  const params = parseTwilioBody(input.rawBody);
  const signedUrl = (input.webhookUrl || "").trim() || input.url;
  if (!validTwilioSignature(input.authToken, input.signature, signedUrl, params)) {
    return { status: 403, body: "", keyword: null };
  }
  const from = normalizePhone(params.From || "");
  const kw = circleInboundKeyword(params.Body || "");
  if (!from || !kw) return { status: 200, body: "<Response/>", keyword: kw };
  if (kw === "stop" && directory.markStopped) await directory.markStopped(from, input.at);
  if (kw === "start" && directory.clearStopped) await directory.clearStopped(from);
  const reply = kw === "help"
    ? `<Response><Message>${xmlEscape(CIRCLE_ALERT_HELP_REPLY)}</Message></Response>`
    : "<Response/>";
  return { status: 200, body: reply, keyword: kw };
}
