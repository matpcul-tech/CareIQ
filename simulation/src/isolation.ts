/**
 * Isolation guards. The simulation must never touch live Neon, live Vercel,
 * email, SMS, or model APIs.
 */

const BLOCKED_HOST_PARTS = [
  "neon.tech",
  "neon.build",
  "vercel.app",
  "care-iq-os.vercel.app",
  "carecircleos.vercel.app",
  "supabase.co",
  "api.resend.com",
  "api.twilio.com",
  "api.anthropic.com",
];

export function assertLocalDatabaseUrl(url: string): void {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("SIM_DATABASE_URL is not a valid URL");
  }
  const host = parsed.hostname.toLowerCase();
  if (host !== "127.0.0.1" && host !== "localhost") {
    throw new Error("Simulation database host must be localhost or 127.0.0.1");
  }
  for (const part of BLOCKED_HOST_PARTS) {
    if (url.toLowerCase().includes(part)) {
      throw new Error("Simulation refused a production-looking database URL");
    }
  }
}

export function installNetworkGuard(): void {
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const lower = url.toLowerCase();
    for (const part of BLOCKED_HOST_PARTS) {
      if (lower.includes(part)) {
        throw new Error(`Simulation blocked outbound request to ${part}`);
      }
    }
    if (lower.startsWith("http://127.0.0.1") || lower.startsWith("http://localhost")) {
      return original(input, init);
    }
    if (lower.startsWith("https://github.com/") || lower.startsWith("https://registry.npmjs.org/")) {
      return original(input, init);
    }
    throw new Error(`Simulation blocked outbound request to ${url}`);
  }) as typeof fetch;
}

export function applySafeEnv(databaseUrl: string): void {
  assertLocalDatabaseUrl(databaseUrl);
  process.env.SIMULATION = "1";
  process.env.SIM_DATABASE_URL = databaseUrl;
  process.env.DATABASE_URL = databaseUrl;
  process.env.CAREIQ_AI_ENABLED = "";
  process.env.RESEND_API_KEY = "";
  process.env.TWILIO_ACCOUNT_SID = "";
  process.env.TWILIO_AUTH_TOKEN = "";
  process.env.TWILIO_FROM_NUMBER = "";
  process.env.TWILIO_FROM = "";
  process.env.CAREIQ_CIRCLE_ALERT_SENDING = "";
  process.env.CAREIQ_CIRCLE_ALERT_EMAIL = "";
  process.env.ANTHROPIC_API_KEY = "";
  process.env.EMAIL_PROVIDER = "http";
  process.env.SMS_PROVIDER = "http";
  process.env.EMAIL_WEBHOOK_URL = "";
  process.env.SMS_WEBHOOK_URL = "";
  process.env.CAREIQ_ALERT_SIGNING_KEY = process.env.CAREIQ_ALERT_SIGNING_KEY || "sim-only-signing-key-not-for-production";
  process.env.AUTH_SECRET = process.env.AUTH_SECRET || "sim-only-auth-secret-not-for-production";
  process.env.CSRF_SECRET = process.env.CSRF_SECRET || "sim-only-csrf-secret-not-for-production";
  process.env.ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
}
