// Runs supabase/setup.sql in PGlite (Postgres compiled to WebAssembly), so the access rules
// are tested by the same database engine that enforces them, with no server or account.
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import path from "node:path";

// The parts of Supabase that setup.sql relies on, reduced to what the rules use.
const SUPABASE_STUBS = `
  create role anon nologin;
  create role authenticated nologin;

  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, phone text);
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
  $$;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(auth.jwt() ->> 'sub', '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated;

  create schema storage;
  create table storage.buckets (
    id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;

  create schema cron;
  create function cron.schedule(text, text, text) returns bigint language sql as 'select 1::bigint';

  grant usage on schema public to anon, authenticated;
`;

export interface Session {
  id: string;
  email: string;
}

export const createDatabase = async () => {
  const db = new PGlite();
  await db.exec(SUPABASE_STUBS);
  const setup = readFileSync(path.resolve(__dirname, "../../supabase/setup.sql"), "utf8");
  // pg_cron is a server extension that does not exist here; cron.schedule is stubbed above.
  await db.exec(setup.replace("create extension if not exists pg_cron;", ""));
  return db;
};

const become = async (tx: Transaction, session: Session | null) => {
  const claims = session ? { sub: session.id, email: session.email } : {};
  await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
  await tx.exec(`set local role ${session ? "authenticated" : "anon"}`);
};

/** Creates the Supabase user behind a demo phone number and links it to its profile. */
export const signIn = async (db: PGlite, phone: string): Promise<Session> => {
  const email = `${phone}@demo.orderlyhub.app`;
  const { rows } = await db.query<{ id: string }>("insert into auth.users (email) values ($1) returning id", [email]);
  const session = { id: rows[0].id, email };

  await db.transaction(async (tx) => {
    await become(tx, session);
    await tx.query("select * from public.claim_profile()");
  });

  return session;
};

/** Runs statements as a signed-in user (or a visitor) and then undoes them. */
export const actingAs = async <T>(
  db: PGlite,
  session: Session | null,
  work: (tx: Transaction) => Promise<T>,
): Promise<T> => {
  let result!: T;

  await db.transaction(async (tx) => {
    await become(tx, session);
    result = await work(tx);
    await tx.rollback();
  });

  return result;
};
