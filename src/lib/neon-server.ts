import { Pool } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import crypto from "crypto";

let _pool: Pool | null = null;

export function getNeonPool(): Pool {
  if (!_pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not configured");
    }
    _pool = new Pool({ connectionString });
  }
  return _pool;
}

export async function sqlQuery<T = Record<string, any>>(
  text: string,
  params: unknown[] = [],
): Promise<{ rows: T[]; rowCount: number }> {
  const res = await getNeonPool().query(text, params);
  return { rows: res.rows as T[], rowCount: res.rowCount ?? res.rows.length };
}

function getAuthSecret(): string {
  const secret =
    process.env.AUTH_SECRET ||
    process.env.CSRF_SECRET ||
    process.env.ENCRYPTION_KEY;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET environment variable (at least 16 chars) is required.");
    }
    return "dev-only-insecure-careiq-auth-secret-change-me";
  }
  return secret;
}

function b64uEncode(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64uDecode(str: string): Buffer {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  return Buffer.from(str.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64");
}

export function mintMagicToken(email: string, type = "magiclink", ttlSec = 1800): string {
  const now = Math.floor(Date.now() / 1000);
  const payload = b64uEncode(
    Buffer.from(
      JSON.stringify({
        email: email.trim().toLowerCase(),
        type,
        iat: now,
        exp: now + ttlSec,
      }),
    ),
  );
  const sig = b64uEncode(
    crypto.createHmac("sha256", getAuthSecret()).update(payload).digest(),
  );
  return `${payload}.${sig}`;
}

export function verifyMagicToken(token: string): { email: string; type: string } | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  try {
    const expected = b64uEncode(
      crypto.createHmac("sha256", getAuthSecret()).update(payload).digest(),
    );
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(b64uDecode(payload).toString("utf8")) as {
      email?: string;
      type?: string;
      exp?: number;
    };
    if (!parsed.email || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return { email: parsed.email.toLowerCase(), type: parsed.type || "magiclink" };
  } catch {
    return null;
  }
}

async function ensureAuthUser(email: string): Promise<{
  id: string;
  email: string;
  user_metadata: Record<string, unknown>;
  app_metadata: Record<string, unknown>;
}> {
  const cleanEmail = email.trim().toLowerCase();
  const existing = await sqlQuery<{
    id: string;
    email: string;
    raw_user_meta_data: Record<string, unknown> | null;
    raw_app_meta_data: Record<string, unknown> | null;
  }>(
    "SELECT id, email, raw_user_meta_data, raw_app_meta_data FROM auth.users WHERE lower(email) = $1 LIMIT 1",
    [cleanEmail],
  );
  if (existing.rows[0]) {
    const u = existing.rows[0];
    await sqlQuery("UPDATE auth.users SET last_sign_in_at = now(), updated_at = now() WHERE id = $1", [u.id]);
    return {
      id: u.id,
      email: u.email,
      user_metadata: u.raw_user_meta_data || {},
      app_metadata: u.raw_app_meta_data || {},
    };
  }
  const newId = crypto.randomUUID();
  await sqlQuery(
    `INSERT INTO auth.users (id, aud, role, email, email_confirmed_at, confirmed_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
     VALUES ($1, 'authenticated', 'authenticated', $2, now(), now(), now(), '{"provider":"email","providers":["email"]}'::jsonb, $3::jsonb, now(), now())`,
    [newId, cleanEmail, JSON.stringify({ email: cleanEmail })],
  );
  await sqlQuery(
    `INSERT INTO auth.identities (id, user_id, provider_id, provider, email, identity_data, last_sign_in_at, created_at, updated_at)
     VALUES ($1, $2, $3, 'email', $4, $5::jsonb, now(), now(), now())
     ON CONFLICT DO NOTHING`,
    [crypto.randomUUID(), newId, newId, cleanEmail, JSON.stringify({ sub: newId, email: cleanEmail })],
  );
  return {
    id: newId,
    email: cleanEmail,
    user_metadata: { email: cleanEmail },
    app_metadata: { provider: "email", providers: ["email"] },
  };
}

const IDENT_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
function qIdent(name: string): string {
  if (!IDENT_RE.test(name)) throw new Error(`Invalid SQL identifier: ${name}`);
  return `"${name}"`;
}

function parseCols(cols?: string): string {
  if (!cols || cols.trim() === "*") return "*";
  return cols
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean)
    .map((c) => (c === "*" ? "*" : qIdent(c)))
    .join(", ");
}

type Filter =
  | { kind: "op"; col: string; op: string; val: unknown }
  | { kind: "in"; col: string; vals: unknown[] }
  | { kind: "is"; col: string; val: null | boolean };

export interface NeonQueryError {
  message: string;
  code?: string;
  details?: string;
  hint?: string;
  name?: string;
}

export interface NeonQueryResult<T = any[]> {
  data: T;
  error: NeonQueryError | null;
  count?: number | null;
}

class CareIqQueryBuilder<T = any[]> {
  private table: string;
  private mode: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private selectCols = "*";
  private returnSelect = false;
  private payload: Record<string, unknown> | Record<string, unknown>[] | null = null;
  private onConflictCol: string | null = null;
  private ignoreDuplicates = false;
  private filters: Filter[] = [];
  private orders: Array<{ col: string; ascending: boolean }> = [];
  private limitVal: number | null = null;
  private singleMode: "none" | "single" | "maybeSingle" = "none";

  constructor(table: string) {
    this.table = table;
  }

  select(columns = "*") {
    if (this.mode !== "select") this.returnSelect = true;
    this.selectCols = columns;
    return this;
  }

  insert(values: any) {
    this.mode = "insert";
    this.payload = values;
    return this;
  }

  update(values: any) {
    this.mode = "update";
    this.payload = values;
    return this;
  }

  upsert(
    values: any,
    opts?: { onConflict?: string; ignoreDuplicates?: boolean },
  ) {
    this.mode = "upsert";
    this.payload = values;
    this.onConflictCol = opts?.onConflict || null;
    this.ignoreDuplicates = Boolean(opts?.ignoreDuplicates);
    return this;
  }

  delete() {
    this.mode = "delete";
    return this;
  }

  eq(col: string, val: unknown) { this.filters.push({ kind: "op", col, op: "=", val }); return this; }
  neq(col: string, val: unknown) { this.filters.push({ kind: "op", col, op: "!=", val }); return this; }
  gt(col: string, val: unknown) { this.filters.push({ kind: "op", col, op: ">", val }); return this; }
  gte(col: string, val: unknown) { this.filters.push({ kind: "op", col, op: ">=", val }); return this; }
  lt(col: string, val: unknown) { this.filters.push({ kind: "op", col, op: "<", val }); return this; }
  lte(col: string, val: unknown) { this.filters.push({ kind: "op", col, op: "<=", val }); return this; }
  ilike(col: string, val: string) { this.filters.push({ kind: "op", col, op: "ILIKE", val }); return this; }
  like(col: string, val: string) { this.filters.push({ kind: "op", col, op: "LIKE", val }); return this; }
  in(col: string, vals: unknown[]) { this.filters.push({ kind: "in", col, vals }); return this; }
  is(col: string, val: null | boolean) { this.filters.push({ kind: "is", col, val }); return this; }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push({ col, ascending: opts?.ascending !== false });
    return this;
  }

  limit(n: number) { this.limitVal = n; return this; }
  single() { this.singleMode = "single"; return this as unknown as CareIqQueryBuilder<any>; }
  maybeSingle() { this.singleMode = "maybeSingle"; return this as unknown as CareIqQueryBuilder<any>; }
  returns<T = any>() { return this as any; }

  private buildWhere(params: unknown[]): string {
    const clauses: string[] = [];
    for (const f of this.filters) {
      const col = qIdent(f.col);
      if (f.kind === "op") {
        params.push(f.val);
        clauses.push(`${col} ${f.op} $${params.length}`);
      } else if (f.kind === "in") {
        if (!f.vals.length) {
          clauses.push("FALSE");
        } else {
          const ph = f.vals.map((v) => { params.push(v); return `$${params.length}`; }).join(", ");
          clauses.push(`${col} IN (${ph})`);
        }
      } else if (f.kind === "is") {
        clauses.push(f.val === null ? `${col} IS NULL` : `${col} IS ${f.val ? "TRUE" : "FALSE"}`);
      }
    }
    return clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  }

  async execute(): Promise<NeonQueryResult<T>> {
    try {
      const qTable = `"public".${qIdent(this.table)}`;
      const params: unknown[] = [];

      if (this.mode === "select") {
        const whereSql = this.buildWhere(params);
        const orderSql = this.orders.length
          ? `ORDER BY ${this.orders.map((o) => `${qIdent(o.col)} ${o.ascending ? "ASC" : "DESC"}`).join(", ")}`
          : "";
        const limitSql = this.limitVal !== null ? `LIMIT ${Math.max(0, Math.floor(this.limitVal))}` : "";
        const res = await sqlQuery(`SELECT ${parseCols(this.selectCols)} FROM ${qTable} ${whereSql} ${orderSql} ${limitSql}`, params);
        return this.formatResult(res.rows);
      }

      if (this.mode === "insert" || this.mode === "upsert") {
        const rows = Array.isArray(this.payload) ? this.payload : [this.payload || {}];
        const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
        const qCols = cols.map((c) => qIdent(c)).join(", ");
        const tuples = rows.map((r) => {
          const ph = cols.map((c) => {
            const v = r[c];
            params.push(v === undefined ? null : v);
            return `$${params.length}`;
          });
          return `(${ph.join(", ")})`;
        });
        let conflictSql = "";
        if (this.mode === "upsert") {
          const target = this.onConflictCol
            ? `(${this.onConflictCol.split(",").map((c) => qIdent(c.trim())).join(", ")})`
            : "";
          if (this.ignoreDuplicates) {
            conflictSql = `ON CONFLICT ${target} DO NOTHING`;
          } else if (target) {
            const conflictSet = new Set((this.onConflictCol || "").split(",").map((c) => c.trim()));
            const updateCols = cols.filter((c) => !conflictSet.has(c));
            conflictSql = updateCols.length
              ? `ON CONFLICT ${target} DO UPDATE SET ${updateCols.map((c) => `${qIdent(c)} = EXCLUDED.${qIdent(c)}`).join(", ")}`
              : `ON CONFLICT ${target} DO NOTHING`;
          }
        }
        const retSql = this.returnSelect ? `RETURNING ${parseCols(this.selectCols)}` : "";
        const res = await sqlQuery(`INSERT INTO ${qTable} (${qCols}) VALUES ${tuples.join(", ")} ${conflictSql} ${retSql}`, params);
        return this.returnSelect ? this.formatResult(res.rows) : { data: null as unknown as T, error: null };
      }

      if (this.mode === "update") {
        const obj = (this.payload || {}) as Record<string, unknown>;
        const setParts = Object.entries(obj).map(([k, v]) => {
          params.push(v);
          return `${qIdent(k)} = $${params.length}`;
        });
        const whereSql = this.buildWhere(params);
        const retSql = this.returnSelect ? `RETURNING ${parseCols(this.selectCols)}` : "";
        const res = await sqlQuery(`UPDATE ${qTable} SET ${setParts.join(", ")} ${whereSql} ${retSql}`, params);
        return this.returnSelect ? this.formatResult(res.rows) : { data: null as unknown as T, error: null };
      }

      if (this.mode === "delete") {
        const whereSql = this.buildWhere(params);
        const retSql = this.returnSelect ? `RETURNING ${parseCols(this.selectCols)}` : "";
        const res = await sqlQuery(`DELETE FROM ${qTable} ${whereSql} ${retSql}`, params);
        return this.returnSelect ? this.formatResult(res.rows) : { data: null as unknown as T, error: null };
      }

      return { data: null as unknown as T, error: { message: "Unsupported query mode" } };
    } catch (err: any) {
      return {
        data: null as unknown as T,
        error: {
          message: err?.message || "Database error",
          code: err?.code,
          details: err?.detail,
          hint: err?.hint,
        },
      };
    }
  }

  private formatResult(rows: any[]): NeonQueryResult<T> {
    if (this.singleMode === "single") {
      if (rows.length === 0) return { data: null as unknown as T, error: { message: "Row not found", code: "PGRST116" } };
      return { data: rows[0] as T, error: null };
    }
    if (this.singleMode === "maybeSingle") {
      return { data: (rows[0] ?? null) as T, error: null };
    }
    return { data: rows as unknown as T, error: null };
  }

  then<TResult1 = NeonQueryResult<T>, TResult2 = never>(
    onfulfilled?: ((value: NeonQueryResult<T>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

function createStorageBucket(bucket: string) {
  return {
    async upload(
      path: string,
      fileBody: Buffer | Uint8Array | ArrayBuffer | Blob | string,
      opts?: { contentType?: string; upsert?: boolean },
    ) {
      try {
        let buf: Buffer;
        if (Buffer.isBuffer(fileBody)) buf = fileBody;
        else if (fileBody instanceof Uint8Array) buf = Buffer.from(fileBody);
        else if (fileBody instanceof ArrayBuffer) buf = Buffer.from(new Uint8Array(fileBody));
        else if (typeof fileBody === "string") buf = Buffer.from(fileBody);
        else buf = Buffer.from(await fileBody.arrayBuffer());

        const cleanPath = path.replace(/^\/+/, "");
        const contentType = opts?.contentType || "application/octet-stream";
        const conflictSql = opts?.upsert
          ? "ON CONFLICT (bucket_id, object_path) DO UPDATE SET content_type = EXCLUDED.content_type, content = EXCLUDED.content, size_bytes = EXCLUDED.size_bytes, updated_at = now()"
          : "";
        await sqlQuery(
          `INSERT INTO public.app_storage_objects (bucket_id, object_path, content_type, content, size_bytes, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, now(), now()) ${conflictSql}`,
          [bucket, cleanPath, contentType, buf, buf.length],
        );
        return { data: { path: cleanPath, id: cleanPath, fullPath: `${bucket}/${cleanPath}` }, error: null };
      } catch (err: any) {
        return { data: null, error: { message: err?.message || "Storage upload failed" } };
      }
    },
    async download(path: string) {
      try {
        const cleanPath = path.replace(/^\/+/, "");
        const { rows } = await sqlQuery<{ content: Buffer; content_type: string }>(
          "SELECT content, content_type FROM public.app_storage_objects WHERE bucket_id = $1 AND object_path = $2 LIMIT 1",
          [bucket, cleanPath],
        );
        if (!rows[0]) return { data: null, error: { message: "Object not found" } };
        const blob = new Blob([new Uint8Array(rows[0].content)], {
          type: rows[0].content_type || "application/octet-stream",
        });
        return { data: blob, error: null };
      } catch (err: any) {
        return { data: null, error: { message: err?.message || "Storage download failed" } };
      }
    },
    async remove(paths: string[]) {
      try {
        const cleaned = paths.map((p) => p.replace(/^\/+/, ""));
        if (cleaned.length > 0) {
          await sqlQuery(
            "DELETE FROM public.app_storage_objects WHERE bucket_id = $1 AND object_path = ANY($2::text[])",
            [bucket, cleaned],
          );
        }
        return { data: cleaned.map((name) => ({ name })), error: null };
      } catch (err: any) {
        return { data: null, error: { message: err?.message || "Storage remove failed" } };
      }
    },
    async list(prefix = "") {
      try {
        const cleanPrefix = prefix.replace(/^\/+/, "").replace(/\/+$/, "");
        const likePattern = cleanPrefix ? `${cleanPrefix}/%` : "%";
        const { rows } = await sqlQuery<{ object_path: string; size_bytes: number; created_at: string }>(
          "SELECT object_path, size_bytes, created_at FROM public.app_storage_objects WHERE bucket_id = $1 AND object_path LIKE $2 ORDER BY created_at DESC",
          [bucket, likePattern],
        );
        return {
          data: rows.map((r) => ({
            name: cleanPrefix ? r.object_path.slice(cleanPrefix.length + 1) : r.object_path,
            id: r.object_path,
            created_at: r.created_at,
            metadata: { size: r.size_bytes },
          })),
          error: null,
        };
      } catch (err: any) {
        return { data: null, error: { message: err?.message || "Storage list failed" } };
      }
    },
  };
}

export async function sendMagicLinkViaResend(email: string, link: string, subject = "Your CareIQ sign-in link"): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  const from = process.env.RESEND_FROM_EMAIL || "CareIQ <noreply@sovereignhealthcareos.com>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [email],
      subject,
      html: `<p>Click the link below to sign in to CareIQ (valid for 30 minutes):</p><p><a href="${link}">Sign in to CareIQ</a></p><p>If you did not request this link, you can ignore this email.</p>`,
    }),
  });
  return res.ok;
}

export function createNeonClient() {
  return {
    from(table: string) {
      return new CareIqQueryBuilder(table);
    },
    storage: {
      from(bucket: string) {
        return createStorageBucket(bucket);
      },
    },
    auth: {
      async signInWithOtp({
        email,
        options,
      }: {
        email: string;
        options?: { emailRedirectTo?: string; shouldCreateUser?: boolean };
      }) {
        try {
          const cleanEmail = email.trim().toLowerCase();
          if (options?.shouldCreateUser === false) {
            const exists = await sqlQuery("SELECT id FROM auth.users WHERE lower(email) = $1 LIMIT 1", [cleanEmail]);
            if (exists.rows.length === 0) {
              return { data: { user: null, session: null }, error: { message: "Signups not allowed for otp" } };
            }
          } else {
            await ensureAuthUser(cleanEmail);
          }
          const tokenHash = mintMagicToken(cleanEmail, "magiclink");
          const baseRedirect = options?.emailRedirectTo || `${process.env.NEXT_PUBLIC_SITE_URL || "https://care-iq-os.vercel.app"}/auth/callback`;
          const sep = baseRedirect.includes("?") ? "&" : "?";
          const link = `${baseRedirect}${sep}token_hash=${encodeURIComponent(tokenHash)}&type=magiclink`;
          const sent = await sendMagicLinkViaResend(cleanEmail, link);
          if (!sent) {
            return { data: { user: null, session: null }, error: { message: "Email delivery is not configured (RESEND_API_KEY)" } };
          }
          return { data: { user: null, session: null }, error: null };
        } catch (err: any) {
          return { data: { user: null, session: null }, error: { message: err?.message || "OTP error" } };
        }
      },
      async verifyOtp({ token_hash, type }: { token_hash: string; type?: string }) {
        const verified = verifyMagicToken(token_hash);
        if (!verified) {
          return { data: { user: null, session: null }, error: { message: "Invalid or expired link", name: "AuthApiError" } };
        }
        const user = await ensureAuthUser(verified.email);
        return { data: { user, session: { user } }, error: null };
      },
      async exchangeCodeForSession(code: string) {
        const verified = verifyMagicToken(code);
        if (!verified) {
          return { data: { user: null, session: null }, error: { message: "Invalid or expired code", name: "AuthApiError" } };
        }
        const user = await ensureAuthUser(verified.email);
        return { data: { user, session: { user } }, error: null };
      },
      async signInWithPassword({ email, password }: { email: string; password: string }) {
        const cleanEmail = email.trim().toLowerCase();
        const { rows } = await sqlQuery<{ id: string; email: string; encrypted_password: string | null }>(
          "SELECT id, email, encrypted_password FROM auth.users WHERE lower(email) = $1 LIMIT 1",
          [cleanEmail],
        );
        if (!rows[0] || !rows[0].encrypted_password) {
          return { data: { user: null, session: null }, error: { message: "Invalid login credentials" } };
        }
        const ok = await bcrypt.compare(password, rows[0].encrypted_password);
        if (!ok) return { data: { user: null, session: null }, error: { message: "Invalid login credentials" } };
        return { data: { user: { id: rows[0].id, email: rows[0].email }, session: null }, error: null };
      },
      admin: {
        async getUserById(userId: string) {
          const { rows } = await sqlQuery<{
            id: string;
            email: string;
            raw_user_meta_data: Record<string, unknown> | null;
            raw_app_meta_data: Record<string, unknown> | null;
          }>(
            "SELECT id, email, raw_user_meta_data, raw_app_meta_data FROM auth.users WHERE id = $1 LIMIT 1",
            [userId],
          );
          if (!rows[0]) return { data: { user: null }, error: { message: "User not found" } };
          return {
            data: {
              user: {
                id: rows[0].id,
                email: rows[0].email,
                user_metadata: rows[0].raw_user_meta_data || {},
                app_metadata: rows[0].raw_app_meta_data || {},
              },
            },
            error: null,
          };
        },
        async generateLink(params: { type: "invite" | "magiclink"; email: string; options?: { redirectTo?: string } }) {
          try {
            const user = await ensureAuthUser(params.email);
            const hashed_token = mintMagicToken(user.email, params.type);
            return {
              data: {
                user,
                properties: {
                  hashed_token,
                  verification_type: params.type,
                },
              },
              error: null,
            };
          } catch (err: any) {
            return { data: null, error: { message: err?.message || "Failed to generate link" } };
          }
        },
        async inviteUserByEmail(email: string, options: { redirectTo: string }) {
          try {
            const user = await ensureAuthUser(email);
            const tokenHash = mintMagicToken(user.email, "invite");
            const sep = options.redirectTo.includes("?") ? "&" : "?";
            const link = `${options.redirectTo}${sep}token_hash=${encodeURIComponent(tokenHash)}&type=invite`;
            const sent = await sendMagicLinkViaResend(user.email, link, "Your CareIQ clinic invitation");
            return sent ? { error: null } : { error: { message: "RESEND_API_KEY not configured" } };
          } catch (err: any) {
            return { error: { message: err?.message || "Invite failed" } };
          }
        },
      },
    },
  };
}

export type SupabaseClient = ReturnType<typeof createNeonClient>;
