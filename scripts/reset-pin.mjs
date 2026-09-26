// Sets a new 4-digit PIN for one person (e.g. if she forgets hers).
// Usage: npm run db:reset-pin -- <riya|meera|kavita> <4-digit PIN>
// Uses the same "scrypt$salt$hash" format as src/lib/server/pin.ts.
import { randomBytes, scryptSync } from "node:crypto";
import pg from "pg";

const [person, pin] = process.argv.slice(2);
if (!["riya", "meera", "kavita"].includes(person) || !/^\d{4}$/.test(pin ?? "")) {
  console.error("Usage: npm run db:reset-pin -- <riya|meera|kavita> <4-digit PIN>");
  process.exit(1);
}

const salt = randomBytes(16);
const pinHash = `scrypt$${salt.toString("hex")}$${scryptSync(pin, salt, 32).toString("hex")}`;

const client = new pg.Client({
  connectionString: (process.env.POSTGRES_URL_NON_POOLING ?? "").replace(/[?&]sslmode=[^&]*/, ""),
  ssl: { rejectUnauthorized: false },
});
await client.connect();
const { rowCount } = await client.query(
  "update public.preferences set pin_hash = $1, failed_pin_attempts = 0, locked_until = null where person = $2",
  [pinHash, person],
);
await client.end();
console.log(rowCount ? `✓ PIN updated for ${person}` : `No saved answers for ${person} yet, so there's no PIN to reset.`);
