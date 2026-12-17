import crypto from "node:crypto";
import { query } from "./db";
import { ensureSchema } from "./schema";

/**
 * The desk password lives in the database (meta table) as a salted scrypt hash, so it can be
 * reset by email. Until a password has been saved there, ADMIN_PASSWORD from the environment
 * still works — that is how the very first login happens.
 *
 * Lock-out escape hatch: delete the row  `delete from meta where key = 'desk-password'`
 * and the env ADMIN_PASSWORD works again.
 */
const PASSWORD_KEY = "desk-password";
const RESET_KEY = "desk-reset";
const RESET_LIFETIME_MS = 30 * 60 * 1000;
const RESET_COOLDOWN_MS = 60 * 1000;
export const MIN_PASSWORD_LENGTH = 8;

async function getMeta(key) {
  await ensureSchema();
  const { rows } = await query("select value from meta where key = $1", [key]);
  return rows[0]?.value ?? null;
}

async function setMeta(key, value) {
  await ensureSchema();
  await query(
    "insert into meta (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value",
    [key, value]
  );
}

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

function equalHex(a, b) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function checkPassword(password, stored) {
  const [scheme, salt, hash] = String(stored).split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  return equalHex(crypto.scryptSync(password, salt, 64).toString("hex"), hash);
}

/** The value the desk cookie is signed with. It changes when the password changes, ending old sessions. */
export async function deskSecret() {
  try {
    const stored = await getMeta(PASSWORD_KEY);
    if (stored) return stored;
  } catch (error) {
    console.error("[desk] could not read the saved password:", error.message);
  }
  return process.env.ADMIN_PASSWORD || "";
}

export async function verifyDeskPassword(password) {
  if (!password) return false;
  let stored = null;
  try {
    stored = await getMeta(PASSWORD_KEY);
  } catch (error) {
    console.error("[desk] could not read the saved password:", error.message);
  }
  if (stored) return checkPassword(password, stored);
  const fromEnv = process.env.ADMIN_PASSWORD || "";
  if (!fromEnv || password.length !== fromEnv.length) return false;
  return crypto.timingSafeEqual(Buffer.from(password), Buffer.from(fromEnv));
}

export async function saveDeskPassword(password) {
  await setMeta(PASSWORD_KEY, hashPassword(password));
}

/** A fresh single-use link token, or null if one was requested less than a minute ago. */
export async function createResetToken() {
  const raw = await getMeta(RESET_KEY);
  let previous = null;
  try {
    previous = raw ? JSON.parse(raw) : null;
  } catch {}
  if (previous && Date.now() - previous.at < RESET_COOLDOWN_MS) return null;
  const token = crypto.randomBytes(32).toString("hex");
  await setMeta(RESET_KEY, JSON.stringify({ hash: sha256(token), at: Date.now(), exp: Date.now() + RESET_LIFETIME_MS }));
  return token;
}

export async function resetTokenValid(token) {
  if (!/^[a-f0-9]{64}$/.test(String(token || ""))) return false;
  const raw = await getMeta(RESET_KEY);
  if (!raw) return false;
  try {
    const saved = JSON.parse(raw);
    return Date.now() < saved.exp && equalHex(sha256(token), saved.hash);
  } catch {
    return false;
  }
}

export async function burnResetToken() {
  await ensureSchema();
  await query("delete from meta where key = $1", [RESET_KEY]);
}
