import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { ensureSchema } from "@/lib/server/schema";
import { fail, requireDesk } from "@/lib/server/guard";

export const dynamic = "force-dynamic";

// Vercel caps a request body at ~4.5 MB. The admin shrinks photos in the browser first.
const MAX_BYTES = 4 * 1024 * 1024;

/** POST multipart "file" -> { url }. Desk only. Stored in PostgreSQL, served from /api/uploads/<id>. */
export async function POST(request) {
  const denied = await requireDesk();
  if (denied) return denied;
  try {
    const file = (await request.formData()).get("file");
    if (!file || typeof file === "string") return NextResponse.json({ error: "Attach an image." }, { status: 400 });
    if (!String(file.type).startsWith("image/")) return NextResponse.json({ error: "Only images can be uploaded." }, { status: 400 });
    if (file.size > MAX_BYTES) return NextResponse.json({ error: "Image is still larger than 4 MB after shrinking. Try a smaller photo." }, { status: 413 });
    await ensureSchema();
    const { rows } = await query("insert into uploads (content_type, data) values ($1, $2) returning id", [
      file.type,
      Buffer.from(await file.arrayBuffer()),
    ]);
    return NextResponse.json({ url: `/api/uploads/${rows[0].id}` }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
