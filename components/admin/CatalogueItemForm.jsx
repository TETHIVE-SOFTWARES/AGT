"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Cover from "@/components/Cover";
import {
  cementBrands,
  cementRates,
  defaultProductRate,
  tmtRingRatePerKg,
} from "@/data/catalog";
import {
  getCardOrders,
  getCatalogueItems,
  getProductCategories,
  saveCardOrder,
  saveCatalogueItem,
  uploadImage,
} from "@/lib/api";
import { defaultGroupForTitle, expandChildMeta } from "@/lib/build-product-cards";
import TmtChartEditor from "@/components/admin/TmtChartEditor";
import {
  barBlocksFromChart,
  barChartFor,
  barChartFromBlocks,
  ringBlocksFromChart,
  convertRingPrices,
  isPerKgUnit,
  ringChartFor,
  ringChartFromBlocks,
} from "@/lib/tmt-chart";

const TITLE_FIELD =
  "mt-2 w-full border-b-2 border-bone/25 bg-ink px-4 py-4 font-display text-3xl uppercase leading-[0.95] tracking-[-0.02em] text-bone outline-none focus:border-steel";

const FIELD =
  "mt-2 w-full border-b border-bone/25 bg-transparent px-0 py-3 text-[18px] text-bone outline-none focus:border-steel";

const AREA =
  "mt-2 w-full border border-bone/25 bg-ink-800 px-3 py-3 font-mono text-[15px] leading-relaxed text-bone outline-none focus:border-steel";

const LABEL = "text-[14px] font-semibold uppercase tracking-[0.16em] text-bone-600";

const GHOST = "btn btn-ghost btn-line";

const WELL_EMPTY =
  "group relative mt-3 overflow-hidden border-2 border-dashed border-bone/25 bg-ink-500/40 transition-colors hover:border-steel";

const WELL_FULL = "relative mt-3 overflow-hidden border border-bone/15 bg-ink";

const WELL_COPY =
  "absolute inset-0 flex items-center justify-center px-6 text-center text-sm font-black uppercase tracking-[0.18em] text-bone-600 transition-colors group-hover:text-steel";

function blankSelect() {
  return {
    id: `select-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: "",
    optionsText: "",
    usePacks: false,
    packsText: "",
    prices: {},
  };
}

function packsToText(packs) {
  if (!packs || typeof packs !== "object") return "";
  return Object.entries(packs)
    .map(([option, values]) => `${option} = ${(values || []).join(", ")}`)
    .join("\n");
}

function textToPacks(text) {
  const packs = {};
  String(text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      const eq = line.indexOf("=");
      if (eq < 0) return;
      const key = line.slice(0, eq).trim();
      const values = line
        .slice(eq + 1)
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
      if (key && values.length) packs[key] = values;
    });
  return packs;
}

function moneyText(value) {
  if (value == null || value === "") return "";
  const n = Number(value);
  return Number.isFinite(n) ? String(n) : "";
}

function parseMoney(value) {
  const raw = String(value ?? "").replace(/,/g, "").trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function brandRatesToText(brandRates, names = cementBrands) {
  const source =
    brandRates && typeof brandRates === "object" && Object.keys(brandRates).length
      ? brandRates
      : Object.fromEntries(
          cementBrands.map((brand) => [brand, cementRates[brand] || { price: null }])
        );
  const list = [...names, ...Object.keys(source).filter((name) => !names.includes(name))];
  return list
    .map((brand) => {
      const price = source[brand]?.price;
      return price != null && price !== "" ? `${brand} = ${price}` : `${brand} =`;
    })
    .join("\n");
}

function textToBrandRates(text, seedNames = {}) {
  const rates = {};
  String(text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      const eq = line.indexOf("=");
      if (eq < 0) return;
      const brand = line.slice(0, eq).trim();
      const price = parseMoney(line.slice(eq + 1));
      if (!brand || price == null) return;
      const seed = cementRates[seedNames[brand] || brand];
      rates[brand] = {
        price,
        mrp: seed?.mrp != null ? Math.round(price * 1.08) : null,
        unit: seed?.unit || "per bag",
      };
    });
  return Object.keys(rates).length ? rates : null;
}

/** The price typed on one brand's line of the "Brand = price" list. */
function rateOfBrand(text, brand) {
  const line = String(text || "")
    .split("\n")
    .find((entry) => entry.split("=")[0].trim() === brand);
  return line && line.includes("=") ? line.slice(line.indexOf("=") + 1).trim() : "";
}

/** Rewrite only that brand's line (adding it if missing); every other brand's line stays as it is. */
function withBrandRate(text, brand, value) {
  const lines = String(text || "").split("\n");
  const at = lines.findIndex((entry) => entry.split("=")[0].trim() === brand);
  const next = `${brand} = ${value}`;
  if (at >= 0) lines[at] = next;
  else lines.push(next);
  return lines.join("\n");
}

function blank() {
  return {
    productId: null,
    enquiryId: null,
    title: "",
    brands: "",
    desc: "",
    group: "product-categories",
    img: null,
    logo: null,
    baseLogo: "",
    brandLogos: {},
    order: "",
    quantity: true,
    kind: "fields",
    selects: [],
    price: "",
    unit: "",
    brandRatesText: brandRatesToText(null),
    tmtBarBlocks: [],
    tmtRingBlocks: [],
  };
}

function shot(file) {
  const preview = URL.createObjectURL(file);
  return { key: preview, url: "", file, preview };
}

function brandNamesOf(item) {
  const field = (item.selects || []).find((f) => f.id === "brand" || /brand/i.test(f.label || ""));
  return field?.options?.length ? [...field.options] : cementBrands;
}

function fromItem(item, brand) {
  const title = item.title || "";
  const seed = defaultProductRate(title);
  const isSteelChart = item.kind === "tmt-bars" || item.kind === "tmt-rings" || title === "TMT Bars" || title === "TMT Rings";
  const seedPrice = isSteelChart
    ? item.ratePerKg ?? item.price ?? (title === "TMT Rings" ? tmtRingRatePerKg : seed?.price)
    : item.price ?? seed?.price;
  return {
    productId: item.productId || null,
    enquiryId: item.enquiryId || null,
    title,
    brands: item.brands || "",
    desc: item.desc || "",
    group: item.group || defaultGroupForTitle(title),
    brand: brand || "",
    brandEdit: brand || "",
    brandOrder: Array.isArray(item.brandOrder) ? item.brandOrder : null,
    baseImg: item.img || "",
    brandImgs: item.brandImgs || {},
    baseLogo: item.logo || "",
    brandLogos: item.brandLogos || {},
    logo: (() => {
      const src = brand ? expandChildMeta(item, brand).logo : item.logo;
      return src ? { key: src, url: src, file: null, preview: src } : null;
    })(),
    img: (() => {
      const src = brand ? expandChildMeta(item, brand).img : item.img;
      return src ? { key: src, url: src, file: null, preview: src } : null;
    })(),
    order: String(item.order ?? ""),
    quantity: item.quantity !== false,
    kind: item.kind || "fields",
    selects: (item.selects || []).map((field) => ({
      id: field.id,
      label: field.label || "",
      optionsText: (field.options || []).join("\n"),
      usePacks: Boolean(field.packs && Object.keys(field.packs).length),
      packsText: packsToText(field.packs),
      prices: Object.fromEntries(Object.entries(field.prices || {}).map(([k, v]) => [k, String(v)])),
    })),
    price: moneyText(seedPrice),
    unit: item.unit || seed?.unit || (isSteelChart ? "per kg" : ""),
    brandRatesText: brandRatesToText(item.brandRates, brandNamesOf(item)),
    tmtBarBlocks: barBlocksFromChart(barChartFor(item), item.ratePerKg ?? item.price ?? null),
    tmtRingBlocks: ringBlocksFromChart(ringChartFor(item), isPerKgUnit(item.unit || seed?.unit || (isSteelChart ? "per kg" : ""))),
  };
}

function optionList(field) {
  return [...new Set(String(field.optionsText || "").split("\n").map((o) => o.trim()).filter(Boolean))];
}

function toSelects(form) {
  if (form.kind !== "fields") return [];
  return form.selects
    .map((field) => {
      const options = String(field.optionsText || "")
        .split("\n")
        .map((opt) => opt.trim())
        .filter(Boolean);
      if (!options.length) return null;
      const next = {
        id: field.id,
        label: field.label.trim() || "Option",
        options,
      };
      const prices = {};
      for (const option of options) {
        const raw = String(field.prices?.[option] ?? "").replace(/,/g, "").trim();
        if (raw && Number.isFinite(Number(raw)) && Number(raw) >= 0) prices[option] = Number(raw);
      }
      if (Object.keys(prices).length) next.prices = prices;
      if (field.usePacks) {
        const packs = textToPacks(field.packsText);
        if (Object.keys(packs).length) next.packs = packs;
      }
      return next;
    })
    .filter(Boolean);
}

export default function CatalogueItemForm({ itemId = "" }) {
  const editing = Boolean(itemId);
  const router = useRouter();
  const [existingTitles, setExistingTitles] = useState([]);
  const [form, setForm] = useState(blank);
  const [categories, setCategories] = useState([]);
  const [ready, setReady] = useState(false);
  const [missing, setMissing] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([getProductCategories(), getCatalogueItems()]).then(
      ([cats, list]) => {
        if (!live) return;
        setCategories(cats);
        setExistingTitles((list || []).map((entry) => String(entry.title || "").trim().toLowerCase()));
        if (editing) {
          const item = (list || []).find(
            (entry) => entry.id === itemId || entry.productId === itemId || entry.enquiryId === itemId
          );
          if (!item) setMissing(true);
          else {
            const query = new URLSearchParams(window.location.search);
            setForm(fromItem(item, query.get("brand") || ""));
            if (query.get("added")) {
              setNoticeBad(false);
              setNotice("Added. You are now editing this item — use Save item for any changes, so it is not added twice.");
            }
          }
        } else if (cats[0]?.id) {
          setForm((current) => ({
            ...current,
            group: current.group || cats[0].id,
          }));
        }
        setReady(true);
      }
    );
    return () => {
      live = false;
    };
  }, [editing, itemId]);

  const set = (key) => (event) => {
    const value = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
  };

  const updateSelect = (id, patch) => {
    setForm((current) => ({
      ...current,
      selects: current.selects.map((field) => (field.id === id ? { ...field, ...patch } : field)),
    }));
  };

  const removeSelect = (id) => {
    setForm((current) => ({
      ...current,
      selects: current.selects.filter((field) => field.id !== id),
    }));
  };

  const onSave = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setNoticeBad(true);
      setNotice("A title is required.");
      return;
    }
    if (!editing && !form.productId && !form.enquiryId) {
      const key = form.title.trim().toLowerCase();
      if (existingTitles.includes(key)) {
        setNoticeBad(true);
        setNotice(`An item called "${form.title.trim()}" already exists. Open it from the Products list and use Edit, or give this one a different title.`);
        return;
      }
    }
    // Renaming one brand card: every place that stores the brand by name moves with it.
    const oldBrand = form.brand;
    const newBrand = oldBrand ? form.brandEdit.trim() : "";
    if (oldBrand && !newBrand) {
      setNoticeBad(true);
      setNotice("A card name is required.");
      return;
    }
    const renaming = Boolean(oldBrand && newBrand !== oldBrand);
    const cementItem = form.title.trim() === "Cement" || form.kind === "cement";
    const swap = (name) => (name === oldBrand ? newBrand : name);
    const brandField = form.selects.find((f) => f.id === "brand" || /brand/i.test(f.label || ""));
    if (renaming) {
      const siblings =
        form.kind === "tmt-bars"
          ? form.tmtBarBlocks.map((b) => b.brand)
          : form.kind === "tmt-rings"
            ? form.tmtRingBlocks.map((b) => b.brand)
            : cementItem && brandField
              ? brandField.optionsText.split("\n").map((l) => l.trim())
              : [];
      if (siblings.some((name) => name !== oldBrand && name.trim().toLowerCase() === newBrand.toLowerCase())) {
        setNoticeBad(true);
        setNotice(`There is already a card called "${newBrand}". Choose a different name.`);
        return;
      }
    }
    const barBlocks = renaming ? form.tmtBarBlocks.map((b) => ({ ...b, brand: swap(b.brand) })) : form.tmtBarBlocks;
    const ringBlocks = renaming ? form.tmtRingBlocks.map((b) => ({ ...b, brand: swap(b.brand) })) : form.tmtRingBlocks;
    const selectsRenamed =
      renaming && cementItem && brandField
        ? form.selects.map((f) =>
            f.id === brandField.id
              ? { ...f, optionsText: f.optionsText.split("\n").map((l) => (l.trim() === oldBrand ? newBrand : l)).join("\n") }
              : f
          )
        : form.selects;
    const ratesTextRenamed = renaming
      ? form.brandRatesText
          .split("\n")
          .map((line) => (line.split("=")[0].trim() === oldBrand ? `${newBrand} =${line.slice(line.indexOf("=") + 1)}` : line))
          .join("\n")
      : form.brandRatesText;
    const activeBrand = renaming ? newBrand : oldBrand;

    let tmtChart = null;
    if (form.kind === "tmt-bars" || form.kind === "tmt-rings") {
      const result =
        form.kind === "tmt-bars" ? barChartFromBlocks(barBlocks) : ringChartFromBlocks(ringBlocks, isPerKgUnit(form.unit));
      if (result.error) {
        setNoticeBad(true);
        setNotice(result.error);
        return;
      }
      tmtChart = result.chart;
    }
    setSaving(true);
    let img = form.img?.url || "";
    try {
      if (form.img?.file) {
        const uploaded = await uploadImage(form.img.file);
        img = uploaded.url;
      }
    } catch (error) {
      setSaving(false);
      setNoticeBad(true);
      setNotice(error.message || "Could not upload the photo. Try a smaller image.");
      return;
    }

    let logoUrl = form.logo?.url || "";
    try {
      if (form.logo?.file) {
        const uploaded = await uploadImage(form.logo.file);
        logoUrl = uploaded.url;
      }
    } catch (error) {
      setSaving(false);
      setNoticeBad(true);
      setNotice(error.message || "Could not upload the logo. Try a smaller image.");
      return;
    }

    const title = form.title.trim();
    // Editing one brand card: the photo belongs to that brand only.
    const imgBase = { ...form.brandImgs };
    const logoBase = { ...form.brandLogos };
    if (renaming) {
      delete imgBase[oldBrand];
      delete logoBase[oldBrand];
    }
    const brandImgs = form.brand ? { ...imgBase, [activeBrand]: img } : null;
    if (form.brand) img = form.baseImg;
    // The logo follows the photo: one brand card keeps its own logo.
    const brandLogos = form.brand ? { ...logoBase, [activeBrand]: logoUrl } : null;
    if (form.brand) logoUrl = form.baseLogo;
    const hasProduct = Boolean(form.productId || img);
    const price = parseMoney(form.price);
    const unit = form.unit.trim();
    const isCement = title === "Cement" || form.kind === "cement";
    const isSteelChart =
      form.kind === "tmt-bars" || form.kind === "tmt-rings" || title === "TMT Bars" || title === "TMT Rings";
    const saved = await saveCatalogueItem({
      productId: form.productId,
      enquiryId: form.enquiryId,
      product: hasProduct
        ? {
            title,
            brands: form.brands.trim(),
            desc: form.desc.trim(),
            img,
            icon: "hardware",
            group: form.group || "",
            order: form.order.trim() ? Number(form.order) : undefined,
            price,
            unit,
            ...(brandImgs ? { brandImgs } : {}),
            logo: logoUrl,
            ...(brandLogos ? { brandLogos } : {}),
            brandRates: isCement ? textToBrandRates(ratesTextRenamed, renaming ? { [newBrand]: oldBrand } : {}) : null,
            ...(renaming && Array.isArray(form.brandOrder) ? { brandOrder: form.brandOrder.map(swap) } : {}),
            ratePerKg: isSteelChart ? price : null,
            tmtChart,
          }
        : null,
      enquiry: {
        title,
        order: form.order.trim() ? Number(form.order) : undefined,
        quantity: Boolean(form.quantity),
        kind: form.kind,
        selects: toSelects({ ...form, selects: selectsRenamed }),
      },
    });

    setSaving(false);
    setNoticeBad(!saved?.persisted);
    setNotice(
      saved?.persisted
        ? "Saved. Updates the /products catalogue and the contact enquiry form."
        : "Could not save. Your desk session may have expired — log in again and retry."
    );
    if (saved?.persisted && !editing) {
      // Move to the item's own Edit page so a second click cannot add it again.
      const newId = saved.productId || saved.enquiryId;
      if (newId) {
        router.replace(`/agt-master/products/${encodeURIComponent(newId)}?added=1`);
        return;
      }
    }
    if (saved?.persisted && renaming) {
      // Keep the card's saved position under its new name.
      const kindKey = form.kind === "tmt-bars" ? "tmt-bar" : form.kind === "tmt-rings" ? "tmt-ring" : "cement";
      try {
        const orders = await getCardOrders();
        for (const [scope, keys] of Object.entries(orders || {})) {
          if (!Array.isArray(keys) || !keys.includes(`${kindKey}-${oldBrand}`)) continue;
          await saveCardOrder(scope, keys.map((key) => (key === `${kindKey}-${oldBrand}` ? `${kindKey}-${newBrand}` : key)));
        }
      } catch (error) {
        console.error(error);
      }
      window.history.replaceState(null, "", `?brand=${encodeURIComponent(newBrand)}`);
    }
    if (saved?.persisted) {
      setForm((current) => ({
        ...current,
        productId: saved.productId,
        enquiryId: saved.enquiryId,
        ...(form.brand
          ? {
              brand: activeBrand,
              brandEdit: activeBrand,
              brandImgs,
              baseImg: img,
              brandLogos,
              baseLogo: logoUrl,
              tmtBarBlocks: barBlocks,
              tmtRingBlocks: ringBlocks,
              selects: selectsRenamed,
              brandRatesText: ratesTextRenamed,
              brandOrder: renaming && Array.isArray(current.brandOrder) ? current.brandOrder.map(swap) : current.brandOrder,
            }
          : {}),
        img: (() => {
          const shown = form.brand ? brandImgs[activeBrand] : img;
          return shown ? { key: shown, url: shown, file: null, preview: shown } : null;
        })(),
        logo: (() => {
          const shown = form.brand ? brandLogos[activeBrand] : logoUrl;
          return shown ? { key: shown, url: shown, file: null, preview: shown } : null;
        })(),
      }));
    }
  };

  if (!ready) {
    return <p className="font-mono text-[14px] uppercase tracking-[0.16em] text-bone-600">Loading</p>;
  }

  if (missing) {
    return (
      <div>
        <p className="text-[18px] leading-relaxed text-bone-600">This item is not on the desk.</p>
        <Link href="/agt-master/products" className="btn btn-ghost mt-8">
          Back to products
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSave} className="relative border border-bone/15 border-t-4 border-t-steel bg-ink-800 p-6 md:p-10">
      <span className="pointer-events-none absolute inset-0" aria-hidden="true">
        <span className="absolute left-0 top-0 h-3 w-3 border-l border-t border-steel/70" />
        <span className="absolute right-0 top-0 h-3 w-3 border-r border-t border-steel/70" />
        <span className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-steel/70" />
        <span className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-steel/70" />
      </span>

      <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-bone/15 pb-8">
        <h2 className="font-display text-4xl uppercase leading-[0.9] tracking-[-0.02em] text-bone sm:text-5xl md:text-6xl">
          {editing ? "Edit item" : "Add item"}
        </h2>
        <Link href="/agt-master/products" className={`${GHOST} !px-5 !py-3`}>
          Back to products
        </Link>
      </div>

      <div className="grid items-stretch gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="relative flex flex-col overflow-hidden lg:col-span-6">
          <p
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 select-none font-display text-[72px] uppercase leading-none tracking-[-0.04em] text-bone/5 sm:text-[140px]"
          >
            Stock
          </p>

          {form.brand ? (
            <div className="relative z-[1] mb-8 block">
              <label>
                <span className={LABEL}>Title — this card</span>
                <input
                  className={TITLE_FIELD}
                  value={form.brandEdit}
                  onChange={(e) => setForm({ ...form, brandEdit: e.target.value })}
                  placeholder="Card name"
                />
              </label>
              <p className="mt-3 max-w-[56ch] text-sm leading-relaxed text-bone-600">
                {form.kind === "tmt-rings" ? `Shown on /products as “${form.brandEdit.trim() || form.brand} Rings”. ` : ""}
                Renaming changes this card everywhere: /products, the contact form and the chart or dropdown it belongs to. This card is one brand inside the <strong>{form.title}</strong> product.{" "}
                {/* Plain link on purpose: a full page load drops the ?brand= scope. */}
                <a href={`/agt-master/products/${encodeURIComponent(itemId)}`} className="underline underline-offset-4">
                  Edit the whole {form.title} product
                </a>{" "}
                to add a brand or change the product title.
              </p>
            </div>
          ) : (
            <label className="relative z-[1] mb-8 block">
              <span className={LABEL}>Title</span>
              <input
                className={TITLE_FIELD}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Cement"
              />
            </label>
          )}

          <label className="relative z-[1] mb-8 block">
            <span className={LABEL}>Brands line — homepage & catalogue</span>
            <input
              className={FIELD}
              placeholder="Ramco · UltraTech · Dalmia"
              value={form.brands}
              onChange={(e) => setForm({ ...form, brands: e.target.value })}
            />
          </label>

          <label className="relative z-[1] mb-8 block">
            <span className={LABEL}>Short note — homepage & catalogue</span>
            <textarea
              className={`${FIELD} min-h-[96px] resize-y`}
              rows={3}
              placeholder="Optional description"
              value={form.desc}
              onChange={(e) => setForm({ ...form, desc: e.target.value })}
            />
          </label>

          <label className="relative z-[1] mb-8 block">
            <span className={LABEL}>Category — /products filter</span>
            <select className={`${FIELD} cursor-pointer`} value={form.group} onChange={set("group")}>
              {categories.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <span className="mt-2 block text-sm text-bone-600">
              Add or rename categories on the Products & Enquiry list page.
            </span>
          </label>

          {form.brand ? null : (
            <label className="relative z-[1] mb-8 block">
              <span className={LABEL}>Catalogue order</span>
              <input
                className={FIELD}
                type="number"
                min="1"
                step="1"
                value={form.order}
                onChange={set("order")}
                placeholder="Auto"
              />
              <span className="mt-2 block text-sm text-bone-600">
                Lower numbers appear first. You can also drag order with ↑ ↓ on the products list.
              </span>
            </label>
          )}

          <div className="relative z-[1] mb-2">
            <p className={LABEL}>Rate — /products catalogue</p>
            <p className="mt-2 text-sm leading-relaxed text-bone-600">
              {form.title.trim() === "Cement"
                ? "Set a selling price per cement brand (one line each). Shown on /products."
                : form.kind === "tmt-bars" ||
                    form.kind === "tmt-rings" ||
                    form.title.trim() === "TMT Bars" ||
                    form.title.trim() === "TMT Rings"
                  ? form.kind === "tmt-rings" || form.title.trim() === "TMT Rings"
                    ? "Selling rate per kg. The Unit decides what the card shows: type \"per kg\" to show the rate per kg, or \"per piece\" (or anything else) to show the price of one ring, worked out from its weight."
                    : "Default selling rate per kg. Used for any size that has no rate of its own in the chart below."
                  : "Selling price shown on the product card. Leave blank to use the seed default."}
            </p>
          </div>

          {form.title.trim() === "Cement" && form.brand ? (
            <label className="relative z-[1] mb-8 block max-w-[320px]">
              <span className={LABEL}>Rate — {form.brand} (₹ per bag)</span>
              <input
                className={FIELD}
                inputMode="decimal"
                placeholder="e.g. 380"
                value={rateOfBrand(form.brandRatesText, form.brand)}
                onChange={(e) =>
                  setForm({ ...form, brandRatesText: withBrandRate(form.brandRatesText, form.brand, e.target.value) })
                }
              />
              <span className="mt-2 block text-sm leading-relaxed text-bone-600">
                Only this brand&apos;s rate. The other cement brands keep their own rates; change them on their cards.
              </span>
            </label>
          ) : form.title.trim() === "Cement" ? (
            <label className="relative z-[1] mb-8 block">
              <span className={LABEL}>Brand rates (₹ per bag)</span>
              <textarea
                className={`${AREA} mt-2 min-h-[180px]`}
                rows={8}
                value={form.brandRatesText}
                onChange={(e) => setForm({ ...form, brandRatesText: e.target.value })}
                placeholder={"Ultratech PPC = 390\nRamco Supercrete = 380"}
              />
            </label>
          ) : (
            <div className="relative z-[1] mb-8 grid gap-6 sm:grid-cols-2">
              <label className="block">
                <span className={LABEL}>Selling rate (₹)</span>
                <input
                  className={FIELD}
                  inputMode="decimal"
                  placeholder="e.g. 88"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </label>
              <label className="block">
                <span className={LABEL}>Unit</span>
                <input
                  className={FIELD}
                  placeholder="per piece / per kg / per bag…"
                  value={form.unit}
                  onChange={(e) => {
                    const unit = e.target.value;
                    setForm((current) => {
                      const flips = isPerKgUnit(current.unit) !== isPerKgUnit(unit);
                      return {
                        ...current,
                        unit,
                        tmtRingBlocks: flips ? convertRingPrices(current.tmtRingBlocks, isPerKgUnit(unit)) : current.tmtRingBlocks,
                      };
                    });
                  }}
                />
              </label>
            </div>
          )}
        </div>

        <div className="flex flex-col lg:col-span-6">
          <p className={LABEL}>{form.brand ? `Photo — ${form.brand} card only` : "Photo — homepage & /products"}</p>
          <p className="mt-2 text-sm leading-relaxed text-bone-600">
            With a photo, the item appears on the /products catalogue (the homepage strip is edited separately under Home Products). Dropdowns below drive contact and product options.
          </p>
          <div
            className={
              form.img
                ? `${WELL_FULL} on-dark aspect-[4/3] max-h-[520px] w-full bg-ink`
                : `${WELL_EMPTY} aspect-[4/3] max-h-[520px] w-full`
            }
          >
            {form.img ? (
              <>
                <Cover
                  src={form.img.preview}
                  alt=""
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  fit="contain"
                  className="absolute inset-0"
                />
                <button
                  type="button"
                  className={`${GHOST} !absolute !right-2 !top-2 z-10 !px-3 !py-1.5`}
                  onClick={() => {
                    if (form.img?.file && form.img.preview?.startsWith("blob:")) {
                      URL.revokeObjectURL(form.img.preview);
                    }
                    setForm((current) => ({ ...current, img: null }));
                  }}
                >
                  Remove
                </button>
              </>
            ) : (
              <p className={WELL_COPY}>Photo appears here</p>
            )}
          </div>
          <label className="mt-3 inline-flex cursor-pointer">
            <span className={`${GHOST} !px-5 !py-2.5`}>Choose file</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (form.img?.file && form.img.preview?.startsWith("blob:")) {
                  URL.revokeObjectURL(form.img.preview);
                }
                setForm((current) => ({ ...current, img: shot(file) }));
              }}
            />
          </label>

          <p className={`${LABEL} mt-8`}>{form.brand ? `Logo — ${form.brand} card only` : "Logo — small badge on the card"}</p>
          <p className="mt-2 text-sm leading-relaxed text-bone-600">
            Optional. Shows as a small badge in the top-left corner of the photo on /products. A PNG with a transparent or white background works best.
          </p>
          <div
            className={
              form.logo
                ? `${WELL_FULL} aspect-[3/1] max-h-[160px] w-full max-w-[420px] bg-white`
                : `${WELL_EMPTY} aspect-[3/1] max-h-[160px] w-full max-w-[420px]`
            }
          >
            {form.logo ? (
              <>
                <Cover
                  src={form.logo.preview}
                  alt=""
                  sizes="420px"
                  fit="contain"
                  className="absolute inset-0 p-2"
                />
                <button
                  type="button"
                  className={`${GHOST} !absolute !right-2 !top-2 z-10 !px-3 !py-1.5`}
                  onClick={() => {
                    if (form.logo?.file && form.logo.preview?.startsWith("blob:")) {
                      URL.revokeObjectURL(form.logo.preview);
                    }
                    setForm((current) => ({ ...current, logo: null }));
                  }}
                >
                  Remove
                </button>
              </>
            ) : (
              <p className={WELL_COPY}>Logo appears here</p>
            )}
          </div>
          <label className="mt-3 inline-flex cursor-pointer">
            <span className={`${GHOST} !px-5 !py-2.5`}>Choose logo file</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label="Logo file"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (form.logo?.file && form.logo.preview?.startsWith("blob:")) {
                  URL.revokeObjectURL(form.logo.preview);
                }
                setForm((current) => ({ ...current, logo: shot(file) }));
              }}
            />
          </label>
        </div>
      </div>

      <div className="mt-14 border-t border-bone/15 pt-10">
        <h3 className="font-display text-2xl uppercase tracking-wide text-bone">Contact enquiry</h3>
        <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-bone-600">
          These dropdowns and the quantity field appear when this item is picked on the contact page.
        </p>

        <label className="mt-8 flex items-end gap-3 pb-3">
          <input
            type="checkbox"
            checked={form.quantity}
            onChange={set("quantity")}
            className="h-5 w-5 accent-[rgb(var(--c-steel))]"
          />
          <span className={LABEL}>Show quantity field</span>
        </label>

        <fieldset className="mt-8">
          <legend className={`${LABEL} mb-4`}>Field type</legend>
          <div className="flex flex-wrap gap-3">
            {[
              { value: "fields", label: "Custom dropdowns" },
              { value: "tmt-bars", label: "TMT bars (weight chart)" },
              { value: "tmt-rings", label: "TMT rings (weight chart)" },
            ].map((choice) => (
              <label
                key={choice.value}
                className={`btn btn-ghost cursor-pointer !px-4 !py-2.5 text-[14px] tracking-[0.1em] ${
                  form.kind === choice.value ? "!border-steel !bg-steel !text-white" : ""
                }`}
              >
                <input
                  type="radio"
                  name="kind"
                  value={choice.value}
                  checked={form.kind === choice.value}
                  onChange={set("kind")}
                  className="sr-only"
                />
                {choice.label}
              </label>
            ))}
          </div>
          {form.kind !== "fields" ? (
            <p className="mt-4 max-w-[56ch] text-sm leading-relaxed text-bone-600">
              The size and weight chart for this product is edited below. It drives the /products card and the contact form.
            </p>
          ) : null}
        </fieldset>

        {form.kind === "fields" ? (
          <div className="mt-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className={LABEL}>Dropdowns</p>
              <button
                type="button"
                className="btn btn-ghost !px-4 !py-2.5"
                onClick={() => setForm((current) => ({ ...current, selects: [...current.selects, blankSelect()] }))}
              >
                Add dropdown
              </button>
            </div>

            {!form.selects.length ? (
              <p className="border border-dashed border-bone/15 px-4 py-6 text-sm text-bone-600">
                No dropdowns yet. Add one for brand, pack size, variant, or any category you need.
              </p>
            ) : (
              <ul className="space-y-6">
                {form.selects.map((field, index) => (
                  <li key={field.id} className="border border-bone/10 bg-ink p-5 md:p-6">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <p className="font-mono text-[14px] uppercase tracking-[0.16em] text-bone-600">
                        Dropdown {String(index + 1).padStart(2, "0")}
                      </p>
                      <button type="button" className="btn btn-ghost !px-4 !py-2" onClick={() => removeSelect(field.id)}>
                        Remove
                      </button>
                    </div>

                    <label className="block">
                      <span className={LABEL}>Label</span>
                      <input
                        className={FIELD}
                        value={field.label}
                        onChange={(e) => updateSelect(field.id, { label: e.target.value })}
                        placeholder="e.g. Cement brand"
                      />
                    </label>

                    <label className="mt-6 block">
                      <span className={LABEL}>Options — one per line</span>
                      <textarea
                        className={AREA}
                        rows={5}
                        value={field.optionsText}
                        onChange={(e) => updateSelect(field.id, { optionsText: e.target.value })}
                        placeholder={"Ultratech PPC\nDalmia PPC\nRamco PPC"}
                      />
                    </label>

                    {optionList(field).length ? (
                      <div className="mt-6">
                        <span className={LABEL}>Price for each option (₹) — optional</span>
                        <p className="mt-1 text-sm text-bone-600">
                          Leave blank to use the product rate. Fill it where sizes cost differently.
                        </p>
                        <ul className="mt-3 max-w-md divide-y divide-bone/10 border border-bone/10">
                          {optionList(field).map((option) => (
                            <li key={option} className="flex items-center gap-4 px-4 py-3">
                              <span className="min-w-0 flex-1 truncate text-[16px] text-bone">{option}</span>
                              <input
                                className="w-28 shrink-0 border-b border-bone/25 bg-transparent px-0 py-2 text-[16px] text-bone outline-none placeholder:text-bone-600 focus:border-steel"
                                inputMode="decimal"
                                value={field.prices?.[option] ?? ""}
                                onChange={(e) =>
                                  updateSelect(field.id, { prices: { ...(field.prices || {}), [option]: e.target.value } })
                                }
                                placeholder="₹"
                                aria-label={`Price for ${option}`}
                              />
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    <label className="mt-6 flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={field.usePacks}
                        onChange={(e) => updateSelect(field.id, { usePacks: e.target.checked })}
                        className="h-5 w-5 accent-[rgb(var(--c-steel))]"
                      />
                      <span className={LABEL}>Pack sizes depend on the chosen option</span>
                    </label>

                    {field.usePacks ? (
                      <label className="mt-4 block">
                        <span className={LABEL}>Packs — one line each: Option = 1L, 5L</span>
                        <textarea
                          className={AREA}
                          rows={4}
                          value={field.packsText}
                          onChange={(e) => updateSelect(field.id, { packsText: e.target.value })}
                          placeholder={"Weather Pro = 1L, 5L, 20L\nSeal & Dry SBR = 1L, 5L"}
                        />
                      </label>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <TmtChartEditor
            kind={form.kind}
            blocks={form.kind === "tmt-bars" ? form.tmtBarBlocks : form.tmtRingBlocks}
            onChange={(next) =>
              setForm((current) =>
                form.kind === "tmt-bars" ? { ...current, tmtBarBlocks: next } : { ...current, tmtRingBlocks: next }
              )
            }
            scopeBrand={form.brand}
            ringRate={form.price}
            ringUnit={form.unit}
          />
        )}
      </div>

      {notice ? (
        <p className={`mt-8 font-mono text-[14px] uppercase tracking-[0.14em] ${noticeBad ? "text-sand" : "text-steel"}`}>
          {notice}
        </p>
      ) : null}

      <div className="mt-10 flex flex-wrap gap-3 border-t border-bone/15 pt-8">
        <button type="submit" className="btn btn-solid !px-8 !py-4" disabled={saving}>
          {saving ? "Saving" : editing ? "Save item" : "Add item"}
        </button>
        <Link href="/agt-master/products" className="btn btn-ghost !px-8 !py-4">
          Cancel
        </Link>
      </div>
    </form>
  );
}
