/**
 * Copies every picture and video in media/ into PostgreSQL (table "media").
 * Runs before `npm run dev` and `npm run build`, so a deploy always ships the
 * pictures that are in the repo. Only files whose content changed are uploaded,
 * and rows for files that were deleted are removed.
 *
 *   node scripts/sync-media.mjs        (needs DATABASE_URL; reads .env.local too)
 *   SKIP_MEDIA_SYNC=1 ...              skip it
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const MEDIA = path.join(root, "media");
const TYPES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

if (process.env.SKIP_MEDIA_SYNC) {
  console.log("[media] skipped (SKIP_MEDIA_SYNC)");
  process.exit(0);
}

// Same files Next reads, without overriding anything already set in the environment.
for (const name of [".env.local", ".env"]) {
  const file = path.join(root, name);
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
}

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("[media] DATABASE_URL is not set, so the pictures cannot be loaded into the database.");
  process.exit(1);
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (TYPES[path.extname(entry.name).toLowerCase()]) out.push(full);
  }
  return out;
}

const files = walk(MEDIA).map((full) => {
  const data = fs.readFileSync(full);
  return {
    key: path.relative(MEDIA, full).split(path.sep).join("/"),
    type: TYPES[path.extname(full).toLowerCase()],
    hash: createHash("sha256").update(data).digest("hex"),
    data,
  };
});

const client = new pg.Client({
  connectionString: url,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
});
await client.connect();
try {
  await client.query(`create table if not exists media (
    path text primary key,
    content_type text not null,
    size integer not null,
    hash text not null,
    data bytea not null,
    updated_at timestamptz not null default now()
  )`);
  const { rows } = await client.query("select path, hash from media");
  const stored = new Map(rows.map((row) => [row.path, row.hash]));
  let added = 0;
  let changed = 0;
  for (const file of files) {
    if (stored.get(file.key) === file.hash) continue;
    await client.query(
      `insert into media (path, content_type, size, hash, data) values ($1, $2, $3, $4, $5)
       on conflict (path) do update
         set content_type = excluded.content_type, size = excluded.size, hash = excluded.hash,
             data = excluded.data, updated_at = now()`,
      [file.key, file.type, file.data.length, file.hash, file.data]
    );
    if (stored.has(file.key)) changed += 1;
    else added += 1;
  }
  const keep = new Set(files.map((file) => file.key));
  const gone = rows.map((row) => row.path).filter((key) => !keep.has(key));
  if (gone.length) await client.query("delete from media where path = any($1::text[])", [gone]);
  const total = files.reduce((sum, file) => sum + file.data.length, 0);
  console.log(
    `[media] ${files.length} files (${(total / 1024 / 1024).toFixed(1)} MB) in the database: ${added} added, ${changed} updated, ${gone.length} removed`
  );
} finally {
  await client.end();
}
