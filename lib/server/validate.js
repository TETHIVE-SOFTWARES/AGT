import { query } from "./db";
import { ensureSchema } from "./schema";

const PHONE = /^(?:\+?91[\s-]?)?[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validPhone = (value) => PHONE.test(String(value || "").replace(/[\s()-]/g, ""));
export const validEmail = (value) => EMAIL.test(String(value || "").trim());

export const text = (value, max = 2000) => String(value ?? "").trim().slice(0, max);

/**
 * Rate limit kept in PostgreSQL so it holds across every serverless instance:
 * `limit` hits per `windowMs` per client IP. Fails open if the database call fails.
 */
export async function rateLimited(request, scope, limit = 20, windowMs = 60 * 60 * 1000) {
  const ip = (request.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  const key = `${scope}:${ip}`;
  try {
    await ensureSchema();
    const { rows } = await query(
      `with hit as (insert into rate_hits (key) values ($1))
       select count(*)::int as n from rate_hits where key = $1 and at > now() - ($2 || ' milliseconds')::interval`,
      [key, String(windowMs)]
    );
    if (Math.random() < 0.02) await query("delete from rate_hits where at < now() - interval '1 day'");
    // The CTE insert is not visible to the same statement's select, so add this hit.
    return rows[0].n + 1 > limit;
  } catch (error) {
    console.error("[rate-limit]", error.message);
    return false;
  }
}
