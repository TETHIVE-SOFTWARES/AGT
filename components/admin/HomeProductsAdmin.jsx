"use client";

import { useEffect, useRef, useState } from "react";
import AdminNav from "@/components/admin/AdminNav";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import Cover from "@/components/Cover";
import {
  createHomeSlide,
  deleteHomeSlide,
  getHomeSlides,
  updateHomeSlide,
  uploadImage,
} from "@/lib/api";

const ICONS = [
  "cement", "tmt", "rings", "wire", "jalli", "msand", "psand", "bricks", "blocks", "paints",
  "waterproof", "doors", "bitu", "compound", "weather", "sealdry", "hiflex", "tile", "window",
  "gate", "hardware",
];

const FIELD =
  "mt-2 w-full border-b border-bone/25 bg-transparent py-3 text-[18px] text-bone outline-none focus:border-steel";
const LABEL = "font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-600";

const empty = { id: null, title: "", icon: "hardware", img: "", file: null, preview: "", position: "" };

export default function HomeProductsAdmin() {
  const [slides, setSlides] = useState([]);
  const [form, setForm] = useState(null);
  const [pending, setPending] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [bad, setBad] = useState(false);
  const fileRef = useRef(null);

  const flash = (message, isBad = false) => {
    setBad(isBad);
    setNotice(message);
  };

  const load = async () => {
    setSlides(await getHomeSlides());
    setDirty(false);
  };

  useEffect(() => {
    load();
  }, []);

  const move = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    [next[index], next[target]] = [next[target], next[index]];
    setSlides(next.map((s, i) => ({ ...s, n: String(i + 1).padStart(2, "0") })));
    setDirty(true);
  };

  /** Type a position number: the card jumps there and the others shift. */
  const moveTo = (index, value) => {
    const wanted = Math.round(Number(value));
    if (!Number.isFinite(wanted) || wanted < 1) return false;
    const target = Math.min(wanted, slides.length) - 1;
    if (target === index) return false;
    const next = [...slides];
    const [card] = next.splice(index, 1);
    next.splice(target, 0, card);
    setSlides(next.map((s, i) => ({ ...s, n: String(i + 1).padStart(2, "0") })));
    setDirty(true);
    return true;
  };

  const saveOrder = async () => {
    setBusy(true);
    for (const [index, slide] of slides.entries()) {
      const saved = await updateHomeSlide(slide.id, { order: index + 1 });
      if (!saved?.persisted) {
        setBusy(false);
        flash("Could not save the order. Your desk session may have expired — log in again and retry.", true);
        await load();
        return;
      }
    }
    setBusy(false);
    flash("Order saved on the home page.");
    await load();
  };

  const pickFile = (file) => {
    if (!file) return;
    setForm((f) => ({ ...f, file, preview: URL.createObjectURL(file) }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const title = form.title.trim();
    if (!title) return flash("Give the card a name.", true);
    if (!form.id && !form.file) return flash("Choose a photo for the new card.", true);
    setBusy(true);
    let img = form.img;
    if (form.file) {
      try {
        img = (await uploadImage(form.file)).url;
      } catch {
        setBusy(false);
        return flash("Photo upload failed. Try a smaller image.", true);
      }
    }
    // Position: the card lands there and the others shift. A half step sorts it just before / after its neighbour.
    const total = form.id ? slides.length : slides.length + 1;
    const wanted = Math.min(Math.max(Math.round(Number(form.position)) || total, 1), total);
    const currentIndex = form.id ? slides.findIndex((s) => s.id === form.id) : -1;
    const order = currentIndex >= 0 && wanted > currentIndex + 1 ? wanted + 0.5 : wanted - 0.5;
    const result = form.id
      ? await updateHomeSlide(form.id, { title, icon: form.icon, img, order })
      : await createHomeSlide({ title, icon: form.icon, img, order });
    if (!result?.persisted) {
      setBusy(false);
      return flash("Could not save. Your desk session may have expired — log in again and retry.", true);
    }
    // Tidy the numbers back to 1, 2, 3 ...
    const fresh = [...((await getHomeSlides()) || [])].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
    for (const [index, slide] of fresh.entries()) {
      if (Number(slide.order) !== index + 1) await updateHomeSlide(slide.id, { order: index + 1 });
    }
    setBusy(false);
    setForm(null);
    flash(form.id ? "Card updated." : `Card added at position ${wanted}.`);
    await load();
  };

  const onDelete = async () => {
    const slide = pending;
    setPending(null);
    const result = await deleteHomeSlide(slide.id);
    if (!result?.ok) return flash("Could not delete this card.", true);
    flash("Card removed from the home page.");
    await load();
  };

  return (
    <div className="mx-auto max-w-[1680px] px-5 pb-16 pt-12 md:px-10 md:pb-24 md:pt-16">
      <AdminNav current="/agt-master/home-products" />

      <div className="mb-8 flex flex-wrap gap-3">
        <button type="button" className="btn btn-solid" disabled={busy} onClick={() => setForm({ ...empty, position: String(slides.length + 1) })}>
          Add card
        </button>
      </div>

      {notice ? (
        <p className={`mb-6 font-mono text-[14px] uppercase tracking-[0.14em] ${bad ? "text-sand" : "text-steel"}`}>
          {notice}
        </p>
      ) : null}

      {form ? (
        <form onSubmit={submit} className="mb-10 border border-bone/10 bg-ink-800/40 p-5 md:p-8">
          <h2 className="font-display text-2xl uppercase tracking-wide text-bone">
            {form.id ? "Edit card" : "New card"}
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-[220px_1fr]">
            <div>
              <span className={LABEL}>Photo</span>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="on-dark relative mt-2 block h-48 w-full overflow-hidden border border-dashed border-bone/25 bg-ink"
              >
                {form.preview || form.img ? (
                  <Cover src={form.preview || form.img} alt="" sizes="220px" fit="contain" className="absolute inset-0" />
                ) : (
                  <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-bone-600">
                    Choose photo
                  </span>
                )}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => pickFile(e.target.files?.[0])}
              />
            </div>
            <div className="space-y-6">
              <label className="block">
                <span className={LABEL}>Name</span>
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  maxLength={80}
                  className={FIELD}
                />
              </label>
              <label className="block">
                <span className={LABEL}>Position on the home page (1 = first)</span>
                <input
                  type="number"
                  min="1"
                  inputMode="numeric"
                  value={form.position}
                  onChange={(e) => setForm({ ...form, position: e.target.value })}
                  className={FIELD}
                />
              </label>
              <label className="block">
                <span className={LABEL}>Icon</span>
                <select
                  value={form.icon}
                  onChange={(e) => setForm({ ...form, icon: e.target.value })}
                  className={`${FIELD} bg-ink`}
                >
                  {ICONS.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="mt-6 flex gap-3">
            <button type="submit" className="btn btn-solid !px-6 !py-3" disabled={busy}>
              {busy ? "Saving" : form.id ? "Save card" : "Add card"}
            </button>
            <button type="button" className="btn btn-ghost !px-6 !py-3" disabled={busy} onClick={() => setForm(null)}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <section>
        <h2 className="font-display text-2xl uppercase tracking-wide text-bone md:text-3xl">
          Home page strip
        </h2>
        <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-bone-600">
          Type a position number or use ↑ ↓ to change the order, then click Save order. These cards are separate from the /products catalogue.
        </p>

        <ul className="mt-6 border-t border-bone/10">
          {slides.map((slide, index) => (
            <li
              key={slide.id}
              className="flex flex-col gap-4 border-b border-bone/10 py-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-4">
                <div className="on-dark relative h-16 w-20 shrink-0 overflow-hidden border border-bone/15 bg-ink">
                  <Cover src={slide.img} alt="" sizes="80px" fit="contain" className="absolute inset-0" />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[14px] uppercase tracking-[0.16em] text-bone-600">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <p className="truncate font-display text-lg uppercase tracking-wide text-bone">{slide.title}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="mr-2 flex items-center gap-2">
                  <span className={LABEL}>Position</span>
                  <input
                    key={`${slide.id}-${index}`}
                    type="number"
                    min="1"
                    max={slides.length}
                    defaultValue={index + 1}
                    disabled={busy}
                    aria-label={`Position of ${slide.title}`}
                    className="w-16 border-b border-bone/25 bg-transparent py-2 text-center text-[16px] text-bone outline-none focus:border-steel"
                    onBlur={(e) => {
                      if (!moveTo(index, e.target.value)) e.target.value = String(index + 1);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        e.currentTarget.blur();
                      }
                    }}
                  />
                </label>
                <button type="button" className="btn btn-ghost !px-4 !py-3" disabled={busy || index === 0} onClick={() => move(index, -1)}>
                  ↑
                </button>
                <button
                  type="button"
                  className="btn btn-ghost !px-4 !py-3"
                  disabled={busy || index === slides.length - 1}
                  onClick={() => move(index, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="btn btn-ghost !px-5 !py-3"
                  disabled={busy}
                  onClick={() => {
                    setForm({ id: slide.id, title: slide.title, icon: slide.icon || "hardware", img: slide.img || "", file: null, preview: "", position: String(index + 1) });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  Edit
                </button>
                <button type="button" className="btn btn-ghost !px-5 !py-3" disabled={busy} onClick={() => setPending(slide)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex justify-end">
          <button type="button" className="btn btn-solid !px-6 !py-3" disabled={busy || !dirty} onClick={saveOrder}>
            {busy && dirty ? "Saving" : "Save order"}
          </button>
        </div>
      </section>

      {pending ? (
        <ConfirmDialog
          title={pending.title}
          body="This removes the card from the home page strip. The /products catalogue is not affected."
          onConfirm={onDelete}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </div>
  );
}
