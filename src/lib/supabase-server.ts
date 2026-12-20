import "server-only";

import { createNeonClient, type SupabaseClient } from "@/lib/neon-server";

export type { SupabaseClient };

let cached: SupabaseClient | null = null;

/**
 * Server-side Neon Postgres client. Must only be used in server-side code
 * that has already authenticated the caller. Never expose to clients.
 */
export function getServiceClient(): SupabaseClient {
  if (cached) return cached;
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }
  cached = createNeonClient();
  return cached;
}

/**
 * Per-request server client. CareIQ enforces patient/clinic authorization in
 * its API routes and session layer before calling into the database.
 */
export function getUserClient(_accessToken: string): SupabaseClient {
  return getServiceClient();
}
