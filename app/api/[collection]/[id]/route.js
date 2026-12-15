import { NextResponse } from "next/server";
import { COLLECTIONS, deleteRecord, getRecord, updateRecord } from "@/lib/server/repo";
import { fail, requireDesk } from "@/lib/server/guard";

export const dynamic = "force-dynamic";

const unknown = () => NextResponse.json({ error: "Not found" }, { status: 404 });

export async function GET(_request, { params }) {
  if (!COLLECTIONS[params.collection]) return unknown();
  try {
    const record = await getRecord(params.collection, params.id);
    return record ? NextResponse.json(record) : unknown();
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request, { params }) {
  if (!COLLECTIONS[params.collection]) return unknown();
  const denied = await requireDesk();
  if (denied) return denied;
  try {
    const record = await updateRecord(params.collection, params.id, await request.json());
    return record ? NextResponse.json(record) : unknown();
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(_request, { params }) {
  if (!COLLECTIONS[params.collection]) return unknown();
  const denied = await requireDesk();
  if (denied) return denied;
  try {
    return (await deleteRecord(params.collection, params.id)) ? NextResponse.json({ ok: true }) : unknown();
  } catch (error) {
    return fail(error);
  }
}
