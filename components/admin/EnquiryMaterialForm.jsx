"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  createEnquiryMaterial,
  getEnquiryMaterials,
  updateEnquiryMaterial,
} from "@/lib/api";

const TITLE_FIELD =
  "mt-2 w-full border-b-2 border-bone/25 bg-ink px-4 py-4 font-display text-3xl uppercase leading-[0.95] tracking-[-0.02em] text-bone outline-none focus:border-steel";

const FIELD =
  "mt-2 w-full border-b border-bone/25 bg-transparent px-0 py-3 text-[17px] text-bone outline-none focus:border-steel";

const AREA =
  "mt-2 w-full border border-bone/25 bg-ink-800 px-3 py-3 font-mono text-[14px] leading-relaxed text-bone outline-none focus:border-steel";

const LABEL = "text-[13px] font-semibold uppercase tracking-[0.16em] text-bone-600";

function blankSelect() {
  return {
    id: `select-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: "",
    optionsText: "",
    usePacks: false,
    packsText: "",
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

function blank() {
  return {
    id: null,
    title: "",
    order: "",
    quantity: true,
    kind: "fields",
    selects: [],
  };
}

function fromMaterial(material) {
  return {
    id: material.id,
    title: material.title || "",
    order: String(material.order ?? ""),
    quantity: material.quantity !== false,
    kind: material.kind || "fields",
    selects: (material.selects || []).map((field) => ({
      id: field.id,
      label: field.label || "",
      optionsText: (field.options || []).join("\n"),
      usePacks: Boolean(field.packs && Object.keys(field.packs).length),
      packsText: packsToText(field.packs),
    })),
  };
}

function toPayload(form) {
  const selects =
    form.kind === "fields"
      ? form.selects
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
            if (field.usePacks) {
              const packs = textToPacks(field.packsText);
              if (Object.keys(packs).length) next.packs = packs;
            }
            return next;
          })
          .filter(Boolean)
      : [];

  return {
    title: form.title.trim(),
    order: form.order.trim() ? Number(form.order) : undefined,
    quantity: Boolean(form.quantity),
    kind: form.kind,
    selects,
  };
}

export default function EnquiryMaterialForm({ materialId = "" }) {
  const editing = Boolean(materialId);
  const [form, setForm] = useState(blank);
  const [ready, setReady] = useState(!editing);
  const [missing, setMissing] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) return;
    let live = true;
    getEnquiryMaterials().then((list) => {
      if (!live) return;
      const material = list.find((item) => item.id === materialId);
      if (!material) setMissing(true);
      else setForm(fromMaterial(material));
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, [editing, materialId]);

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
    const payload = toPayload(form);
    if (!payload.title) {
      setNoticeBad(true);
      setNotice("A material name is required.");
      return;
    }
    setSaving(true);
    const saved = editing
      ? await updateEnquiryMaterial(materialId, payload)
      : await createEnquiryMaterial(payload);
    setSaving(false);
    setNoticeBad(!saved?.persisted);
    setNotice(
      saved?.persisted
        ? "Saved in this browser. It shows on the contact enquiry form."
        : "Could not store this change in the browser. Try again or free some storage."
    );
  };

  if (!ready) {
    return <p className="font-mono text-[13px] uppercase tracking-[0.14em] text-bone-600">Loading…</p>;
  }

  if (missing) {
    return (
      <div>
        <p className="text-bone-600">That material was not found.</p>
        <Link href="/admin/enquiry" className="btn btn-ghost mt-6">
          Back to materials
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSave} className="space-y-10">
      <div>
        <label className={LABEL} htmlFor="enq-title">
          Material name
        </label>
        <input
          id="enq-title"
          className={TITLE_FIELD}
          value={form.title}
          onChange={set("title")}
          placeholder="e.g. Cement"
          required
        />
      </div>

      <div className="grid gap-8 sm:grid-cols-2">
        <label className="block">
          <span className={LABEL}>Order on the form</span>
          <input
            className={FIELD}
            type="number"
            min="1"
            step="1"
            value={form.order}
            onChange={set("order")}
            placeholder="Auto"
          />
        </label>

        <label className="flex items-end gap-3 pb-3">
          <input
            type="checkbox"
            checked={form.quantity}
            onChange={set("quantity")}
            className="h-5 w-5 accent-[rgb(var(--c-steel))]"
          />
          <span className={LABEL}>Show quantity field</span>
        </label>
      </div>

      <fieldset>
        <legend className={`${LABEL} mb-4`}>Field type</legend>
        <div className="flex flex-wrap gap-3">
          {[
            { value: "fields", label: "Custom dropdowns" },
            { value: "tmt-bars", label: "TMT bars (weight chart)" },
            { value: "tmt-rings", label: "TMT rings (weight chart)" },
          ].map((choice) => (
            <label
              key={choice.value}
              className={`btn btn-ghost cursor-pointer !px-4 !py-2.5 text-[13px] tracking-[0.1em] ${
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
            Uses the yard TMT size and weight charts on the contact form. Custom dropdowns below are ignored for this type.
          </p>
        ) : null}
      </fieldset>

      {form.kind === "fields" ? (
        <div>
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
                    <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-bone-600">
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
      ) : null}

      {notice ? (
        <p className={`font-mono text-[12px] uppercase tracking-[0.14em] ${noticeBad ? "text-sand" : "text-steel"}`}>
          {notice}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn btn-solid" disabled={saving}>
          {saving ? "Saving…" : editing ? "Save changes" : "Add material"}
        </button>
        <Link href="/admin/enquiry" className="btn btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
