import "server-only";

/** Thrown when the app isn't configured yet, so routes can show a friendly message. */
export class NotConfiguredError extends Error {}

function required(names: string[]): string {
  for (const name of names) {
    const value = process.env[name];
    if (value) return value;
  }
  throw new NotConfiguredError(`Missing environment variable: ${names.join(" or ")}`);
}

export const env = {
  // Accept the names the Vercel ↔ Supabase integration sets, as well as our own.
  supabaseUrl: () => required(["SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"]),
  supabaseSecretKey: () => required(["SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY"]),
  sessionSecret: () => required(["SESSION_SECRET"]),
};
