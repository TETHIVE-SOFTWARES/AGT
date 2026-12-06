import { NextResponse } from "next/server";
import { COLLECTIONS, createRecord, listRecords } from "@/lib/server/repo";
import { fail, requireDesk } from "@/lib/server/guard";

export const dynamic = "force-dynamic";

const unknown = () => NextResponse.json({ error: "Not found" }, { status: 404 });

export async function GET(_request, { params }) {
  if (!COLLECTIONS[params.collection]) return unknown();
  try {
    return NextResponse.json(await listRecords(params.collection));
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request, { params }) {
  if (!COLLECTIONS[params.collection]) return unknown();
  const denied = await requireDesk();
  if (denied) return denied;
  try {
    const body = await request.json();
    return NextResponse.json(await createRecord(params.collection, body), { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
