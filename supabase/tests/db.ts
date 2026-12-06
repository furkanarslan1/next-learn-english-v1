// Test database: every migration (and the seed) loaded into an in-memory
// Postgres (PGlite), with just enough of Supabase's auth schema to run the
// functions as a signed-in user.

import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "..");

/** Loads every migration, or only those before `until` (e.g. "20261108002000"). */
export async function createDb(until?: string) {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}', email text, email_confirmed_at timestamptz default now(), created_at timestamptz default now());
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    -- Supabase's defaults: the API roles get table access, RLS and grants narrow it.
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);
  for (const file of readdirSync(join(ROOT, "migrations")).sort()) {
    if (until && file >= until) break;
    // The phrasal verb decks (1200) use words from the seed.
    if (file.startsWith("20261108001200")) await db.exec(readFileSync(join(ROOT, "seed.sql"), "utf8"));
    await db.exec(`begin; ${readFileSync(join(ROOT, "migrations", file), "utf8")} commit;`);
  }
  return db;
}

/** Runs one migration file (by version prefix) on an existing test database. */
export async function migrate(db: Db, version: string) {
  const file = readdirSync(join(ROOT, "migrations")).find((f) => f.startsWith(version));
  if (!file) throw new Error(`no migration ${version}`);
  await db.exec(`begin; ${readFileSync(join(ROOT, "migrations", file), "utf8")} commit;`);
}

export type Db = Awaited<ReturnType<typeof createDb>>;

let users = 0;

/** A new user (profile made by the signup trigger) with a nickname. */
export async function createUser(db: Db, plan: "free" | "pro" | "gold" = "free", expires: string | null = null) {
  users += 1;
  const id = `00000000-0000-0000-0000-${String(users).padStart(12, "0")}`;
  await db.query("insert into auth.users (id, email) values ($1, $2)", [id, `user${users}@example.test`]);
  await db.query("update public.profiles set username = $1, plan = $2, plan_expires_at = $3 where id = $4", [
    `user_${users}`,
    plan,
    expires,
    id,
  ]);
  return { id, username: `user_${users}` };
}

/**
 * Runs SQL as that user through the API role (RLS and grants apply).
 * Resolves to the first row, or rejects with the database's error message.
 */
export async function as<T = Record<string, unknown>>(db: Db, userId: string, sql: string, params: unknown[] = []) {
  await db.exec(`select set_config('request.jwt.claim.sub', '${userId}', false); set role authenticated;`);
  try {
    return (await db.query<T>(sql, params)).rows[0];
  } finally {
    await db.exec("reset role");
  }
}

/** Runs SQL as the owner (setup and checks). */
export async function one<T = Record<string, unknown>>(db: Db, sql: string, params: unknown[] = []) {
  return (await db.query<T>(sql, params)).rows[0];
}
