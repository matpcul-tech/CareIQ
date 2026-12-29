/**
 * Twilio SMS and Resend email for family alerts.
 * Uses the same Twilio account env vars as clinic SMS. Never throws.
 */

import type { CircleEmailSender, CircleSmsSender } from "./deliver";

export interface CircleTwilioEnv {
  accountSid?: string;
  authToken?: string;
  from?: string;
}

export function circleTwilioEnvFromProcess(
  env: Record<string, string | undefined> = process.env,
): CircleTwilioEnv {
  return {
    accountSid: env.TWILIO_ACCOUNT_SID || "",
    authToken: env.TWILIO_AUTH_TOKEN || "",
    from: env.TWILIO_FROM || env.TWILIO_FROM_NUMBER || "",
  };
}

export function circleSmsSender(
  env: CircleTwilioEnv,
  fetchImpl: typeof fetch = fetch,
): CircleSmsSender {
  return {
    async send(to, body) {
      const sid = (env.accountSid || "").trim();
      const token = (env.authToken || "").trim();
      const from = (env.from || "").trim();
      if (!sid || !token || !from || !to || !body) return { ok: false };
      const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;
      const auth = Buffer.from(`${sid}:${token}`).toString("base64");
      try {
        const response = await fetchImpl(url, {
          method: "POST",
          headers: {
            authorization: `Basic ${auth}`,
            "content-type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({ To: to, From: from, Body: body }).toString(),
        });
        return { ok: response.ok };
      } catch {
        return { ok: false };
      }
    },
  };
}

export function circleEmailSender(
  fetchImpl: typeof fetch = fetch,
  env: Record<string, string | undefined> = process.env,
): CircleEmailSender {
  return {
    async send(to, subject, text) {
      const apiKey = (env.RESEND_API_KEY || "").trim();
      if (!apiKey || !to) return { ok: false };
      const from = env.RESEND_FROM_EMAIL || "CareIQ <noreply@sovereignhealthcareos.com>";
      try {
        const response = await fetchImpl("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [to],
            subject,
            text,
          }),
        });
        return { ok: response.ok };
      } catch {
        return { ok: false };
      }
    },
  };
}
