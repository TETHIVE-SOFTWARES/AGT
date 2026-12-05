import { query } from "@/lib/server/db";
import { ensureSchema } from "@/lib/server/schema";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_request, { params }) {
  if (!UUID.test(params.id)) return new Response("Not found", { status: 404 });
  await ensureSchema();
  const { rows } = await query("select content_type, data from uploads where id = $1", [params.id]);
  if (!rows[0]) return new Response("Not found", { status: 404 });
  return new Response(rows[0].data, {
    headers: {
      "Content-Type": rows[0].content_type,
      // An upload's id never points at different bytes, so browsers AND the Vercel CDN
      // (s-maxage) can keep it forever — the function and database are hit once per photo.
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      // Keep an uploaded SVG from running script if it is opened directly.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
