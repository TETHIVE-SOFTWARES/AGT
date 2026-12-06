import nodemailer from "nodemailer";

/**
 * Plain SMTP via nodemailer — no vendor SDK. Configure with SMTP_* in .env.local.
 * With no SMTP_HOST set, mail is printed to the server console so local dev
 * never needs credentials.
 */

let transport = null;

function getTransport() {
  if (transport) return transport;
  const host = process.env.SMTP_HOST;
  // A login with no password can never authenticate; fall back to console mail.
  if (!host || (process.env.SMTP_USER && !process.env.SMTP_PASS)) return null;
  const port = Number(process.env.SMTP_PORT || 587);
  transport = nodemailer.createTransport({
    pool: false, // fresh connection per send: idle pooled connections get closed by the provider
    host,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || "" } : undefined,
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });
  return transport;
}

export const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/* ------------------------------------------------------------------ */
/*  Email template — table layout + inline CSS, so it renders the same  */
/*  in Gmail, Outlook and Apple Mail. Brand: steel blue on warm paper.  */
/* ------------------------------------------------------------------ */

const C = {
  steel: "#032B74",
  steelSoft: "#EAF0FA",
  ink: "#0F1319",
  muted: "#5B6470",
  line: "#E5E1D8",
  paper: "#F6F4F0",
  white: "#FFFFFF",
};
const FONT = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const BRAND = {
  name: "Ambika Global Traders",
  tagline: "Building material supplier",
  address: "8/105/3, Balamore Road, Erachakulam, Kanyakumari district 629901",
  phone: "+91 63858 01701",
  hours: "8:00 AM – 8:00 PM, Monday to Saturday",
  site: (process.env.SITE_URL || "").replace(/\/$/, ""),
};

const digits = (value) => String(value || "").replace(/\D/g, "");

/** wa.me link for a customer's number; assumes India for a bare 10-digit mobile. */
export function whatsappLink(phone) {
  const d = digits(phone);
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}`;
}

function renderRow([label, value, kind], last) {
  const border = last ? "" : `border-bottom:1px solid ${C.line};`;
  let content;
  if (Array.isArray(value)) {
    content = value
      .map((item) => `<div style="padding:2px 0;color:${C.ink}">&bull;&nbsp; ${esc(item)}</div>`)
      .join("");
  } else if (kind === "quote") {
    content = `<div style="background:${C.paper};border-left:3px solid ${C.steel};padding:12px 14px;color:${C.ink};white-space:pre-wrap;border-radius:0 6px 6px 0">${esc(value)}</div>`;
  } else if (kind === "email") {
    content = `<a href="mailto:${esc(value)}" style="color:${C.steel};text-decoration:none;font-weight:600">${esc(value)}</a>`;
  } else if (kind === "phone") {
    content = `<a href="tel:${esc(digits(value))}" style="color:${C.steel};text-decoration:none;font-weight:600">${esc(value)}</a>`;
  } else {
    content = `<span style="color:${C.ink};white-space:pre-wrap">${esc(value)}</span>`;
  }
  return `<tr>
    <td valign="top" width="34%" style="padding:12px 16px 12px 0;${border}font-family:${FONT};font-size:12px;line-height:18px;letter-spacing:.08em;text-transform:uppercase;color:${C.muted}">${esc(label)}</td>
    <td valign="top" style="padding:12px 0;${border}font-family:${FONT};font-size:15px;line-height:22px">${content}</td>
  </tr>`;
}

function renderSection(section) {
  const rows = section.rows.filter(([, value]) =>
    Array.isArray(value) ? value.length : value !== undefined && value !== null && String(value).trim() !== ""
  );
  if (!rows.length) return "";
  return `<tr><td style="padding:0 40px 8px">
    ${
      section.heading
        ? `<div style="font-family:${FONT};font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${C.steel};padding:22px 0 4px;border-bottom:2px solid ${C.steel}">${esc(section.heading)}</div>`
        : ""
    }
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
      ${rows.map((row, i) => renderRow(row, i === rows.length - 1)).join("")}
    </table>
  </td></tr>`;
}

function renderButton(action) {
  const primary = action.primary !== false;
  return `<td style="padding:0 10px 10px 0">
    <a href="${esc(action.href)}" style="display:inline-block;font-family:${FONT};font-size:14px;font-weight:700;letter-spacing:.02em;text-decoration:none;padding:13px 22px;border-radius:8px;${
      primary ? `background:${C.steel};color:${C.white};border:1px solid ${C.steel}` : `background:${C.white};color:${C.steel};border:1px solid ${C.steel}`
    }">${esc(action.label)}</a>
  </td>`;
}

/**
 * @param {object} o
 * @param {string} o.preheader   Preview text shown beside the subject in the inbox
 * @param {string} o.kicker      Small label above the title
 * @param {string} o.title
 * @param {string} [o.intro]
 * @param {{heading?: string, rows: Array<[string, string|string[], ("quote"|"email"|"phone")?]>}[]} o.sections
 * @param {{label: string, href: string, primary?: boolean}[]} [o.actions]
 * @param {string} [o.note]      Closing paragraph
 * @returns {{html: string, text: string}}
 */
export function renderEmail({ preheader = "", kicker = "", title, intro = "", sections = [], actions = [], note = "" }) {
  const logo = BRAND.site
    ? `<img src="${esc(BRAND.site)}/brands/agt-logo.png" alt="" height="44" style="display:block;border:0;height:44px;width:auto" />`
    : "";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${C.paper};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper}"><tr><td align="center" style="padding:28px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${C.white};border-radius:14px;overflow:hidden;border:1px solid ${C.line}">
    <tr><td style="background:${C.steel};padding:26px 40px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        ${logo ? `<td width="52" valign="middle" style="padding-right:14px">${logo}</td>` : ""}
        <td valign="middle" style="font-family:${FONT}">
          <div style="font-size:18px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:${C.white}">${esc(BRAND.name)}</div>
          <div style="font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#A9BEE6;padding-top:3px">${esc(BRAND.tagline)}</div>
        </td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:36px 40px 14px;font-family:${FONT}">
      ${kicker ? `<div style="font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:${C.steel};padding-bottom:10px">${esc(kicker)}</div>` : ""}
      <div style="font-size:26px;line-height:32px;font-weight:800;color:${C.ink};letter-spacing:-.01em">${esc(title)}</div>
      ${intro ? `<div style="font-size:16px;line-height:25px;color:${C.muted};padding-top:12px">${esc(intro)}</div>` : ""}
    </td></tr>
    ${sections.map(renderSection).join("")}
    ${
      actions.length
        ? `<tr><td style="padding:22px 40px 6px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>${actions.map(renderButton).join("")}</tr></table></td></tr>`
        : ""
    }
    ${note ? `<tr><td style="padding:14px 40px 6px;font-family:${FONT};font-size:15px;line-height:24px;color:${C.muted}">${esc(note)}</td></tr>` : ""}
    <tr><td style="padding:30px 40px 0"><div style="border-top:1px solid ${C.line}"></div></td></tr>
    <tr><td style="padding:20px 40px 32px;font-family:${FONT};font-size:13px;line-height:21px;color:${C.muted}">
      <strong style="color:${C.ink}">${esc(BRAND.name)}</strong><br>
      ${esc(BRAND.address)}<br>
      <a href="tel:${esc(digits(BRAND.phone))}" style="color:${C.steel};text-decoration:none">${esc(BRAND.phone)}</a> &nbsp;&middot;&nbsp; ${esc(BRAND.hours)}
    </td></tr>
  </table>
  <div style="font-family:${FONT};font-size:12px;line-height:18px;color:#8A919B;padding:16px 0 0;max-width:600px">This message was sent automatically from the ${esc(BRAND.name)} website.</div>
</td></tr></table>
</body></html>`;

  const lines = [title, "", intro];
  for (const section of sections) {
    if (section.heading) lines.push("", section.heading.toUpperCase());
    for (const [label, value] of section.rows) {
      if (Array.isArray(value)) {
        if (value.length) lines.push(`${label}:`, ...value.map((item) => `  - ${item}`));
      } else if (value !== undefined && value !== null && String(value).trim()) {
        lines.push(`${label}: ${value}`);
      }
    }
  }
  if (actions.length) lines.push("", ...actions.map((a) => `${a.label}: ${a.href}`));
  if (note) lines.push("", note);
  lines.push("", "--", BRAND.name, BRAND.address, `${BRAND.phone} · ${BRAND.hours}`);
  return { html, text: lines.filter((line, i) => !(line === "" && lines[i - 1] === "")).join("\n") };
}

/**
 * Returns true when the mail was handed to SMTP. Failures are logged and
 * swallowed: the visitor's submission is already saved, so a mail outage must
 * not turn into an error on their screen.
 */
export async function sendMail({ to, subject, html, text: plain, replyTo, attachments }) {
  const recipients = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (!recipients.length) return false;
  const from = process.env.MAIL_FROM || process.env.SMTP_USER || "Ambika Global Traders <info@ambikagt.com>";
  const text = plain || stripTags(html);
  const smtp = getTransport();
  if (!smtp) {
    console.log(`[mail:dev] to=${recipients.join(",")} subject=${subject}\n${text}\n`);
    return true;
  }
  const message = { from, to: recipients, subject, html, text, replyTo: replyTo || undefined, attachments };
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await smtp.sendMail(message);
      return true;
    } catch (error) {
      console.error(`[mail] attempt ${attempt} failed for "${subject}" to ${recipients.join(",")}:`, error.code || "", error.responseCode || "", error.message);
      if (attempt === 2) return false;
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }
  return false;
}

export function notifyList(name, fallback = "info@ambikagt.com") {
  return String(process.env[name] || process.env.MAIL_TO || fallback)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
