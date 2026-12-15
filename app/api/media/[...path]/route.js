import { query } from "@/lib/server/db";

export const dynamic = "force-dynamic";
// Videos are streamed, so a slow phone connection needs more than the default.
export const maxDuration = 60;

/**
 * Serves the pictures and videos stored in the "media" table (see scripts/sync-media.mjs).
 * next.config.mjs rewrites /img, /brands, /careers and /video here, so pages keep their paths.
 *
 * Small files go out in one piece. Large ones (the videos) are streamed in 1 MB slices
 * and honour Range requests, which Safari and iPhones require before they will play a video.
 * ETag + Cache-Control let the browser and Vercel's CDN keep a copy, so the database is
 * only asked once per file per deploy.
 */
const FOLDERS = new Set(["img", "brands", "careers", "video"]);
const SLICE = 1024 * 1024;
const WHOLE_FILE_LIMIT = 3 * 1024 * 1024;

const notFound = () => new Response("Not found", { status: 404 });

function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header || "");
  if (!match || (match[1] === "" && match[2] === "")) return null;
  let start;
  let end;
  if (match[1] === "") {
    start = Math.max(0, size - Number(match[2]));
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  return start <= end && start < size ? { start, end } : "bad";
}

function slices(key, start, end) {
  let next = start;
  return new ReadableStream({
    async pull(controller) {
      if (next > end) return controller.close();
      const length = Math.min(SLICE, end - next + 1);
      const { rows } = await query("select substring(data from $2 for $3) as chunk from media where path = $1", [
        key,
        next + 1,
        length,
      ]);
      if (!rows[0]) return controller.error(new Error("media row disappeared"));
      controller.enqueue(new Uint8Array(rows[0].chunk));
      next += length;
    },
  });
}

async function respond(request, { params }, head) {
  const parts = params.path || [];
  if (!FOLDERS.has(parts[0]) || parts.some((part) => !part || part === "." || part === "..")) return notFound();
  const key = parts.map(decodeURIComponent).join("/");

  let meta;
  try {
    ({ rows: [meta] } = await query("select content_type, size, hash from media where path = $1", [key]));
  } catch (error) {
    console.error("[media]", error.message);
    return new Response("Media is unavailable.", { status: 503 });
  }
  if (!meta) return notFound();

  const etag = `"${meta.hash.slice(0, 32)}"`;
  const headers = {
    "Content-Type": meta.content_type,
    "Accept-Ranges": "bytes",
    ETag: etag,
    "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    "X-Content-Type-Options": "nosniff",
  };
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });

  const range = parseRange(request.headers.get("range"), meta.size);
  if (range === "bad") {
    return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${meta.size}` } });
  }
  const start = range ? range.start : 0;
  const end = range ? range.end : meta.size - 1;
  const status = range ? 206 : 200;
  headers["Content-Length"] = String(end - start + 1);
  if (range) headers["Content-Range"] = `bytes ${start}-${end}/${meta.size}`;
  if (head) return new Response(null, { status, headers });

  if (!range && meta.size <= WHOLE_FILE_LIMIT) {
    const { rows } = await query("select data from media where path = $1", [key]);
    if (!rows[0]) return notFound();
    return new Response(rows[0].data, { status, headers });
  }
  return new Response(slices(key, start, end), { status, headers });
}

export const GET = (request, context) => respond(request, context, false);
export const HEAD = (request, context) => respond(request, context, true);
