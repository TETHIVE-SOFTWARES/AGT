"use client";

import { useEffect, useRef, useState } from "react";
import Media from "@/components/Media";
import PageHero from "@/components/PageHero";
import { initGsap } from "@/lib/anim";
import { enquiryWhatsAppUrl, getCatalogueItems, submitEnquiry } from "@/lib/api";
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
  "mt-1.5 w-full border border-bone/25 bg-ink-800 px-3 py-3 text-[17px] font-medium text-bone outline-none focus:border-steel";

const READOUT = `${SELECT} text-bone-400`;

function FieldLabel({ children }) {
  return (
    <span className="flex-1 font-mono text-[14px] font-semibold uppercase tracking-[0.12em] text-bone-300">{children}</span>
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

/** Catalogue quote titles → contact enquiry material titles */
const QUOTE_TITLE_ALIASES = {
  "TMT Steel Rods": "TMT Bars",
  "TMT Bars": "TMT Bars",
  "TMT Rings": "TMT Rings",
  Cement: "Cement",
  "Binding Wire": "Binding Wire",
  "M-Sand": "M-Sand",
  "P-Sand": "P-Sand",
  Jalli: "Jalli",
  Bricks: "Bricks",
  "Cement Bricks / Solid Blocks": "Cement Bricks / Solid Blocks",
  Paints: "Paints",
  Waterproofing: "Waterproofing",
  "Bitu Pro": "Bitu Pro",
  "Waterproofing Compound": "Waterproofing Compound",
  "Weather Pro": "Weather Pro",
  "Seal & Dry": "Seal & Dry",
  "Seal & Dry Hi-Flex": "Seal & Dry Hi-Flex",
  "Tile Fixo": "Tile Fixo",
  "Tile Flex": "Tile Flex",
  "Tile Grout": "Tile Grout",
  "Epoxy Grout": "Epoxy Grout",
  Doors: "Doors",
  Windows: "Windows",
  Gates: "Gates",
  Hardware: "Hardware",
};

const BAR_BRAND_ALIASES = {
  Tirumala: "TIRUMALA TMT",
  "TIRUMALA TMT": "TIRUMALA TMT",
  "TATA Tiscon": "TATA TMT",
  "TATA TMT": "TATA TMT",
  "AGNI Steels": "AGNI TMT",
  "AGNI TMT": "AGNI TMT",
};

const RING_BRAND_ALIASES = {
  "TATA Tiscon": "TATA",
  TATA: "TATA",
  "AGNI Steels": "AGNI",
  AGNI: "AGNI",
};

function resolveEnquiryTitle(item) {
  if (item.enquiryTitle) return item.enquiryTitle;
  if (item.kind === "tmt-bars") return "TMT Bars";
  if (item.kind === "tmt-rings") return "TMT Rings";
  return QUOTE_TITLE_ALIASES[item.title] || item.title;
}

function findCatalogueMaterial(catalogue, item) {
  const wanted = resolveEnquiryTitle(item);
  return (
    catalogue.find((material) => material.title === wanted) ||
    catalogue.find((material) => material.title.toLowerCase() === String(wanted || "").toLowerCase()) ||
    null
  );
}

function applySelectDefaults(material, preferred = {}) {
  const fields = {};
  const packs = {};
  for (const field of material.selects || []) {
    const wanted = preferred[field.id];
    const match =
      wanted && field.options.includes(wanted)
        ? wanted
        : field.options.find((option) => option === wanted) ||
          field.options.find((option) => String(option).toLowerCase() === String(wanted || "").toLowerCase()) ||
          field.options[0] ||
          "";
    fields[field.id] = match;
    if (field.packs) {
      const packList = field.packs[match] || [];
      const wantedPack = preferred[`${field.id}Pack`] || preferred.pack;
      packs[field.id] =
        (wantedPack && packList.includes(wantedPack) ? wantedPack : null) || packList[0] || "";
    }
  }
  return { fields, packs };
}

const ENQUIRY_DRAFT_KEY = "agt.quote.enquiry";

function loadQuoteItems() {
  try {
    const raw =
      window.sessionStorage.getItem("agt.quote.v1") || window.localStorage.getItem("agt.quote.v1");
    const items = raw ? JSON.parse(raw) : [];
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function readEnquiryDraft() {
  try {
    const raw = window.sessionStorage.getItem(ENQUIRY_DRAFT_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw);
    return draft && typeof draft === "object" ? draft : null;
  } catch {
    return null;
  }
}

function writeEnquiryDraft(draft) {
  try {
    window.sessionStorage.setItem(ENQUIRY_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* ignore */
  }
}

function clearEnquiryDraft() {
  try {
    window.sessionStorage.removeItem(ENQUIRY_DRAFT_KEY);
    window.sessionStorage.removeItem("agt.quote.apply");
  } catch {
    /* ignore */
  }
}

function buildEnquiryDraft(catalogue, items) {
  const selectedIds = [];
  const materialQtys = {};
  const fieldValues = {};
  const packValues = {};
  let tmtBrand = null;
  let tmtSize = null;
  let tmtQty = "";
  let ringBrand = null;
  let ringDia = null;
  let ringSize = null;
  let ringQty = "";

  const setQtyKeys = (material, qty) => {
    if (qty == null || qty === "") return;
    const value = String(qty);
    materialQtys[material.id] = value;
    if (material.enquiryId) materialQtys[material.enquiryId] = value;
    if (material.title) materialQtys[material.title] = value;
  };

  for (const item of items) {
    const material = findCatalogueMaterial(catalogue, item);
    if (!material) continue;
    if (!selectedIds.includes(material.id)) selectedIds.push(material.id);

    const qty =
      item.qty != null && item.qty !== ""
        ? String(item.qty)
        : item.quantity != null && item.quantity !== ""
          ? String(item.quantity)
          : "";

    if (material.kind === "tmt-bars") {
      const brandKey =
        item.barKey ||
        BAR_BRAND_ALIASES[item.brand] ||
        (tmtBrands.includes(item.brand) ? item.brand : null);
      if (brandKey && tmtBrands.includes(brandKey)) tmtBrand = brandKey;
      const mm =
        String(item.sizeMm || "").replace(/[^\d]/g, "") ||
        String(item.size || "").replace(/[^\d]/g, "");
      if (mm) tmtSize = mm;
      if (qty) tmtQty = qty;
      continue;
    }

    if (material.kind === "tmt-rings") {
      const brandKey =
        item.ringKey ||
        RING_BRAND_ALIASES[item.brand] ||
        (tmtRingBrands.includes(item.brand) ? item.brand : null);
      if (brandKey && tmtRingBrands.includes(brandKey)) ringBrand = brandKey;
      const dia = String(item.barMm || "").replace(/[^\d]/g, "");
      if (dia) ringDia = dia;
      if (item.ringSize) ringSize = String(item.ringSize);
      else if (item.size && String(item.size).includes("·")) {
        ringSize = String(item.size).split("·").pop().trim();
      }
      if (qty) ringQty = qty;
      continue;
    }

    if (qty) setQtyKeys(material, qty);

    const preferred = { ...(item.fields || {}) };
    if (item.brand && !preferred.brand) preferred.brand = item.brand;
    if (item.size && !preferred.variant && !preferred.color && !preferred.line && !preferred.pack) {
      preferred.variant = item.size;
      preferred.color = item.size;
      preferred.line = item.size;
      preferred.pack = item.size;
    }
    const applied = applySelectDefaults(material, preferred);
    if (Object.keys(applied.fields).length) fieldValues[material.id] = applied.fields;
    if (Object.keys(applied.packs).length) packValues[material.id] = applied.packs;
  }

  if (!selectedIds.length) return null;

  const notes = items
    .map((item) => {
      const detail = [
        item.brand,
        item.size,
        item.weight,
        item.qty ? `qty ${item.qty}${item.unit ? ` ${item.unit}` : ""}` : "",
      ]
        .filter(Boolean)
        .join(" · ");
      return detail ? `${item.title}: ${detail}` : item.title;
    })
    .join("\n");

  return {
    selectedIds,
    materialQtys,
    fieldValues,
    packValues,
    tmtBrand,
    tmtSize,
    tmtQty,
    ringBrand,
    ringDia,
    ringSize,
    ringQty,
    notes: notes ? `Quote from catalogue:\n${notes}` : "",
  };
}

function qtyValueFor(material, materialQtys) {
  const value =
    materialQtys[material.id] ??
    (material.enquiryId ? materialQtys[material.enquiryId] : undefined) ??
    materialQtys[material.title];
  return value == null || value === "" ? "" : String(value);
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
  const [ringDia, setRingDia] = useState("8");
  const [ringSize, setRingSize] = useState(Object.keys(tmtRingOptions[tmtRingBrands[0]]?.["8"] || {})[0] || "");
  const [ringQty, setRingQty] = useState("");
  const [materialQtys, setMaterialQtys] = useState({});
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState("");
  const [sent, setSent] = useState(null);
  const selectedMaterials = catalogue.filter((item) => selectedIds.includes(item.id));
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

    let draft = readEnquiryDraft();
    let shouldBuild = false;
    try {
      shouldBuild = window.sessionStorage.getItem("agt.quote.apply") === "1";
    } catch {
      shouldBuild = !draft;
    }

    if (!draft && shouldBuild) {
      const items = loadQuoteItems();
      if (!items.length) return;
      draft = buildEnquiryDraft(catalogue, items);
      if (!draft) return;
      writeEnquiryDraft(draft);
      try {
        window.sessionStorage.removeItem("agt.quote.apply");
      } catch {
        /* ignore */
      }
    }

    if (!draft?.selectedIds?.length) return;

    setSelectedIds(draft.selectedIds);
    setMaterialQtys(draft.materialQtys || {});
    setFieldValues(draft.fieldValues || {});
    setPackValues(draft.packValues || {});
    if (draft.tmtBrand) setTmtBrand(draft.tmtBrand);
    if (draft.tmtSize) setTmtSize(draft.tmtSize);
    if (draft.tmtQty) setTmtQty(String(draft.tmtQty));
    if (draft.ringBrand) setRingBrand(draft.ringBrand);
    if (draft.ringDia) setRingDia(draft.ringDia);
    if (draft.ringSize) setRingSize(draft.ringSize);
    if (draft.ringQty) setRingQty(String(draft.ringQty));
    if (draft.notes) {
      setForm((prev) => ({ ...prev, notes: draft.notes }));
    }
    setErrors((current) => ({ ...current, materials: undefined }));
  }, [catalogue]);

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
    return qtyValueFor(material, materialQtys).trim();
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
      message: form.notes.trim(),
      preferred: form.preferred,
    };
  };

  const submit = async (event) => {
    event.preventDefault();
    const next = validate(form, selectedIds);
    setErrors(next);
    if (Object.keys(next).length) return;
    const body = payload();
    setSending("enquiry");
    await submitEnquiry(body);
    clearEnquiryDraft();
    setSending("");
    setSent(body);
  };

  const sendWhatsApp = () => {
    const next = validate(form, selectedIds);
    setErrors(next);
    if (Object.keys(next).length) return;
    const body = payload();
    window.open(enquiryWhatsAppUrl(body), "_blank", "noopener");
    setSending("whatsapp");
    submitEnquiry(body).then(() => {
      clearEnquiryDraft();
      setSending("");
      setSent(body);
    });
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
              <div className="p-6 md:p-10" aria-live="polite">
                <p className="eyebrow mb-5">Received</p>
                <h2 className="display max-w-[14ch] text-4xl text-bone md:text-6xl">We&apos;ll call you back today.</h2>
                <p className="mt-6 max-w-[60ch] text-[18px] leading-relaxed text-bone-600">
                  {sent.products.join(", ")}
                  {sent.town ? ` · ${sent.town}` : ""}
                  {sent.preferred ? ` · reply by ${sent.preferred}` : ""}
                </p>
                <button
                  type="button"
                  className="btn btn-ghost mt-8"
                  onClick={() => {
                    clearEnquiryDraft();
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
                                value={qtyValueFor(material, materialQtys)}
                                onChange={setMaterialQty(material.id)}
                                placeholder="Qty"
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

                <label className="mt-8 block">
                  <span className="sr-only">Notes</span>
                  <textarea
                    className={`${LINE} min-h-12 resize-none leading-normal`}
                    rows={1}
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
