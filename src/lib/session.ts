import "server-only";

import { cookies, headers } from "next/headers";
import { getServiceClient } from "@/lib/supabase-server";
import { hashEmail, safeEqual, serverHmacHex, sha256Hex } from "@/lib/crypto";
import { AUTH_COOKIE_VERSION, authSigningInput, parseAuthPayload, splitAuthCookie, type AuthIdentity } from "@/lib/auth-cookie";

const SESSION_COOKIE = "sov_session";
const AUTH_COOKIE = "sov_auth";
const SESSION_TS_COOKIE = "sov_session_ts";

// 7-day patient auth window. Was 24h, but pilot demos that ran across a
// week kept hitting the maxAge expiry and getting bounced to /onboard.
// 7 days lines up with how often a patient is realistically expected to
// re-authenticate during a demo cycle. The middleware's rotating session
// cookie still rotates per request and has its own 24h idle window;
// sov_auth carries the actual signed-in identity and is the cookie that
// determines whether the user stays logged in.
const AUTH_COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 7;

export interface ServerSession {
  sessionId: string; // raw rotating session id from middleware
  sessionHash: string; // sha256 of session id (used in audit log)
  patientId: string | null;
  emailHash: string | null;
}

/**
 * Reads the rotating session id (set by middleware) and the auth cookie
 * which contains the signed patient identity. A cookie this server did not
 * sign, or one past its expiry, is treated as signed out. Use in server
 * components and API route handlers only.
 */
export function readSession(): ServerSession {
  const c = cookies();
  const h = headers();
  const sessionId = h.get("x-session-id") || c.get(SESSION_COOKIE)?.value || "";
  const sessionHash = sessionId ? sha256Hex(sessionId) : "";
  const auth = c.get(AUTH_COOKIE)?.value || "";
  if (!auth) {
    return { sessionId, sessionHash, patientId: null, emailHash: null };
  }
  const who = readAuthCookieValue(auth, Date.now());
  return {
    sessionId,
    sessionHash,
    patientId: who?.patientId ?? null,
    emailHash: who?.emailHash || null,
  };
}

/** Signs an identity for the sov_auth cookie. Throws when ENCRYPTION_KEY is missing. */
export function signAuthCookieValue(who: AuthIdentity, nowMs: number): string {
  const payload = Buffer.from(
    JSON.stringify({ ...who, exp: nowMs + AUTH_COOKIE_MAX_AGE_SEC * 1000 }),
    "utf8",
  ).toString("base64url");
  return `${AUTH_COOKIE_VERSION}.${payload}.${serverHmacHex(authSigningInput(payload))}`;
}

/** The identity in a cookie value, or null unless this server signed it and it has not expired. */
export function readAuthCookieValue(value: string, nowMs: number): AuthIdentity | null {
  const parts = splitAuthCookie(value);
  if (!parts) return null;
  try {
    if (!safeEqual(parts.sig, serverHmacHex(authSigningInput(parts.payload)))) return null;
  } catch {
    return null; // no key configured: nobody is signed in
  }
  return parseAuthPayload(Buffer.from(parts.payload, "base64url").toString("utf8"), nowMs);
}

/**
 * Establish the patient identity cookie after a verified magic link callback.
 * The cookie carries the patient_id, email_hash, and expiry, signed. No name, no PHI.
 */
export function writeAuthCookie(patientId: string, email: string): {
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax";
    path: string;
    maxAge: number;
  };
} {
  const emailHash = hashEmail(email);
  return {
    name: AUTH_COOKIE,
    value: signAuthCookieValue({ patientId, emailHash }, Date.now()),
    options: {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: AUTH_COOKIE_MAX_AGE_SEC,
    },
  };
}

export function clearAuthCookies() {
  return [
    { name: AUTH_COOKIE, options: { path: "/", maxAge: 0 } },
    { name: SESSION_COOKIE, options: { path: "/", maxAge: 0 } },
    { name: SESSION_TS_COOKIE, options: { path: "/", maxAge: 0 } },
  ];
}

/**
 * Resolve the patient_id for a verified email, creating the row if needed.
 * Email is stored only as a salted hash. No plaintext email persistence.
 */
export async function upsertPatientByEmail(email: string): Promise<{ patientId: string; created: boolean }> {
  const sb = getServiceClient();
  const emailHash = hashEmail(email);
  const { data: existing, error: selErr } = await sb
    .from("patients")
    .select("id")
    .eq("email_hash", emailHash)
    .maybeSingle();
  if (selErr) throw new Error("patient lookup failed");
  if (existing?.id) return { patientId: existing.id as string, created: false };

  const { data: inserted, error: insErr } = await sb
    .from("patients")
    .insert({ email_hash: emailHash })
    .select("id")
    .single();
  if (insErr || !inserted?.id) throw new Error("patient create failed");
  return { patientId: inserted.id as string, created: true };
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export const AUTH_COOKIE_NAME = AUTH_COOKIE;
