import { Pool } from "pg";

/**
 * One pooled PostgreSQL connection per server process.
 * Set DATABASE_URL, e.g. postgres://user:pass@localhost:5432/agt
 * On Vercel use the provider's POOLED connection string and DATABASE_SSL=true.
 */
const globalForPg = globalThis;

function createPool() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Add it to .env.local (see .env.example).");
  return new Pool({
    connectionString: url,
    // Serverless: every function instance has its own pool, so keep it tiny and let
    // the database's pooled URL (e.g. Neon "-pooler") do the sharing.
    max: Number(process.env.DB_POOL_MAX) || (process.env.VERCEL ? 2 : 10),
    idleTimeoutMillis: 10000,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  });
}

export function pool() {
  if (!globalForPg.__agtPool) globalForPg.__agtPool = createPool();
  return globalForPg.__agtPool;
}

export function query(text, params) {
  return pool().query(text, params);
}
