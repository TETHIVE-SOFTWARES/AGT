import { NextResponse } from "next/server";
import { setCatalogueOrder } from "@/lib/server/repo";
import { fail, requireDesk } from "@/lib/server/guard";

export const dynamic = "force-dynamic";

export async function PUT(request) {
  const denied = await requireDesk();
  if (denied) return denied;
  try {
    const body = await request.json();
    await setCatalogueOrder(body?.items, typeof body?.scope === "string" ? body.scope : "all");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
