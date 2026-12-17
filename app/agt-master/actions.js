"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, adminToken } from "@/lib/admin-auth";
import {
  MIN_PASSWORD_LENGTH,
  burnResetToken,
  createResetToken,
  deskSecret,
  resetTokenValid,
  saveDeskPassword,
  verifyDeskPassword,
} from "@/lib/server/desk-password";
import { notifyList, renderEmail, sendMail } from "@/lib/server/mail";

const COOKIE = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};

export async function loginAdmin(_prev, formData) {
  const password = String(formData.get("password") || "");
  const secret = await deskSecret();
  if (!secret) return { error: "The desk password is not set on the live site yet." };
  if (!(await verifyDeskPassword(password))) return { error: "That password is not right." };

  cookies().set(ADMIN_COOKIE, await adminToken(secret), COOKIE);
  redirect("/agt-master");
}

export async function logoutAdmin() {
  cookies().set(ADMIN_COOKIE, "", { ...COOKIE, maxAge: 0 });
  redirect("/agt-master/login");
}

function siteOrigin() {
  const configured = (process.env.SITE_URL || "").replace(/\/$/, "");
  if (configured) return configured;
  const h = headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const maskEmail = (email) => email.replace(/^(.).*(@.*)$/, "$1•••$2");

/** Emails a 30-minute, single-use reset link to the yard inbox. */
export async function requestReset() {
  const to = notifyList("DESK_RESET_TO");
  try {
    const token = await createResetToken();
    if (!token) return { error: "A reset link was just sent. Wait a minute before asking for another." };
    const link = `${siteOrigin()}/agt-master/reset?token=${token}`;
    const { html, text } = renderEmail({
      preheader: "Reset the yard desk password",
      kicker: "Yard desk",
      title: "Reset the desk password",
      intro: "Someone asked to reset the yard desk password. The link below works once and expires in 30 minutes. If this was not you, ignore this email — the current password stays as it is.",
      actions: [{ label: "Choose a new password", href: link, primary: true }],
      note: link,
    });
    const sent = await sendMail({ to, subject: "Reset the yard desk password", html, text });
    if (!sent) return { error: "The email could not be sent. Check the mail settings and try again." };
  } catch (error) {
    console.error("[desk] reset request failed:", error);
    return { error: "Something went wrong. Try again in a moment." };
  }
  return { done: `A reset link was emailed to ${to.map(maskEmail).join(", ")}. It works once and expires in 30 minutes.` };
}

export async function resetPassword(_prev, formData) {
  const token = String(formData.get("token") || "");
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  if (password.length < MIN_PASSWORD_LENGTH) return { error: `Use at least ${MIN_PASSWORD_LENGTH} characters.` };
  if (password !== confirm) return { error: "The two passwords do not match." };
  if (!(await resetTokenValid(token))) return { error: "This reset link has expired or was already used. Ask for a new one." };

  await saveDeskPassword(password);
  await burnResetToken();
  cookies().set(ADMIN_COOKIE, "", { ...COOKIE, maxAge: 0 });
  redirect("/agt-master/login?reset=1");
}
