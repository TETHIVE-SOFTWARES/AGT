import { cookies } from "next/headers";
import { ADMIN_COOKIE, adminToken, safeEqual } from "@/lib/admin-auth";
import { deskSecret } from "@/lib/server/desk-password";

/** True only when this request carries a cookie signed with the current desk password. */
export async function deskAuthed() {
  const expected = await adminToken(await deskSecret());
  if (!expected) return false;
  const got = cookies().get(ADMIN_COOKIE)?.value || "";
  return safeEqual(got, expected);
}
