// A throwaway Postgres (PGlite) with the real migration applied and just enough
// of Supabase's auth schema and roles for the access rules to run.
import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const migrations = new URL('../supabase/migrations/', import.meta.url);

export async function createDb() {
  const db = await PGlite.create();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, password text, banned boolean default false);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
  `);
  for (const file of fs.readdirSync(migrations).sort()) {
    await db.exec(fs.readFileSync(new URL(file, migrations), 'utf8'));
  }
  return db;
}

// Runs a query exactly as Supabase would for this role and signed-in user.
export function runAs(db, role, uid, sql, params) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.uid', $1, true)`, [uid ?? '']);
    await tx.exec(`set local role ${role}`);
    return tx.query(sql, params);
  });
}
