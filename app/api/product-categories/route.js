import { NextResponse } from "next/server";
import { getCategories, saveCategories } from "@/lib/server/repo";
import { fail, requireDesk } from "@/lib/server/guard";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getCategories());
  } catch (error) {
    return fail(error);
  }
}

export async function PUT(request) {
  const denied = await requireDesk();
  if (denied) return denied;
  try {
    const saved = await saveCategories(await request.json());
    if (!saved) return NextResponse.json({ error: "Keep at least one category." }, { status: 400 });
    return NextResponse.json(saved);
  } catch (error) {
    return fail(error);
  }
}
