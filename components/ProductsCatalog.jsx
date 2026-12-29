"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  formatInr,
  resolveCementRate,
  resolveProductRate,
  tmtBarOptions,
  tmtRingOptions,
  tmtRingRatePerKg,
  tmtUnit,
} from "@/data/catalog";
import { getCardOrders, getCatalogueItems, getProductCategories } from "@/lib/api";
import { buildProductCards, sortCardsByOrder } from "@/lib/build-product-cards";
import { barRatePerKg } from "@/lib/tmt-chart";
import { withAllFilter } from "@/data/product-categories";

const QUOTE_KEY = "agt.quote.v1";

function loadQuote() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(QUOTE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveQuote(items) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(QUOTE_KEY, JSON.stringify(items));
  window.sessionStorage.setItem(QUOTE_KEY, JSON.stringify(items));
}

function fieldClass() {
  return "w-full min-w-0 rounded-lg border border-bone/15 bg-ink-700 px-2.5 py-2.5 text-base text-bone outline-none focus:border-steel sm:px-3 sm:text-sm";
}

function FieldLabel({ children }) {
  return (
    <span className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-bone-500 sm:text-[12px] sm:tracking-[0.14em]">
      {children}
    </span>
  );
}

function RateValue({ price, unit }) {
  return (
    <div className={`${fieldClass()} flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5`}>
      <span className="font-semibold text-steel">{price || "—"}</span>
      {price && unit ? (
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-bone-500 sm:text-[11px] sm:tracking-[0.1em]">
          {unit}
        </span>
      ) : null}
    </div>
  );
}

/** "per kg" -> "kg" for a quote line such as "Qty 5 kg". */
function quoteUnit(unit) {
  const text = String(unit || "").replace(/^\s*per\s+/i, "").trim();
  return text || "units";
}

function AddQuoteButton({ onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-steel px-4 py-3 font-mono text-[13px] font-semibold uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <span aria-hidden>+</span> Add to Quote
    </button>
  );
}

function CardShell({ img, logo, title, desc, children }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-bone/10 bg-ink transition-[border-color,box-shadow] duration-300 hover:border-steel/55 hover:shadow-[0_0_0_1px_rgb(var(--c-steel)/0.35),0_0_28px_rgb(var(--c-steel)/0.22)]">
      <div className="relative aspect-[5/3] overflow-hidden border-b border-bone/10 bg-ink-700">
        {img ? (
          <Image
            src={img}
            alt={title}
            fill
            sizes="(max-width:768px) 100vw, 33vw"
            className="object-contain p-4"
          />
        ) : null}
        {logo ? (
          <div className={`absolute left-3 top-3 bg-white/95 shadow-sm ${logo.includes("agni") ? "rounded-sm p-1.5" : "rounded-md p-2"}`}>
            <Image
              src={logo}
              alt=""
              width={140}
              height={56}
              className={`w-auto object-contain ${logo.includes("agni") ? "h-7" : "h-12 sm:h-14"}`}
            />
          </div>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="font-display text-[20px] leading-tight text-bone sm:text-[22px]">{title}</h3>
        {desc ? <p className="mt-1 text-[13px] leading-relaxed text-bone-500">{desc}</p> : null}
        <div className="mt-4 flex flex-1 flex-col sm:mt-5">{children}</div>
      </div>
    </article>
  );
}

function TmtBarCard({ item, onAdd }) {
  const brand = item.title;
  const chart = item.chart || tmtBarOptions[brand] || {};
  const sizes = Object.keys(chart);
  const [size, setSize] = useState(sizes[0] || "8");
  const [qty, setQty] = useState("1");
  const row = chart[size];
  const price = formatInr(barRatePerKg(row, item.ratePerKg, brand, size));

  return (
    <CardShell img={item.img} logo={item.logo} title={item.title} desc={item.desc}>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <label className="block min-w-0">
          <FieldLabel>Size (mm)</FieldLabel>
          <select className={fieldClass()} value={size} onChange={(e) => setSize(e.target.value)}>
            {sizes.map((mm) => (
              <option key={mm} value={mm}>
                {mm} mm
              </option>
            ))}
          </select>
        </label>
        <div className="min-w-0">
          <FieldLabel>Weight / Rod</FieldLabel>
          <div className={`${fieldClass()} flex items-center text-bone-600`}>
            {row?.weight != null ? `${row.weight} kg` : "—"}
          </div>
        </div>
        <div className="min-w-0">
          <FieldLabel>Rate</FieldLabel>
          <RateValue price={price} unit={tmtUnit} />
        </div>
        <label className="block min-w-0">
          <FieldLabel>Quantity (Rods)</FieldLabel>
          <input
            type="number"
            min="1"
            className={fieldClass()}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </label>
      </div>
      <div className="mt-auto pt-5">
        <AddQuoteButton
          disabled={!qty || Number(qty) < 1}
          onClick={() =>
            onAdd({
              id: `tmt-bar-${brand}-${size}-${Date.now()}`,
              title: "TMT Bars",
              brand,
              size: `${size} mm`,
              weight: row?.weight != null ? `${row.weight} kg/rod` : "",
              qty: String(qty),
              unit: "rods",
            })
          }
        />
      </div>
    </CardShell>
  );
}

function TmtRingCard({ item, onAdd }) {
  const brand = item.ringKey;
  const ringChart = useMemo(() => item.ringChart || tmtRingOptions[brand] || {}, [item.ringChart, brand]);
  const barSizes = Object.keys(ringChart);
  const [barMm, setBarMm] = useState(barSizes[0] || "8");
  const sizeMap = ringChart[barMm] || {};
  const sizes = Object.keys(sizeMap);
  const [size, setSize] = useState(sizes[0] || "");
  const [qty, setQty] = useState("1");

  useEffect(() => {
    const next = Object.keys(ringChart[barMm] || {});
    if (!next.includes(size)) setSize(next[0] || "");
  }, [ringChart, barMm, size]);

  const weight = sizeMap[size]?.weight;
  const overrideKg = item.ratePerKg != null ? Number(item.ratePerKg) : null;
  const perKg = Number.isFinite(overrideKg) ? overrideKg : tmtRingRatePerKg;
  const ownPrice = sizeMap[size]?.price;
  const piecePrice =
    ownPrice != null && Number.isFinite(Number(ownPrice))
      ? Number(ownPrice)
      : weight != null
        ? Number((weight * perKg).toFixed(2))
        : null;
  // The unit the desk typed decides what the Rate box shows: "per kg" -> the rate per kg, anything else
  // (per piece, per ring, ...) -> the price of one ring, labelled with the desk's own words.
  const adminUnit = String(item.unit || "").trim();
  const perKgUnit = /kg|kilo/i.test(adminUnit);
  // A ring size with its own piece price still follows the unit: per kg = that price divided by the weight.
  const kgRate =
    ownPrice != null && Number.isFinite(Number(ownPrice)) && weight > 0
      ? Number((Number(ownPrice) / weight).toFixed(2))
      : perKg;
  const price = formatInr(perKgUnit && Number.isFinite(kgRate) && kgRate > 0 ? kgRate : piecePrice);
  const rateUnit = perKgUnit ? adminUnit : adminUnit || "per piece";

  return (
    <CardShell img={item.img} logo={item.logo} title={item.title} desc={item.desc}>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {barSizes.length <= 1 ? (
          <div className="min-w-0">
            <FieldLabel>Bar (mm)</FieldLabel>
            <div className={`${fieldClass()} flex items-center text-bone-600`}>{barMm} mm</div>
          </div>
        ) : (
          <label className="block min-w-0">
            <FieldLabel>Bar (mm)</FieldLabel>
            <select className={fieldClass()} value={barMm} onChange={(e) => setBarMm(e.target.value)}>
              {barSizes.map((mm) => (
                <option key={mm} value={mm}>
                  {mm} mm
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block min-w-0">
          <FieldLabel>Size</FieldLabel>
          <select className={fieldClass()} value={size} onChange={(e) => setSize(e.target.value)}>
            {sizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <div className="min-w-0">
          <FieldLabel>Weight</FieldLabel>
          <div className={`${fieldClass()} flex items-center text-bone-600`}>
            {weight != null ? `${weight} kg` : "—"}
          </div>
        </div>
        <div className="min-w-0">
          <FieldLabel>Rate</FieldLabel>
          <RateValue price={price} unit={rateUnit} />
        </div>
        <label className="col-span-2 block min-w-0">
          <FieldLabel>Quantity</FieldLabel>
          <input
            type="number"
            min="1"
            className={fieldClass()}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </label>
      </div>
      <div className="mt-auto pt-5">
        <AddQuoteButton
          disabled={!qty || Number(qty) < 1 || !size}
          onClick={() =>
            onAdd({
              id: `tmt-ring-${brand}-${barMm}-${size}-${Date.now()}`,
              title: "TMT Rings",
              brand,
              size: `${barMm} mm · ${size}`,
              weight: weight != null ? `${weight} kg` : "",
              qty: String(qty),
              unit: "pcs",
            })
          }
        />
      </div>
    </CardShell>
  );
}

function CementCard({ item, onAdd }) {
  const [qty, setQty] = useState("1");
  const rate = resolveCementRate(item.brand, item.brandRates);
  const price = formatInr(rate.price);

  return (
    <CardShell img={item.img} logo={item.logo} title={item.title} desc={item.desc}>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <div className="min-w-0">
          <FieldLabel>Rate / Bag</FieldLabel>
          <RateValue price={price} unit={rate.unit} />
        </div>
        <label className="block min-w-0">
          <FieldLabel>Quantity (Bags)</FieldLabel>
          <input
            type="number"
            min="1"
            className={fieldClass()}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </label>
      </div>
      <div className="mt-auto pt-5">
        <AddQuoteButton
          disabled={!qty || Number(qty) < 1}
          onClick={() =>
            onAdd({
              id: `cement-${item.brand}-${Date.now()}`,
              title: "Cement",
              brand: item.brand,
              size: "",
              weight: "",
              qty: String(qty),
              unit: "bags",
            })
          }
        />
      </div>
    </CardShell>
  );
}

function SimpleCard({ item, onAdd }) {
  const options = item.options || [];
  const [option, setOption] = useState(options[0] || "");
  const [qty, setQty] = useState("1");
  const rate = resolveProductRate(item);
  const optionPrice = item.optionPrices?.[option];
  const price = formatInr(optionPrice != null && Number.isFinite(Number(optionPrice)) ? Number(optionPrice) : rate.price);

  return (
    <CardShell img={item.img} logo={item.logo} title={item.title} desc={item.desc}>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {options.length ? (
          <label className="col-span-2 block min-w-0">
            <FieldLabel>{item.optionLabel || "Option"}</FieldLabel>
            <select className={fieldClass()} value={option} onChange={(e) => setOption(e.target.value)}>
              {options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="min-w-0">
          <FieldLabel>Rate</FieldLabel>
          <RateValue price={price} unit={rate.unit} />
        </div>
        <label className="block min-w-0">
          <FieldLabel>Quantity</FieldLabel>
          <input
            type="number"
            min="1"
            className={fieldClass()}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </label>
      </div>
      <div className="mt-auto pt-5">
        <AddQuoteButton
          disabled={!qty || Number(qty) < 1}
          onClick={() =>
            onAdd({
              id: `${item.id}-${option || "std"}-${Date.now()}`,
              title: item.title,
              brand: option || "",
              size: "",
              weight: "",
              qty: String(qty),
              unit: quoteUnit(rate.unit),
            })
          }
        />
      </div>
    </CardShell>
  );
}

function QuoteDock({ items, open, setOpen, onRemove, onClear }) {
  const count = items.length;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 left-4 z-50 inline-flex max-w-[calc(100vw-5.75rem)] items-center gap-2 rounded-lg bg-steel px-4 py-3.5 font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-white shadow-lg sm:bottom-6 sm:left-auto sm:right-5 sm:max-w-none sm:gap-2.5 sm:px-5 sm:text-[13px] md:bottom-8 md:right-8"
      >
        My Quote ({count})
      </button>
      {open ? (
        <div className="fixed inset-0 z-[60]">
          <button type="button" aria-label="Close quote" className="absolute inset-0 bg-ink/70" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[min(88vh,640px)] w-full flex-col rounded-t-2xl border-t border-bone/10 bg-ink-800 pb-[env(safe-area-inset-bottom)] md:inset-x-auto md:bottom-8 md:right-8 md:max-h-[80vh] md:w-[420px] md:rounded-xl md:border md:pb-0">
            <div className="flex items-center justify-between border-b border-bone/10 px-4 py-4 sm:px-5">
              <p className="font-mono text-[13px] font-semibold uppercase tracking-[0.16em] text-bone">
                My Quote ({count})
              </p>
              <button type="button" onClick={() => setOpen(false)} className="min-h-11 px-2 font-mono text-[13px] uppercase tracking-[0.12em] text-bone-500">
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
              {count === 0 ? (
                <p className="text-sm text-bone-500">No items yet.</p>
              ) : (
                <ul className="space-y-3">
                  {items.map((item) => (
                    <li key={item.id} className="rounded-lg border border-bone/10 bg-ink p-3.5 sm:p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display text-lg text-bone">{item.title}</p>
                          <p className="mt-1 break-words text-[13px] text-bone-500">
                            {[item.brand, item.size, item.weight].filter(Boolean).join(" · ")}
                          </p>
                          <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.12em] text-bone-600">
                            Qty {item.qty} {item.unit}
                          </p>
                        </div>
                        <button type="button" onClick={() => onRemove(item.id)} className="shrink-0 min-h-11 font-mono text-[12px] uppercase text-bone-500">
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="space-y-3 border-t border-bone/10 p-4 sm:p-5">
              {count ? (
                <button
                  type="button"
                  onClick={onClear}
                  className="w-full rounded-lg border border-bone/15 px-4 py-2.5 font-mono text-[13px] font-semibold uppercase tracking-[0.12em] text-bone-600"
                >
                  Clear quote
                </button>
              ) : null}
              <Link
                href="/contact#enquiry"
                onClick={() => setOpen(false)}
                className="btn btn-solid !flex w-full !justify-center !px-4 !py-3 text-[13px]"
              >
                Send enquiry
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export default function ProductsCatalog() {
  const [filter, setFilter] = useState("all");
  const [quote, setQuote] = useState([]);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [items, setItems] = useState([]);
  const [filters, setFilters] = useState(() => withAllFilter([]));
  const [cardOrders, setCardOrders] = useState({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setQuote(loadQuote());
  }, []);

  useEffect(() => {
    let live = true;
    Promise.all([getCatalogueItems(), getProductCategories(), getCardOrders()]).then(([catalogue, categories, orders]) => {
      if (!live) return;
      setCardOrders(orders || {});
      setFilters(withAllFilter(categories));
      setItems(buildProductCards(catalogue, categories));
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, []);

  const list = useMemo(() => {
    if (filter === "all") return sortCardsByOrder(items, cardOrders.all);
    return sortCardsByOrder(
      items.filter((item) => item.group === filter),
      cardOrders[filter]
    );
  }, [filter, items, cardOrders]);

  const visibleFilters = useMemo(() => {
    const used = new Set(items.map((item) => item.group));
    return filters.filter((f) => f.id === "all" || used.has(f.id));
  }, [filters, items]);

  useEffect(() => {
    if (!ready) return;
    if (filter !== "all" && !visibleFilters.some((f) => f.id === filter)) {
      setFilter("all");
    }
  }, [ready, filter, visibleFilters]);

  const addToQuote = useCallback((item) => {
    setQuote((prev) => {
      const next = [...prev, item];
      saveQuote(next);
      return next;
    });
    setToast("Added to quote");
    window.setTimeout(() => setToast(""), 1800);
  }, []);

  return (
    <>
      <section className="bg-ink-800 pb-36 pt-24 sm:pt-28 md:pb-32 md:pt-36">
        <div className="mx-auto max-w-[1680px] px-4 sm:px-5 md:px-10">
          <div className="border-b border-bone/10 pb-6 sm:pb-8">
            <p className="eyebrow mb-3">Our range</p>
            <h2 className="display max-w-[18ch] text-[clamp(2rem,8vw,2.75rem)] leading-[1.05] text-bone md:text-[2.4vw]">
              What we stock.
            </h2>
            <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-bone-600 sm:mt-4">
              Browse the full range on one page — pick size and quantity, add lines to your quote,
              then send an enquiry when you are ready to load.
            </p>
          </div>

          <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto overscroll-x-contain px-4 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] sm:mx-0 sm:mt-8 sm:px-0 [&::-webkit-scrollbar]:hidden">
            {visibleFilters.map((f) => {
              const on = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`shrink-0 rounded-lg border px-3.5 py-2.5 font-mono text-[12px] font-semibold uppercase tracking-[0.1em] transition-[border-color,box-shadow,color] duration-300 sm:px-5 sm:text-[13px] sm:tracking-[0.12em] md:text-[14px] ${
                    on
                      ? "border-steel bg-steel text-white shadow-[0_0_0_1px_rgb(var(--c-steel)/0.35),0_0_20px_rgb(var(--c-steel)/0.18)]"
                      : "border-bone/15 bg-ink text-bone-600 hover:border-steel/55 hover:text-bone hover:shadow-[0_0_0_1px_rgb(var(--c-steel)/0.35),0_0_20px_rgb(var(--c-steel)/0.22)]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {!ready ? (
              <p className="font-mono text-[13px] uppercase tracking-[0.14em] text-bone-500 sm:col-span-2 xl:col-span-3">
                Loading catalogue…
              </p>
            ) : list.length === 0 ? (
              <p className="text-[16px] text-bone-500 sm:col-span-2 xl:col-span-3">
                No products in this filter yet. Add or edit items in the admin desk.
              </p>
            ) : (
              list.map((item, index) => {
                const card =
                  item.kind === "tmt-bar" ? <TmtBarCard item={item} onAdd={addToQuote} />
                  : item.kind === "tmt-ring" ? <TmtRingCard item={item} onAdd={addToQuote} />
                  : item.kind === "cement" ? <CementCard item={item} onAdd={addToQuote} />
                  : <SimpleCard item={item} onAdd={addToQuote} />;
                const startsVarious =
                  filter === "all" &&
                  item.group === "product-categories" &&
                  !list.slice(0, index).some((c) => c.group === "product-categories");
                return (
                  <Fragment key={item.id}>
                    {startsVarious ? (
                      <h3 className="mt-6 border-b border-bone/10 pb-3 font-display text-[26px] uppercase tracking-wide text-bone sm:col-span-2 xl:col-span-3 sm:text-[30px]">
                        Various products
                      </h3>
                    ) : null}
                    {card}
                  </Fragment>
                );
              })
            )}
          </div>
        </div>
      </section>

      <QuoteDock
        items={quote}
        open={quoteOpen}
        setOpen={setQuoteOpen}
        onRemove={(id) => {
          setQuote((prev) => {
            const next = prev.filter((item) => item.id !== id);
            saveQuote(next);
            return next;
          });
        }}
        onClear={() => {
          setQuote([]);
          saveQuote([]);
        }}
      />

      {toast ? (
        <div className="fixed bottom-24 left-1/2 z-50 w-[min(92vw,22rem)] -translate-x-1/2 rounded-lg border border-bone/15 bg-ink px-4 py-3 text-center font-mono text-[12px] uppercase tracking-[0.12em] text-bone shadow-lg sm:w-auto sm:px-5 sm:text-[13px] md:bottom-10">
          {toast}
        </div>
      ) : null}
    </>
  );
}
