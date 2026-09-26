import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";

const REQUEST_TIMEOUT_MS = 5000;

let client: SupabaseClient | undefined;

/**
 * Server-only Supabase client using the secret key. Never import this
 * from a client component — `server-only` makes that a build error.
 */
export function db(): SupabaseClient {
  client ??= createClient(env.supabaseUrl(), env.supabaseSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
    // No automatic retries: if Supabase is down we'd rather show a friendly
    // message quickly than keep someone waiting through several attempts.
    db: { retry: false },
    global: {
      // Fail fast instead of hanging if Supabase is slow.
      fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }),
    },
  });
  return client;
}
