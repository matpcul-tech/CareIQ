import { readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import { assertLocalDatabaseUrl } from "./isolation";

export function simDatabaseUrl(): string {
  return process.env.SIM_DATABASE_URL || "postgres://sim:sim@127.0.0.1:5432/careiq_sim";
}

export async function withPool<T>(fn: (pool: pg.Pool) => Promise<T>): Promise<T> {
  const url = simDatabaseUrl();
  assertLocalDatabaseUrl(url);
  const pool = new pg.Pool({ connectionString: url });
  try {
    return await fn(pool);
  } finally {
    await pool.end();
  }
}

export async function applySchema(pool: pg.Pool): Promise<void> {
  const sql = await readFile(path.join(process.cwd(), "simulation/schema.sql"), "utf8");
  await pool.query(sql);
}

export async function getMeta<T>(pool: pg.Pool, key: string): Promise<T | null> {
  const res = await pool.query("select value from public.sim_meta where key = $1", [key]);
  return res.rows[0] ? (res.rows[0].value as T) : null;
}

export async function setMeta(pool: pg.Pool, key: string, value: unknown): Promise<void> {
  await pool.query(
    `insert into public.sim_meta(key, value) values ($1, $2::jsonb)
     on conflict (key) do update set value = excluded.value`,
    [key, JSON.stringify(value)],
  );
}
