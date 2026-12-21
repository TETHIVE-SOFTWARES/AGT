import { NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import { query } from "@/lib/server/db";
import { ensureSchema } from "@/lib/server/schema";
import { renderEmail, sendMail, whatsappLink } from "@/lib/server/mail";
import { fail, requireDesk } from "@/lib/server/guard";
import { rateLimited, text, validEmail, validPhone } from "@/lib/server/validate";

export const dynamic = "force-dynamic";
// Room for SMTP after the reply; waitUntil keeps a Vercel function alive until the mail is sent.
export const maxDuration = 30;

// Resumes stop at 4 MB (kept small because they are stored in the database).
const MAX_RESUME = 4 * 1024 * 1024;
const RESUME_TYPES = /\.(pdf|doc|docx)$/i;

/** GET — desk only. Resume bytes are left out; fetch one with /api/applications?resume=<id>. */
export async function GET(request) {
  const denied = await requireDesk();
  if (denied) return denied;
  try {
    await ensureSchema();
    const resumeId = new URL(request.url).searchParams.get("resume");
    if (resumeId) {
      const { rows } = await query("select resume_name, resume_type, resume_data from applications where id = $1", [Number(resumeId) || 0]);
      if (!rows[0]?.resume_data) return NextResponse.json({ error: "Not found" }, { status: 404 });
      return new Response(rows[0].resume_data, {
        headers: {
          "Content-Type": rows[0].resume_type || "application/octet-stream",
          "Content-Disposition": `attachment; filename="${encodeURIComponent(rows[0].resume_name || "resume")}"`,
        },
      });
    }
    const { rows } = await query(
      "select id, name, email, phone, gender, dob, age, qualifications, employment, position, address, resume_name, emailed, created_at from applications order by created_at desc limit 500"
    );
    return NextResponse.json(rows);
  } catch (error) {
    return fail(error);
  }
}

/** POST — public, multipart/form-data with an optional "resume" file. */
/** Job applications go to their own inbox, separate from the sales enquiries (MAIL_TO). */
const CAREERS_MAIL = "info.agtcareers@gmail.com";
const careersInbox = () =>
  String(process.env.APPLICATION_NOTIFY_TO || CAREERS_MAIL)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export async function POST(request) {
  if (await rateLimited(request, "application")) {
    return NextResponse.json({ error: "Too many applications from this connection." }, { status: 429 });
  }
  try {
    const form = await request.formData();
    const field = (key, max) => text(form.get(key), max);
    const name = field("name", 120);
    const email = field("email", 200);
    const phone = field("phone", 20);
    const position = field("position", 160);
    if (!name) return NextResponse.json({ error: "Name is required." }, { status: 400 });
    if (!validEmail(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    if (!validPhone(phone)) return NextResponse.json({ error: "Enter a 10-digit mobile number." }, { status: 400 });
    if (!position) return NextResponse.json({ error: "Choose the role you are applying for." }, { status: 400 });

    let resume = null;
    const file = form.get("resume");
    if (file && typeof file !== "string" && file.size) {
      if (!RESUME_TYPES.test(file.name)) return NextResponse.json({ error: "Resume must be a PDF, DOC or DOCX." }, { status: 400 });
      if (file.size > MAX_RESUME) return NextResponse.json({ error: "Resume is larger than 4 MB." }, { status: 413 });
      resume = { name: file.name, type: file.type || "application/octet-stream", data: Buffer.from(await file.arrayBuffer()) };
    }

    const application = {
      name,
      email,
      phone,
      gender: field("gender", 20),
      dob: field("dob", 20),
      age: field("age", 4),
      qualifications: field("qualifications", 255),
      employment: field("employment", 255),
      position,
      address: field("address", 1000),
    };

    await ensureSchema();
    const { rows } = await query(
      `insert into applications (name, email, phone, gender, dob, age, qualifications, employment, position, address, resume_name, resume_type, resume_data)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id`,
      [
        name, email, phone, application.gender, application.dob, application.age, application.qualifications,
        application.employment, position, application.address, resume?.name || null, resume?.type || null, resume?.data || null,
      ]
    );
    const id = rows[0].id;

    // Reply once saved; the emails finish in the background.
    const notifyYard = sendMail({
      to: careersInbox(),
      subject: `New application: ${position} — ${name}`,
      replyTo: email,
      attachments: resume ? [{ filename: resume.name, content: resume.data, contentType: resume.type }] : undefined,
      ...renderEmail({
        preheader: `${name} applied for ${position}.`,
        kicker: `Job application #${id}`,
        title: `${name} applied for ${position}`,
        intro: resume ? "Their resume is attached to this email." : "No resume was attached.",
        sections: [
          {
            heading: "Applicant",
            rows: [
              ["Name", name],
              ["Email", email, "email"],
              ["Phone", phone, "phone"],
              ["Gender", application.gender],
              ["Date of birth", application.dob],
              ["Age", application.age],
              ["Address", application.address],
            ],
          },
          {
            heading: "Background",
            rows: [
              ["Role applied for", position],
              ["Qualifications", application.qualifications],
              ["Employment", application.employment],
              ["Resume", resume ? resume.name : "Not attached"],
            ],
          },
        ],
        actions: [
          { label: `Call ${name.split(" ")[0]}`, href: `tel:${phone.replace(/\D/g, "")}` },
          { label: "Reply by email", href: `mailto:${email}`, primary: false },
          { label: "WhatsApp", href: whatsappLink(phone), primary: false },
        ],
      }),
    }).then((emailed) => query("update applications set emailed = $2 where id = $1", [id, emailed]));

    const receipt = sendMail({
      to: email,
      replyTo: careersInbox()[0],
      subject: "We received your application — Ambika Global Traders",
      ...renderEmail({
        preheader: `We have your application for ${position}.`,
        kicker: "Application received",
        title: `Thank you, ${name.split(" ")[0]}.`,
        intro: `We have received your application for the ${position} role. The yard will be in touch if your profile fits.`,
        sections: [{ heading: "What you sent", rows: [["Role", position], ["Phone", phone], ["Resume", resume ? resume.name : ""]] }],
        note: "You do not need to send anything else. If you have questions, call us during yard hours.",
      }),
    });
    waitUntil(Promise.all([notifyYard, receipt]).catch((error) => console.error("[mail]", error)));

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
