import { NextResponse } from "next/server";
import { deskAuthed } from "@/lib/admin-session";

/** Returns a 401 response unless the request carries a valid yard-desk cookie. */
export async function requireDesk() {
  if (await deskAuthed()) return null;
  return NextResponse.json({ error: "Sign in to the yard desk first." }, { status: 401 });
}

export function fail(error, status = 500) {
  // Unreadable JSON / form bodies are the caller's mistake, not a server fault.
  if (error instanceof SyntaxError || error?.name === "TypeError" && /FormData|body/i.test(error.message)) {
    return NextResponse.json({ error: "The request body could not be read." }, { status: 400 });
  }
  console.error("[api]", error);
  return NextResponse.json({ error: status === 500 ? "Something went wrong on the server." : error.message }, { status });
}
