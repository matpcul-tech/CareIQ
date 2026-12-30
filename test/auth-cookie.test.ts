import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";

process.env.ENCRYPTION_KEY = "00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff";

import { verifyAuthCookieEdge } from "../src/lib/auth-cookie";
import { middleware } from "../src/middleware";
import { readAuthCookieValue, signAuthCookieValue, writeAuthCookie } from "../src/lib/session";

const KEY = process.env.ENCRYPTION_KEY;
const NOW = Date.UTC(2027, 0, 2);
const WEEK = 7 * 24 * 60 * 60 * 1000;
const who = { patientId: "8e4c1c1e-0000-4000-8000-000000000001", emailHash: "abc" };
/** What the cookie was before: anyone could write this. */
const forged = (patientId: string) => Buffer.from(JSON.stringify({ patientId, emailHash: "x" })).toString("base64url");

test("a signed cookie reads back, in the server and in the middleware", async () => {
  const v = signAuthCookieValue(who, NOW);
  assert.deepEqual(readAuthCookieValue(v, NOW + 1000), who);
  assert.equal(await verifyAuthCookieEdge(v, KEY, NOW + 1000), true);
});

test("a cookie nobody signed is no session", async () => {
  const p = Buffer.from(JSON.stringify({ ...who, exp: NOW + WEEK })).toString("base64url");
  for (const v of ["", forged(who.patientId), `v2.${p}.`, `v2.${p}.${"0".repeat(64)}`, `v1.${p}.${"0".repeat(64)}`, "v2..", "a.b.c"]) {
    assert.equal(readAuthCookieValue(v, NOW), null, v);
    assert.equal(await verifyAuthCookieEdge(v, KEY, NOW), false, v);
  }
});

test("changing the patient, or the key, breaks the signature", async () => {
  const [ver, , sig] = signAuthCookieValue(who, NOW).split(".");
  const other = Buffer.from(JSON.stringify({ patientId: "someone-else", emailHash: "abc", exp: NOW + WEEK })).toString("base64url");
  assert.equal(readAuthCookieValue(`${ver}.${other}.${sig}`, NOW), null);
  assert.equal(await verifyAuthCookieEdge(`${ver}.${other}.${sig}`, KEY, NOW), false);
  assert.equal(await verifyAuthCookieEdge(signAuthCookieValue(who, NOW), "ff".repeat(32), NOW), false);
  assert.equal(await verifyAuthCookieEdge(signAuthCookieValue(who, NOW), "", NOW), false);
});

test("the server ends a session after 7 days even if the browser keeps the cookie", async () => {
  const v = signAuthCookieValue(who, NOW);
  assert.ok(readAuthCookieValue(v, NOW + WEEK - 1));
  assert.equal(readAuthCookieValue(v, NOW + WEEK), null);
  assert.equal(await verifyAuthCookieEdge(v, KEY, NOW + WEEK), false);
});

test("middleware: a forged cookie gets 401 from the API, the sign-in form for pages, and is cleared", async () => {
  const go = (path: string, cookie: string) => middleware(new NextRequest(`http://localhost${path}`, { headers: { cookie: `sov_auth=${cookie}` } }));
  const bad = forged(who.patientId);
  assert.equal((await go("/api/meds/list", bad)).status, 401);
  const page = await go("/dashboard", bad);
  assert.equal(new URL(page.headers.get("location") || "").pathname, "/onboard");
  assert.match(page.headers.get("set-cookie") || "", /sov_auth=;/);
  const form = await go("/onboard", bad);
  assert.equal(form.headers.get("location"), null, "no redirect loop");
  assert.match(form.headers.get("set-cookie") || "", /sov_auth=;/);
  const good = writeAuthCookie(who.patientId, "a@example.com").value;
  assert.equal((await go("/api/meds/list", good)).status, 200);
  assert.equal(new URL((await go("/onboard", good)).headers.get("location") || "").pathname, "/dashboard");
});
