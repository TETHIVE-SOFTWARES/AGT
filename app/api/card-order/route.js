import { NextResponse } from "next/server";
import { getCardOrders, saveCardOrder } from "@/lib/server/repo";
import { fail, requireDesk } from "@/lib/server/guard";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getCardOrders());
  } catch (error) {
    return fail(error);
  }
}

/** PUT { scope: "all" | <categoryId>, keys: [cardId, ...] } — desk only. */
export async function PUT(request) {
  const denied = await requireDesk();
  if (denied) return denied;
  try {
    const body = await request.json();
    const saved = await saveCardOrder(body?.scope, body?.keys);
    if (!saved) return NextResponse.json({ error: "Missing scope" }, { status: 400 });
    return NextResponse.json(saved);
  } catch (error) {
    return fail(error);
  }
}
