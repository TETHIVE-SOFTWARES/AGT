"use client";

import { useEffect, useRef, useState } from "react";
import Media from "@/components/Media";
import PageHero from "@/components/PageHero";
import { initGsap } from "@/lib/anim";
import { getCatalogueItems, openWhatsApp, submitEnquiry } from "@/lib/api";
import {
  tmtBarDetailLabel,
  tmtBarOptions,
  tmtBrands,
  tmtRingBrands,
  tmtRingDetailLabel,
  tmtRingOptions,
} from "@/data/catalog";
import { areas, company } from "@/lib/data";

const REPLIES = ["Call", "WhatsApp"];

const LINE =
  "min-h-12 w-full border-b border-bone/35 bg-transparent px-0 py-3.5 text-[18px] font-medium text-bone outline-none transition-colors placeholder:text-bone-500 focus:border-steel";

const SELECT =
  "mt-1.5 box-border h-12 w-full rounded-lg border border-bone/25 bg-ink-800 px-3 text-[16px] font-medium leading-none text-bone outline-none focus:border-steel";

const READOUT = `${SELECT} flex items-center text-bone-400`;

function FieldLabel({ children }) {
  return (
    <span className="block min-h-[2.75rem] font-mono text-[13px] font-semibold uppercase leading-snug tracking-[0.12em] text-bone-300">
      {children}
    </span>
  );
}

function dash(value, unit = "") {
  if (value == null || value === "") return "—";
  return unit ? `${value} ${unit}` : String(value);
}

const PILL = "btn btn-ghost cursor-pointer !px-4 !py-2.5 text-[14px] tracking-[0.1em]";
const PILL_ON = "!border-steel !bg-steel !text-white";

const emptyForm = {
    name: "",
    phone: "",
    email: "",
  town: "",
  notes: "",
  preferred: "",
};

const QUOTE_KEY = "agt.quote.v1";

function clearStoredQuote() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(QUOTE_KEY);
    window.sessionStorage.removeItem(QUOTE_KEY);
  } catch {
    /* ignore */
  }
}

function parseBarMm(size) {
  const mm = String(size || "")
    .replace(/\s*mm.*/i, "")
    .trim();
  return mm || "";
}

function matchSelectOption(material, option) {
  if (!option || !(material.selects || []).length) return null;
  for (const field of material.selects) {
    if (field.options?.includes(option)) {
      return { fieldId: field.id, value: option, pack: null };
    }
    if (field.packs) {
      for (const [parent, packs] of Object.entries(field.packs)) {
        if (packs.includes(option)) {
          return { fieldId: field.id, value: parent, pack: option };
        }
      }
    }
  }
  return null;
}

function hydrateFromQuote(items, catalogue) {
  const titles = [...new Set(items.map((item) => item.title).filter(Boolean))];
  const matchedIds = catalogue.filter((material) => titles.includes(material.title)).map((m) => m.id);

  const nextFields = {};
  const nextPacks = {};
  const nextQtys = {};
  let tmt = null;
  let ring = null;

  for (const item of items) {
    const material = catalogue.find((m) => m.title === item.title);
    if (!material) continue;

    if (material.kind === "tmt-bars") {
      const sizeMm = parseBarMm(item.size);
      tmt = {
        brand: tmtBrands.includes(item.brand) ? item.brand : tmt?.brand,
        size: sizeMm || tmt?.size,
        qty: item.qty ? String(item.qty) : tmt?.qty,
      };
      continue;
    }

    if (material.kind === "tmt-rings") {
      const parts = String(item.size || "")
        .split("·")
        .map((part) => part.trim())
        .filter(Boolean);
      const dia = parseBarMm(parts[0] || "");
      ring = {
        brand: tmtRingBrands.includes(item.brand) ? item.brand : ring?.brand,
        dia: dia || ring?.dia,
        size: parts[1] || ring?.size,
        qty: item.qty ? String(item.qty) : ring?.qty,
      };
      continue;
    }

    if (item.qty) nextQtys[material.id] = String(item.qty);

    const option = item.brand || item.size || "";
    const matched = matchSelectOption(material, option);
    if (!matched) continue;

    nextFields[material.id] = {
      ...(nextFields[material.id] || {}),
      [matched.fieldId]: matched.value,
    };
    if (matched.pack) {
      nextPacks[material.id] = {
        ...(nextPacks[material.id] || {}),
        [matched.fieldId]: matched.pack,
      };
    }
  }

  return { matchedIds, nextFields, nextPacks, nextQtys, tmt, ring };
}

function TownField({ value, onChange }) {
  const root = useRef(null);
  const [open, setOpen] = useState(false);
  const typed = value.trim().toLowerCase();
  const exact = areas.some((town) => town.toLowerCase() === typed);
  const source = !typed || exact ? areas : areas.filter((town) => town.toLowerCase().includes(typed));
  const matches = [...source].sort((a, b) => a.localeCompare(b));

  useEffect(() => {
    const close = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  return (
    <div ref={root} className="relative">
      <input
        className={LINE}
        placeholder="Delivery town"
        value={value}
        autoComplete="off"
        aria-expanded={open}
        aria-controls="delivery-towns"
        aria-autocomplete="list"
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          onChange(event);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
      />
      {open && matches.length ? (
        <ul
          id="delivery-towns"
          role="listbox"
          data-lenis-prevent
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto overscroll-contain rounded-[8px] border border-bone/15 bg-ink py-1 shadow-[0_16px_40px_rgb(var(--c-bone)/0.12)]"
        >
          {matches.map((town) => (
            <li key={town}>
              <button
                type="button"
                role="option"
                aria-selected={value === town}
                className={`block w-full px-4 py-2.5 text-left text-[17px] font-medium hover:bg-ink-800 ${
                  value === town ? "text-steel" : "text-bone"
                }`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange({ target: { value: town } });
                  setOpen(false);
                }}
              >
                {town}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function kolkataOpen(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value])
  );
  if (parts.weekday === "Sun") return false;
  const minutes = Number(parts.hour) * 60 + Number(parts.minute);
  return minutes >= 8 * 60 && minutes < 20 * 60;
}

function YardStatus() {
  const [open, setOpen] = useState(null);

  useEffect(() => {
    const tick = () => setOpen(kolkataOpen());
    tick();
    const timer = setInterval(tick, 30000);
    return () => clearInterval(timer);
  }, []);

  if (open === null) return null;

  return (
    <p className="mb-5 font-mono text-[14px] uppercase tracking-[0.18em] text-bone">
      <span className={open ? "text-steel" : "text-bone-500"}>●</span>{" "}
      {open ? "Open now · until 8:00 PM" : "Closed · opens 8:00 AM"}
    </p>
  );
}

function validPhone(value) {
  const digits = value.replace(/\D/g, "");
  const local =
    digits.length === 12 && digits.startsWith("91")
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith("0")
        ? digits.slice(1)
        : digits;
  return /^[6-9]\d{9}$/.test(local);
}

function validate(form, selectedIds) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Add your name.";
  if (!validPhone(form.phone)) errors.phone = "Enter a 10-digit mobile number.";
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = "That email does not look right.";
  }
  if (!selectedIds.length) errors.materials = "Choose at least one material.";
  if (!form.preferred) errors.preferred = "Choose how we should reply.";
  return errors;
}

export default function ContactYard() {
  const root = useRef(null);
  const [form, setForm] = useState(emptyForm);
  const [catalogue, setCatalogue] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [fieldValues, setFieldValues] = useState({});
  const [packValues, setPackValues] = useState({});
  const [tmtBrand, setTmtBrand] = useState(tmtBrands[0]);
  const [tmtSize, setTmtSize] = useState(Object.keys(tmtBarOptions[tmtBrands[0]] || {})[0] || "8");
  const [tmtQty, setTmtQty] = useState("");
  const [ringBrand, setRingBrand] = useState(tmtRingBrands[0]);
  const [ringDia, setRingDia] = useState(
    () => Object.keys(tmtRingOptions[tmtRingBrands[0]] || {})[0] || "6"
  );
  const [ringSize, setRingSize] = useState(() => {
    const brand = tmtRingBrands[0];
    const dia = Object.keys(tmtRingOptions[brand] || {})[0];
    return Object.keys(tmtRingOptions[brand]?.[dia] || {})[0] || "";
  });
  const [ringQty, setRingQty] = useState("");
  const [materialQtys, setMaterialQtys] = useState({});
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState("");
  const [toast, setToast] = useState("");
  const [sent, setSent] = useState(null);
  const [quoteItems, setQuoteItems] = useState([]);
  const notesRef = useRef(null);
  const receivedRef = useRef(null);
  const selectedMaterials = catalogue.filter((item) => selectedIds.includes(item.id));
  const selectedTitles = new Set(selectedMaterials.map((item) => item.title));
  const visibleQuoteLines = quoteItems.filter((item) => selectedTitles.has(item.title));

  const wantsTmt = selectedMaterials.some((item) => item.kind === "tmt-bars");
  const wantsRings = selectedMaterials.some((item) => item.kind === "tmt-rings");
  const tmtShowsBundle = tmtBrand !== "TIRUMALA TMT";

  const tmtSizes = Object.keys(tmtBarOptions[tmtBrand] || {});
  const tmtRow = tmtBarOptions[tmtBrand]?.[tmtSize] || null;
  const ringDias = Object.keys(tmtRingOptions[ringBrand] || {});
  const ringSizes = Object.keys(tmtRingOptions[ringBrand]?.[ringDia] || {});
  const ringRow = tmtRingOptions[ringBrand]?.[ringDia]?.[ringSize] || null;

  useEffect(() => {
    const next = Object.keys(tmtBarOptions[tmtBrand] || {});
    if (!next.includes(tmtSize)) setTmtSize(next[0] || "");
  }, [tmtBrand, tmtSize]);

  useEffect(() => {
    const nextDias = Object.keys(tmtRingOptions[ringBrand] || {});
    const nextDia = nextDias.includes(ringDia) ? ringDia : nextDias[0] || "8";
    if (nextDia !== ringDia) setRingDia(nextDia);
    const nextSizes = Object.keys(tmtRingOptions[ringBrand]?.[nextDia] || {});
    if (!nextSizes.includes(ringSize)) setRingSize(nextSizes[0] || "");
  }, [ringBrand, ringDia, ringSize]);

  useEffect(() => {
    getCatalogueItems().then(setCatalogue);
  }, []);

  useEffect(() => {
    if (!catalogue.length) return;
    try {
      const raw = window.sessionStorage.getItem(QUOTE_KEY) || window.localStorage.getItem(QUOTE_KEY);
      const items = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(items) || !items.length) return;

      const hydrated = hydrateFromQuote(items, catalogue);
      if (hydrated.matchedIds.length) {
        setSelectedIds((prev) => [...new Set([...prev, ...hydrated.matchedIds])]);
      }
      if (Object.keys(hydrated.nextFields).length) {
        setFieldValues((prev) => ({ ...prev, ...hydrated.nextFields }));
      }
      if (Object.keys(hydrated.nextPacks).length) {
        setPackValues((prev) => ({ ...prev, ...hydrated.nextPacks }));
      }
      if (Object.keys(hydrated.nextQtys).length) {
        setMaterialQtys((prev) => ({ ...prev, ...hydrated.nextQtys }));
      }
      if (hydrated.tmt) {
        if (hydrated.tmt.brand) setTmtBrand(hydrated.tmt.brand);
        if (hydrated.tmt.size) setTmtSize(hydrated.tmt.size);
        if (hydrated.tmt.qty) setTmtQty(hydrated.tmt.qty);
      }
      if (hydrated.ring) {
        if (hydrated.ring.brand) setRingBrand(hydrated.ring.brand);
        if (hydrated.ring.dia) setRingDia(hydrated.ring.dia);
        if (hydrated.ring.size) setRingSize(hydrated.ring.size);
        if (hydrated.ring.qty) setRingQty(hydrated.ring.qty);
      }

      setQuoteItems(
        items.map((item) => {
          const detail = [
            item.brand,
            item.size,
            item.weight,
            item.qty ? `qty ${item.qty}${item.unit ? ` ${item.unit}` : ""}` : "",
          ]
            .filter(Boolean)
            .join(" · ");
          return {
            title: item.title,
            line: detail ? `${item.title}: ${detail}` : item.title,
            raw: item,
          };
        })
      );
    } catch {
      /* ignore bad quote payload */
    }
  }, [catalogue]);

  useEffect(() => {
    const el = notesRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, 48)}px`;
  }, [form.notes]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { gsap } = initGsap();
    const ctx = gsap.context(() => {
      gsap.utils.toArray("[data-reveal]").forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 90%" },
          }
        );
      });
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (window.location.hash !== "#enquiry") return;
    const target = document.getElementById("enquiry");
    if (!target) return;
    const go = () => {
      const lenis = window.__lenis;
      if (lenis) lenis.scrollTo(target, { offset: -96, duration: 1.2 });
      else target.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const t = window.setTimeout(go, 80);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!sent) return;
    const target = receivedRef.current;
    if (!target) return;
    const go = () => {
      const lenis = window.__lenis;
      if (lenis) lenis.scrollTo(target, { offset: -96, duration: 1.0 });
      else target.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const t = window.setTimeout(go, 60);
    return () => window.clearTimeout(t);
  }, [sent]);

  const set = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const toggleMaterial = (material) => {
    const id = material.id;
    setSelectedIds((current) => {
      if (current.includes(id)) {
        setMaterialQtys((qtys) => {
          const next = { ...qtys };
          delete next[id];
          return next;
        });
        setFieldValues((values) => {
          const next = { ...values };
          delete next[id];
          return next;
        });
        setPackValues((values) => {
          const next = { ...values };
          delete next[id];
          return next;
        });
        return current.filter((item) => item !== id);
      }
      const defaults = {};
      const defaultPacks = {};
      for (const field of material.selects || []) {
        defaults[field.id] = field.options[0] || "";
        if (field.packs) {
          const packs = field.packs[defaults[field.id]] || [];
          defaultPacks[field.id] = packs[0] || "";
        }
      }
      if (Object.keys(defaults).length) {
        setFieldValues((values) => ({ ...values, [id]: defaults }));
      }
      if (Object.keys(defaultPacks).length) {
        setPackValues((values) => ({ ...values, [id]: defaultPacks }));
      }
      return [...current, id];
    });
    setErrors((current) => ({ ...current, materials: undefined }));
  };

  const setMaterialQty = (id) => (event) => {
    setMaterialQtys((current) => ({ ...current, [id]: event.target.value }));
  };

  const setFieldValue = (materialId, fieldId, value, packs) => {
    setFieldValues((current) => ({
      ...current,
      [materialId]: { ...(current[materialId] || {}), [fieldId]: value },
    }));
    if (packs) {
      const nextPacks = packs[value] || [];
      setPackValues((current) => ({
        ...current,
        [materialId]: { ...(current[materialId] || {}), [fieldId]: nextPacks[0] || "" },
      }));
    }
  };

  const setPackValue = (materialId, fieldId, value) => {
    setPackValues((current) => ({
      ...current,
      [materialId]: { ...(current[materialId] || {}), [fieldId]: value },
    }));
  };

  const qtyNote = (material) => {
    if (material.kind === "tmt-bars") return tmtQty.trim();
    if (material.kind === "tmt-rings") return ringQty.trim();
    if (!material.quantity) return "";
    return (materialQtys[material.id] || "").trim();
  };

  const withQty = (base, material) => {
    const qty = qtyNote(material);
    return qty ? `${base} · qty ${qty}` : base;
  };

  const labelMaterial = (material) => {
    if (material.kind === "tmt-bars") {
      const detail = tmtBarDetailLabel(tmtSize, tmtRow);
      return withQty(`${material.title} (${tmtBrand} · ${detail})`, material);
    }
    if (material.kind === "tmt-rings") {
      const detail = tmtRingDetailLabel(ringSize, ringRow);
      return withQty(`${material.title} (${ringBrand} · ${ringDia} mm · ${detail})`, material);
    }
    const parts = [];
    for (const field of material.selects || []) {
      const chosen = fieldValues[material.id]?.[field.id];
      if (chosen) parts.push(chosen);
      if (field.packs) {
        const pack = packValues[material.id]?.[field.id];
        if (pack) parts.push(pack);
      }
    }
    const detail = parts.length ? ` (${parts.join(" · ")})` : "";
    return withQty(`${material.title}${detail}`, material);
  };

  const payload = () => {
    const labeled = selectedMaterials.map(labelMaterial);
    const qtysPayload = Object.fromEntries(
      selectedMaterials
        .map((material) => [material.title, qtyNote(material)])
        .filter(([, qty]) => qty)
    );
    const details = Object.fromEntries(
      selectedMaterials.map((material) => [
        material.title,
        {
          kind: material.kind,
          fields: fieldValues[material.id] || undefined,
          packs: packValues[material.id] || undefined,
          qty: qtyNote(material) || undefined,
        },
      ])
    );
    return {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      products: labeled,
      service: labeled.join(", "),
      tmtBrand: wantsTmt ? tmtBrand : undefined,
      tmtSize: wantsTmt ? tmtBarDetailLabel(tmtSize, tmtRow) : undefined,
      tmtQty: wantsTmt && tmtQty.trim() ? tmtQty.trim() : undefined,
      ringBrand: wantsRings ? ringBrand : undefined,
      ringDia: wantsRings ? `${ringDia} mm` : undefined,
      ringSize: wantsRings ? tmtRingDetailLabel(ringSize, ringRow) : undefined,
      ringQty: wantsRings && ringQty.trim() ? ringQty.trim() : undefined,
      materialDetails: details,
      materialQtys: Object.keys(qtysPayload).length ? qtysPayload : undefined,
      town: form.town.trim(),
      message: [
        visibleQuoteLines.length
          ? `Quote from catalogue:\n${visibleQuoteLines.map((item) => item.line).join("\n")}`
          : "",
        form.notes.trim(),
      ]
        .filter(Boolean)
        .join("\n\n"),
      preferred: form.preferred,
    };
  };

  const finishSubmit = async (body, channel) => {
    const result = await submitEnquiry({ ...body, channel });
    if (!result.ok) {
      setToast(result.error || "Could not send. Please try again or call the yard.");
      window.setTimeout(() => setToast(""), 4000);
      return;
    }
    clearStoredQuote();
    setQuoteItems([]);
    setSent(body);
  };

  const submit = async (event) => {
    event.preventDefault();
    const next = validate(form, selectedIds);
    setErrors(next);
    if (Object.keys(next).length) return;
    const body = payload();
    setSending("enquiry");
    await finishSubmit(body, "form");
    setSending("");
  };

  const sendWhatsApp = () => {
    const next = validate(form, selectedIds);
    setErrors(next);
    if (Object.keys(next).length) return;
    const body = payload();
    // WhatsApp opens first, inside the click, with the whole message already typed.
    openWhatsApp(body);
    // The enquiry is also saved and emailed to the yard, whatever happens in WhatsApp.
    submitEnquiry({ ...body, channel: "whatsapp" });
    clearStoredQuote();
    setQuoteItems([]);
    setSent(body);
  };

  return (
    <div ref={root}>
      <PageHero
        image="/img/contact-blueprint.webp"
        imageAlt="A handshake over building plans, with a hard hat, laptop and tablet"
        eyebrow="08 — Contact · We reply the same day"
        title="One call."
        accent="The full bill of materials."
        intro="Retail counter and wholesale loading, Erachakulam, Nagercoil. Tell us what you need and we'll send an itemised quote."
        crumb="Contact"
        actions={
          <>
            <YardStatus />
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a href="tel:+916385801701" className="btn btn-white w-full justify-center sm:w-auto">
                Call the counter
              </a>
              <a href="#enquiry" className="btn btn-white w-full justify-center sm:w-auto">
                Get a quote
              </a>
            </div>
          </>
        }
      />

      {/* Enquiry form + side photo: photo top aligns with the white form box top */}
      <section id="enquiry" className="hair-t bg-ink-800 py-24 md:py-36">
        <div className="mx-auto max-w-[1680px] px-5 md:px-10">
          <div className="grid lg:grid-cols-12 lg:gap-14">
            <div data-reveal className="lg:col-span-7">
              <p className="eyebrow mb-5">01 — Enquiry</p>
              <h2 className="display max-w-[14ch] text-[8.6vw] leading-[1.05] text-bone md:text-[3.3vw]">
                What do you need?
              </h2>
              <p className="mt-5 max-w-[60ch] text-[18px] leading-relaxed text-bone-600">
                Tell us the materials. The yard sends an itemised quote the same day.
              </p>
            </div>
          </div>
          <div className="mt-10 grid items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
            <div data-reveal className="lg:col-span-7">
              <div className="border border-bone/10 bg-ink">
            {sent ? (
              <div ref={receivedRef} className="p-6 md:p-10" aria-live="polite">
                <p className="eyebrow mb-5">Received</p>
                <h2 className="display max-w-[22ch] text-3xl text-bone md:text-5xl">
                  Thank you for your order! Our sales team will contact you shortly.
                </h2>
                <p className="mt-6 max-w-[60ch] text-[18px] leading-relaxed text-bone-600">
                  {sent.products.join(", ")}
                  {sent.town ? ` · ${sent.town}` : ""}
                  {sent.preferred ? ` · reply by ${sent.preferred}` : ""}
                </p>
                <button
                  type="button"
                  className="btn btn-ghost mt-8"
                  onClick={() => {
                    setSent(null);
                    setForm(emptyForm);
                    setSelectedIds([]);
                    setFieldValues({});
                    setPackValues({});
                    setMaterialQtys({});
                    setTmtQty("");
                    setRingQty("");
                    setErrors({});
                  }}
                >
                  Send another
                </button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate aria-busy={Boolean(sending)} className="p-6 md:p-10">
                <div className="grid gap-y-2">
                  <label className="flex flex-col">
                    <span className="sr-only">Name</span>
                    <input className={LINE} placeholder="Your name" autoComplete="name" value={form.name} onChange={set("name")} aria-invalid={Boolean(errors.name)} />
                    {errors.name ? <span role="alert" className="mt-2 block font-mono text-[14px] text-sand">{errors.name}</span> : null}
                  </label>
                  <label className="flex flex-col">
                    <span className="sr-only">Phone</span>
                    <input className={LINE} placeholder="Phone number" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} aria-invalid={Boolean(errors.phone)} />
                    {errors.phone ? <span role="alert" className="mt-2 block font-mono text-[14px] text-sand">{errors.phone}</span> : null}
                  </label>
                  <label className="flex flex-col">
                    <span className="sr-only">Email, optional</span>
                    <input className={LINE} placeholder="Email (optional)" type="email" autoComplete="email" value={form.email} onChange={set("email")} aria-invalid={Boolean(errors.email)} />
                    {errors.email ? <span role="alert" className="mt-2 block font-mono text-[14px] text-sand">{errors.email}</span> : null}
                  </label>
                  <label className="flex flex-col">
                    <span className="sr-only">Delivery town</span>
                    <TownField value={form.town} onChange={set("town")} />
                  </label>
                </div>

                <div className="mt-8">
                  <p className="eyebrow mb-4">Materials</p>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Materials">
                    {catalogue.map((material, index) => {
                      const on = selectedIds.includes(material.id);
                      return (
                        <button
                          key={material.id}
                          id={index === 0 ? "product-chip-0" : undefined}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggleMaterial(material)}
                          className={`${PILL} ${on ? PILL_ON : ""}`}
                        >
                          {material.title}
                        </button>
                      );
                    })}
                  </div>
                  {errors.materials ? <p role="alert" className="mt-3 font-mono text-[14px] text-sand">{errors.materials}</p> : null}

                  {selectedMaterials
                    .filter((material) => material.kind === "fields")
                    .map((material) => {
                      const hasSelects = (material.selects || []).length > 0;
                      if (!hasSelects && !material.quantity) return null;
                      return (
                        <div key={material.id} className="mt-5 grid max-w-2xl gap-3 sm:grid-cols-2">
                          {(material.selects || []).map((field) => {
                            const chosen = fieldValues[material.id]?.[field.id] || field.options[0] || "";
                            const packs = field.packs?.[chosen] || [];
                            return (
                              <div key={field.id} className="contents">
                                <label className={`flex flex-col ${field.packs ? "sm:col-span-2" : ""}`}>
                                  <FieldLabel>
                                    {material.title} — {field.label}
                                  </FieldLabel>
                                  <select
                                    value={chosen}
                                    onChange={(e) =>
                                      setFieldValue(material.id, field.id, e.target.value, field.packs)
                                    }
                                    className={SELECT}
                                  >
                                    {field.options.map((option) => (
                                      <option key={option} value={option}>
                                        {option}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                {field.packs ? (
                                  <label className="flex flex-col sm:col-span-2">
                                    <FieldLabel>{material.title} — pack size</FieldLabel>
                                    <select
                                      value={packValues[material.id]?.[field.id] || packs[0] || ""}
                                      onChange={(e) => setPackValue(material.id, field.id, e.target.value)}
                                      className={SELECT}
                                    >
                                      {packs.map((pack) => (
                                        <option key={pack} value={pack}>
                                          {pack}
                                        </option>
                                      ))}
                                    </select>
                                  </label>
                                ) : null}
                              </div>
                            );
                          })}
                          {material.quantity ? (
                            <label className="flex flex-col">
                              <FieldLabel>{material.title} — quantity</FieldLabel>
                              <input
                                type="number"
                                min="0"
                                step="any"
                                inputMode="decimal"
                                value={materialQtys[material.id] || ""}
                                onChange={setMaterialQty(material.id)}
                                placeholder="0"
                                className={SELECT}
                              />
                            </label>
                          ) : null}
                        </div>
                      );
                    })}

                  {wantsTmt ? (
                    <div className="mt-5 grid max-w-2xl gap-3 sm:grid-cols-2">
                      <label className="flex flex-col sm:col-span-2">
                        <FieldLabel>TMT bar brand</FieldLabel>
                        <select
                          value={tmtBrand}
                          onChange={(e) => setTmtBrand(e.target.value)}
                          className={SELECT}
                        >
                          {tmtBrands.map((brand) => (
                            <option key={brand} value={brand}>
                              {brand}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="flex flex-col">
                        <FieldLabel>Size</FieldLabel>
                        <select
                          value={tmtSize}
                          onChange={(e) => setTmtSize(e.target.value)}
                          className={SELECT}
                        >
                          {tmtSizes.map((mm) => (
                            <option key={mm} value={mm}>
                              {mm} mm
                            </option>
                          ))}
                        </select>
                      </label>
                      {tmtShowsBundle ? (
                        <>
                          <div className="flex flex-col">
                            <FieldLabel>Pieces per bundle</FieldLabel>
                            <div className={READOUT}>{dash(tmtRow?.pcs)}</div>
                          </div>
                          <div className="flex flex-col">
                            <FieldLabel>Normal bundle weight</FieldLabel>
                            <div className={READOUT}>{dash(tmtRow?.bundle, "kg")}</div>
                          </div>
                        </>
                      ) : null}
                      <div className="flex flex-col">
                        <FieldLabel>Weight in 1 pc</FieldLabel>
                        <div className={READOUT}>{dash(tmtRow?.weight, "kg")}</div>
                      </div>
                      <label className="flex flex-col">
                        <FieldLabel>Quantity (rods)</FieldLabel>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          inputMode="numeric"
                          value={tmtQty}
                          onChange={(e) => setTmtQty(e.target.value)}
                          placeholder="0"
                          className={SELECT}
                        />
                      </label>
                    </div>
                  ) : null}

                  {wantsRings ? (
                    <div className="mt-5 grid max-w-2xl gap-3 sm:grid-cols-2">
                      <label className="flex flex-col">
                        <FieldLabel>TMT ring brand</FieldLabel>
                        <select
                          value={ringBrand}
                          onChange={(e) => setRingBrand(e.target.value)}
                          className={SELECT}
                        >
                          {tmtRingBrands.map((brand) => (
                            <option key={brand} value={brand}>
                              {brand}
                            </option>
                          ))}
                        </select>
                      </label>
                      {ringDias.length <= 1 ? (
                        <div className="flex flex-col">
                          <FieldLabel>Bar (mm)</FieldLabel>
                          <div className={READOUT}>{dash(ringDia, "mm")}</div>
                        </div>
                      ) : (
                        <label className="flex flex-col">
                          <FieldLabel>Bar (mm)</FieldLabel>
                          <select
                            value={ringDia}
                            onChange={(e) => setRingDia(e.target.value)}
                            className={SELECT}
                          >
                            {ringDias.map((d) => (
                              <option key={d} value={d}>
                                {d} mm
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      <label className="flex flex-col">
                        <FieldLabel>Size</FieldLabel>
                        <select
                          value={ringSize}
                          onChange={(e) => setRingSize(e.target.value)}
                          className={SELECT}
                        >
                          {ringSizes.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="flex flex-col">
                        <FieldLabel>Weight in 1 pc</FieldLabel>
                        <div className={READOUT}>{dash(ringRow?.weight, "kg")}</div>
                      </div>
                      <label className="flex flex-col">
                        <FieldLabel>Quantity</FieldLabel>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          inputMode="numeric"
                          value={ringQty}
                          onChange={(e) => setRingQty(e.target.value)}
                          placeholder="0"
                          className={SELECT}
                        />
                      </label>
                    </div>
                  ) : null}

            </div>

                {visibleQuoteLines.length ? (
                  <div className="mt-8 rounded-xl border border-steel/30 bg-ink-800/80 px-4 py-4 md:px-5">
                    <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-steel">
                      Quote from catalogue
                    </p>
                    <ul className="mt-3 space-y-2.5">
                      {visibleQuoteLines.map((item) => (
                        <li key={`${item.title}-${item.line}`} className="border-b border-bone/10 pb-2.5 text-[16px] leading-snug text-bone last:border-0 last:pb-0 md:text-[17px]">
                          {item.line}
                        </li>
                      ))}
                    </ul>
            </div>
                ) : null}

                <label className="mt-8 block">
                  <span className="sr-only">Notes</span>
                  <textarea
                    ref={notesRef}
                    className={`${LINE} min-h-12 resize-none overflow-hidden leading-relaxed`}
                    rows={2}
                    placeholder="Anything else we should know"
                    value={form.notes}
                    onChange={set("notes")}
                  />
                </label>

                <fieldset className="mt-8">
                  <legend className="eyebrow mb-4">Preferred reply</legend>
                  <div className="flex flex-wrap gap-2">
                    {REPLIES.map((choice) => (
                      <label key={choice} className={`${PILL} ${form.preferred === choice ? PILL_ON : ""}`}>
                        <input
                          type="radio"
                          name="preferred"
                          value={choice}
                          checked={form.preferred === choice}
                          onChange={set("preferred")}
                          className="sr-only"
                        />
                        {choice}
                      </label>
                    ))}
            </div>
                  {errors.preferred ? <p role="alert" className="mt-3 font-mono text-[14px] text-sand">{errors.preferred}</p> : null}
                </fieldset>

                <div className="mt-10 flex flex-col gap-3 sm:flex-row" aria-live="polite">
                  <button type="submit" className="btn btn-solid w-full justify-center disabled:pointer-events-none disabled:opacity-40 sm:w-auto" disabled={Boolean(sending)}>
                    {sending === "enquiry" ? "Sending" : "Send enquiry"}
                  </button>
                  <button
                    type="button"
                    onClick={sendWhatsApp}
                    className="btn btn-ghost w-full justify-center disabled:pointer-events-none disabled:opacity-40 sm:w-auto"
                    disabled={Boolean(sending)}
                  >
                    {sending === "whatsapp" ? "Sending" : "Send via WhatsApp"}
                  </button>
                </div>
              </form>
            )}
              </div>
            </div>

            <div data-reveal className="relative lg:col-span-5">
              <div className="ct-frame relative aspect-[9/16] overflow-hidden">
                <div className="ct-shot absolute inset-0">
                  <Media
                    src="/img/enquiry-handshake.webp"
                    alt="A handshake between partners at the Ambika Global Traders desk"
                    scrim={false}
                    fit="contain"
                    className="absolute inset-0"
                    imgClassName="object-center"
                    sizes="(min-width: 1024px) 38vw, 100vw"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="on-dark bg-ink py-24 md:py-36">
        <div className="mx-auto max-w-[1680px] px-5 md:px-10">
          <p data-reveal className="eyebrow mb-8">
            02 — The yard
          </p>
          <div data-reveal className="yard-map relative aspect-[4/3] overflow-hidden border border-bone/15 md:aspect-[16/7]">
          <iframe
              title="Ambika Global Traders yard"
              src={company.mapsEmbed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0 h-full w-full"
            />
            <div className="absolute bottom-4 left-4 right-4 hidden max-w-sm border border-bone/15 bg-ink/90 p-5 md:block">
              <YardCard />
            </div>
          </div>
          <div className="mt-4 border border-bone/15 bg-ink p-5 md:hidden">
            <YardCard />
          </div>
        </div>
      </section>

      <section className="relative bg-ink py-24 md:py-36">
        <div className="mx-auto max-w-[1680px] px-5 md:px-10">
          <p data-reveal className="eyebrow mb-6">
            03 — Delivery area
          </p>
          <h2 data-reveal className="display max-w-[14ch] text-[8.6vw] leading-[1.05] text-bone md:text-[3.3vw]">
            Three districts. <span className="text-steel-400">Covered properly.</span>
          </h2>
          <p data-reveal className="mt-8 max-w-[60ch] text-[18px] leading-relaxed text-bone-600">
            Just outside these districts? Call us anyway.
          </p>
          <div data-reveal className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3 md:gap-5">
            {areas.map((town) => (
              <span
                key={town}
                className="flex min-h-[88px] items-center justify-center border border-bone/20 px-5 py-6 text-center font-mono text-[16px] font-semibold uppercase leading-snug tracking-[0.14em] text-bone md:min-h-[120px] md:px-8 md:py-10 md:text-[19px] md:tracking-[0.18em]"
              >
                {town}
              </span>
            ))}
        </div>
      </div>
    </section>

      {toast ? (
        <p role="status" className="fixed bottom-24 left-1/2 z-[70] max-w-[90vw] -translate-x-1/2 border border-bone/15 bg-ink px-4 py-2 text-center font-mono text-[14px] uppercase tracking-[0.12em] text-bone md:bottom-6">
          {toast}
        </p>
      ) : null}
    </div>
  );
}

function YardCard() {
  return (
    <>
      <p className="text-sm leading-relaxed text-bone">
        {company.address.line1}
        <br />
        {company.address.line2}
      </p>
      <a href={company.maps} target="_blank" rel="noopener noreferrer" className="btn btn-solid mt-4">
        Open the yard in Maps
      </a>
      <a href="tel:+916385801701" className="link-sweep mt-4 block font-mono text-[14px] uppercase tracking-[0.18em] text-steel">
        Call before you visit
      </a>
    </>
  );
}
