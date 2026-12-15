import { query } from "./db";

/**
 * Tables are created on first use (CREATE TABLE IF NOT EXISTS), so there is no
 * separate migration step. To add a new managed list later (brands, gallery,
 * testimonials...), add its name to CONTENT_TABLES in collections.js — it gets
 * a table of the same shape automatically.
 */
export const CONTENT_TABLES = ["events", "jobs", "products", "enquiry_materials", "home_slides"];

const STATEMENTS = [
  `create table if not exists meta (
     key text primary key,
     value text not null
   )`,
  ...CONTENT_TABLES.map(
    (table) => `create table if not exists ${table} (
       id text primary key,
       slug text,
       position integer not null default 0,
       data jsonb not null,
       created_at timestamptz not null default now(),
       updated_at timestamptz not null default now()
     )`
  ),
  ...CONTENT_TABLES.map(
    (table) => `create unique index if not exists ${table}_slug_key on ${table} (slug) where slug is not null`
  ),
  `create table if not exists enquiries (
     id bigserial primary key,
     name text not null,
     phone text not null,
     email text not null default '',
     service text not null default '',
     products jsonb not null default '[]',
     town text not null default '',
     message text not null default '',
     preferred text not null default '',
     channel text not null default 'form',
     details jsonb not null default '{}',
     emailed boolean not null default false,
     created_at timestamptz not null default now()
   )`,
  `create table if not exists applications (
     id bigserial primary key,
     name text not null,
     email text not null,
     phone text not null,
     gender text not null default '',
     dob text not null default '',
     age text not null default '',
     qualifications text not null default '',
     employment text not null default '',
     position text not null default '',
     address text not null default '',
     resume_name text,
     resume_type text,
     resume_data bytea,
     emailed boolean not null default false,
     created_at timestamptz not null default now()
   )`,
  `create table if not exists rate_hits (
     key text not null,
     at timestamptz not null default now()
   )`,
  `create index if not exists rate_hits_key_at on rate_hits (key, at)`,
  `create table if not exists uploads (
     id uuid primary key default gen_random_uuid(),
     content_type text not null,
     data bytea not null,
     created_at timestamptz not null default now()
   )`,
];

let ready = null;

/**
 * Runs once per server instance. Everything here is idempotent (IF NOT EXISTS,
 * ON CONFLICT DO NOTHING), so two instances starting together cannot corrupt
 * anything — no session lock needed, which keeps it safe behind a connection pooler.
 * Cost on a cold start: one query to create tables, one to see what is seeded.
 */
async function setup() {
  await query(STATEMENTS.join(";\n"));
  const { seedAll } = await import("./seed");
  await seedAll();
}

export function ensureSchema() {
  if (!ready) {
    ready = setup()
      .catch(async (error) => {
        // Two cold instances can race on CREATE TABLE; one retry settles it.
        await new Promise((resolve) => setTimeout(resolve, 300));
        return setup().catch(() => {
          throw error;
        });
      })
      .catch((error) => {
        ready = null;
        throw error;
      });
  }
  return ready;
}
