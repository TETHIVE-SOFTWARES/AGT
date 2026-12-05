import { NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import { query } from "@/lib/server/db";
import { ensureSchema } from "@/lib/server/schema";
import { notifyList, renderEmail, sendMail, whatsappLink } from "@/lib/server/mail";
import { fail, requireDesk } from "@/lib/server/guard";
import { rateLimited, text, validEmail, validPhone } from "@/lib/server/validate";

export const dynamic = "force-dynamic";
// Room for SMTP after the reply; waitUntil keeps the function alive for it on Vercel.
export const maxDuration = 30;

/** GET — desk only. Newest enquiries first. */
export async function GET() {
  const denied = await requireDesk();
  if (denied) return denied;
  try {
    await ensureSchema();
    const { rows } = await query("select * from enquiries order by created_at desc limit 500");
    return NextResponse.json(rows);
  } catch (error) {
    return fail(error);
  }
}

/** POST — public. Saves the enquiry, then emails the yard (and the visitor, if they left an email). */
export async function POST(request) {
  if (await rateLimited(request, "enquiry")) {
    return NextResponse.json({ error: "Too many enquiries from this connection. Please call us instead." }, { status: 429 });
  }
  try {
    const body = await request.json();
    const name = text(body.name, 120);
    const phone = text(body.phone, 20);
    const email = text(body.email, 200);
    if (!name) return NextResponse.json({ error: "Name is required." }, { status: 400 });
    if (!validPhone(phone)) return NextResponse.json({ error: "Enter a 10-digit mobile number." }, { status: 400 });
    if (email && !validEmail(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });

    const products = Array.isArray(body.products) ? body.products.map((item) => text(item, 300)).slice(0, 50) : [];
    const service = text(body.service, 1000) || products.join(", ");
    const enquiry = {
      name,
      phone,
      email,
      service,
      products,
      town: text(body.town, 120),
      message: text(body.message, 4000),
      preferred: text(body.preferred, 40),
      channel: body.channel === "whatsapp" ? "whatsapp" : "form",
    };
    const details = body.materialDetails && typeof body.materialDetails === "object" ? body.materialDetails : {};

    await ensureSchema();
    const { rows } = await query(
      `insert into enquiries (name, phone, email, service, products, town, message, preferred, channel, details)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`,
      [name, phone, email, service, JSON.stringify(products), enquiry.town, enquiry.message, enquiry.preferred, enquiry.channel, JSON.stringify(details)]
    );
    const id = rows[0].id;

    // Reply as soon as the enquiry is saved; the two emails finish in the background
    // (SMTP can take several seconds). waitUntil stops Vercel freezing the function early.
    const lookingFor = products.length ? products : service ? [service] : [];
    const notifyYard = sendMail({
      to: notifyList("ENQUIRY_NOTIFY_TO"),
      subject: `New enquiry: ${service || "General"} — ${name}`,
      replyTo: email || undefined,
      ...renderEmail({
        preheader: `${name} (${phone}) enquired about ${service || "building materials"}.`,
        kicker: `Website enquiry #${id}`,
        title: `New enquiry from ${name}`,
        intro:
          enquiry.channel === "whatsapp"
            ? "This customer was also sent to WhatsApp with the same details."
            : "Submitted through the enquiry form on the website.",
        sections: [
          {
            heading: "Customer",
            rows: [
              ["Name", name],
              ["Phone", phone, "phone"],
              ["Email", email, "email"],
              ["Delivery town", enquiry.town],
              ["Preferred reply", enquiry.preferred],
            ],
          },
          {
            heading: "Enquiry",
            rows: [
              ["Looking for", lookingFor],
              ["Message", enquiry.message, "quote"],
            ],
          },
        ],
        actions: [
          { label: `Call ${name.split(" ")[0]}`, href: `tel:${phone.replace(/\D/g, "")}` },
          { label: "Reply on WhatsApp", href: whatsappLink(phone), primary: false },
        ],
      }),
    }).then((emailed) => query("update enquiries set emailed = $2 where id = $1", [id, emailed]));
    const receipt = email
      ? sendMail({
        to: email,
        subject: "We received your enquiry — Ambika Global Traders",
        ...renderEmail({
          preheader: "Thank you — our yard team will get back to you shortly.",
          kicker: "Enquiry received",
          title: `Thank you, ${name.split(" ")[0]}.`,
          intro: "We have your enquiry and our yard team will get back to you shortly, usually the same day.",
          sections: [
            {
              heading: "Your enquiry",
              rows: [
                ["Looking for", lookingFor],
                ["Delivery town", enquiry.town],
                ["Message", enquiry.message, "quote"],
              ],
            },
          ],
          actions: [{ label: "Call the yard: +91 63858 01701", href: "tel:+916385801701" }],
          note: "Need it sooner? Call us during yard hours and quote your name and phone number.",
        }),
      })
      : Promise.resolve();
    waitUntil(Promise.all([notifyYard, receipt]).catch((error) => console.error("[mail]", error)));

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
