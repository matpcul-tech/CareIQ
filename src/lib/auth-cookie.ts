/**
 * The patient sign-in cookie (sov_auth), signed.
 *
 * It used to be plain base64 JSON: anyone who knew a patient id could write
 * one and read that patient's records. The value is now
 * `v2.<payload>.<signature>`, with the expiry inside the payload, and a value
 * that does not verify is no session at all.
 *
 * Web Crypto and Node both sign the same bytes, so the edge middleware and the
 * server read one format. No imports here that the edge runtime does not have.
 */

export const AUTH_COOKIE_VERSION = "v2";
/** The key is shared with encryption, so the message names its purpose. */
export function authSigningInput(payload: string): string {
  return `sov_auth.${AUTH_COOKIE_VERSION}:${payload}`;
}

export interface AuthIdentity {
  patientId: string;
  emailHash: string;
}

export interface AuthPayload extends AuthIdentity {
  /** Unix ms. The browser drops the cookie too, but the server does not rely on that. */
  exp: number;
}

export function splitAuthCookie(value: string): { payload: string; sig: string } | null {
  const parts = value.split(".");
  if (parts.length !== 3 || parts[0] !== AUTH_COOKIE_VERSION || !parts[1] || !/^[0-9a-f]{64}$/.test(parts[2])) return null;
  return { payload: parts[1], sig: parts[2] };
}

export function parseAuthPayload(json: string, nowMs: number): AuthIdentity | null {
  try {
    const p = JSON.parse(json) as Partial<AuthPayload>;
    if (typeof p.patientId !== "string" || !p.patientId || typeof p.exp !== "number" || p.exp <= nowMs) return null;
    return { patientId: p.patientId, emailHash: typeof p.emailHash === "string" ? p.emailHash : "" };
  } catch {
    return null;
  }
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) return null;
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

/** For the middleware. True only for a cookie this server signed that has not expired. */
export async function verifyAuthCookieEdge(value: string, encryptionKeyHex: string, nowMs: number): Promise<boolean> {
  const parts = splitAuthCookie(value);
  const key = hexToBytes(encryptionKeyHex);
  if (!parts || !key) return false;
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey("raw", key as unknown as ArrayBuffer, { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const sig = hexToBytes(parts.sig);
  if (!sig) return false;
  const ok = await crypto.subtle.verify("HMAC", k, sig as unknown as ArrayBuffer, enc.encode(authSigningInput(parts.payload)));
  if (!ok) return false;
  try {
    const b64 = parts.payload.replace(/-/g, "+").replace(/_/g, "/");
    return parseAuthPayload(atob(b64), nowMs) !== null;
  } catch {
    return false;
  }
}
