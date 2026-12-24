"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import Cover from "@/components/Cover";
import { slugCategoryId } from "@/data/product-categories";
import {
  deleteCatalogueItem,
  getCardOrders,
  getCatalogueItems,
  getProductCategories,
  saveCardOrder,
  saveProductCategories,
  updateProduct,
} from "@/lib/api";
import {
  defaultGroupForTitle,
  buildProductCards,
  sortCardsByOrder,
  expandChildrenForItem,
} from "@/lib/build-product-cards";

function kindLabel(kind) {
  if (kind === "tmt-bars") return "TMT bars chart";
  if (kind === "tmt-rings") return "TMT rings chart";
  return "Custom fields";
}

function resolveItemGroup(item, categoryIds) {
  if (item.group && categoryIds.has(item.group)) return item.group;
  const fallback = defaultGroupForTitle(item.title);
  if (categoryIds.has(fallback)) return fallback;
  return [...categoryIds][0] || fallback || "";
}

export default function ProductsEnquiryAdmin() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState("");
  const [pending, setPending] = useState(null);
  const [pendingCategory, setPendingCategory] = useState(null);
  const [pendingBrand, setPendingBrand] = useState(null);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const [categoriesDirty, setCategoriesDirty] = useState(false);
  const [cardOrders, setCardOrders] = useState({});
  const [dirtyScopes, setDirtyScopes] = useState(() => new Set());
  const productsDirty = dirtyScopes.size > 0;
  const setProductsDirty = (on, scope) =>
    setDirtyScopes((current) => (on ? new Set(current).add(scope) : new Set()));
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const editInputRef = useRef(null);

  const load = async () => {
    const [list, cats, orders] = await Promise.all([getCatalogueItems(), getProductCategories(), getCardOrders()]);
    setItems(list);
    setCardOrders(orders || {});
    setCategories(cats);
    setCategoriesDirty(false);
    setProductsDirty(false);
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!editingCategoryId) return;
    editInputRef.current?.focus();
    editInputRef.current?.select();
  }, [editingCategoryId]);

  const categoryIds = useMemo(() => new Set(categories.map((c) => c.id)), [categories]);

  /* Every card shown on /products is its own row, so any card can sit anywhere. */
  const sections = useMemo(() => {
    const cards = buildProductCards(items, categories);
    const list = [{ id: "all", label: "All", cards: sortCardsByOrder(cards, cardOrders.all) }];
    for (const cat of categories) {
      list.push({
        id: cat.id,
        label: cat.label,
        cards: sortCardsByOrder(
          cards.filter((card) => card.group === cat.id),
          cardOrders[cat.id]
        ),
      });
    }
    const shown = new Set(cards.map((card) => card.sourceId));
    return { list, contactOnly: items.filter((item) => !shown.has(item.id)) };
  }, [items, categories, cardOrders]);

  const flash = (message, bad = false) => {
    setNoticeBad(bad);
    setNotice(message);
  };

  const onAddCategory = (event) => {
    event.preventDefault();
    const label = newCategory.trim();
    if (!label) return;
    let id = slugCategoryId(label);
    const used = new Set(categories.map((c) => c.id));
    if (used.has(id)) id = `${id}-${Date.now().toString(36).slice(-4)}`;
    setCategories((current) => [...current, { id, label, order: current.length + 1 }]);
    setCategoriesDirty(true);
    setNewCategory("");
  };

  const onRenameCategory = (id, label) => {
    setCategories((current) =>
      current.map((cat) => (cat.id === id ? { ...cat, label } : cat))
    );
    setCategoriesDirty(true);
  };

  const requestDeleteCategory = (cat) => {
    const inUse = items.some((item) => resolveItemGroup(item, categoryIds) === cat.id);
    if (inUse) {
      flash("Move products out of this category before deleting it.", true);
      return;
    }
    if (categories.length <= 1) {
      flash("Keep at least one category.", true);
      return;
    }
    setPendingCategory(cat);
  };

  const confirmDeleteCategory = () => {
    if (!pendingCategory) return;
    const id = pendingCategory.id;
    setPendingCategory(null);
    setCategories((current) =>
      current.filter((cat) => cat.id !== id).map((cat, index) => ({ ...cat, order: index + 1 }))
    );
    setCategoriesDirty(true);
  };

  const moveCategory = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= categories.length) return;
    setCategories((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((cat, i) => ({ ...cat, order: i + 1 }));
    });
    setCategoriesDirty(true);
  };

  const saveCategories = async () => {
    const cleaned = categories
      .map((cat, index) => ({
        ...cat,
        label: String(cat.label || "").trim(),
        order: index + 1,
      }))
      .filter((cat) => cat.label);
    if (!cleaned.length) {
      flash("Keep at least one category.", true);
      return;
    }
    setBusy(true);
    const result = await saveProductCategories(cleaned);
    setBusy(false);
    if (!result?.persisted) {
      flash("Could not save categories. Your desk session may have expired — log in again and retry.", true);
      return;
    }
    setCategories(result.categories);
    setCategoriesDirty(false);
    flash("Categories saved. They drive the /products filter pills.");
  };

  /** Move one card to a new place in one list (All or a single category). */
  const moveCard = (scopeId, from, to) => {
    const section = sections.list.find((entry) => entry.id === scopeId);
    if (!section) return;
    const target = Math.max(0, Math.min(section.cards.length - 1, to));
    if (from === target || from < 0 || from >= section.cards.length) return;
    const next = [...section.cards];
    const [picked] = next.splice(from, 1);
    next.splice(target, 0, picked);
    setCardOrders((current) => ({ ...current, [scopeId]: next.map((card) => card.id) }));
    setProductsDirty(true, scopeId);
  };

  const requestDeleteCard = (card) => {
    const item = items.find((entry) => entry.id === card.sourceId);
    if (!item) return;
    if (card.brand && ["tmt-bar", "tmt-ring", "cement"].includes(card.kind)) {
      setPendingBrand({ itemId: item.id, brand: card.brand, title: card.title });
    } else {
      setPending(item);
    }
  };

  const confirmDeleteBrand = () => {
    if (!pendingBrand) return;
    const { itemId, brand } = pendingBrand;
    setPendingBrand(null);
    setItems((current) =>
      current.map((item) => {
        if (item.id !== itemId) return item;
        const children = expandChildrenForItem(item).filter((name) => name !== brand);
        return { ...item, brandOrder: children };
      })
    );
    setProductsDirty(true, "brands");
  };

  const saveProducts = async () => {
    setBusy(true);
    for (const scope of dirtyScopes) {
      if (scope === "brands") continue;
      const section = sections.list.find((entry) => entry.id === scope);
      if (!section) continue;
      const saved = await saveCardOrder(scope, section.cards.map((card) => card.id));
      if (!saved?.persisted) {
        setBusy(false);
        flash("Could not save the new order. Your desk session may have expired — log in again and retry.", true);
        await load();
        return;
      }
    }

    for (const item of items) {
      if (!item.productId || !Array.isArray(item.brandOrder)) continue;
      const saved = await updateProduct(item.productId, { brandOrder: item.brandOrder });
      if (!saved?.persisted) {
        setBusy(false);
        flash("Product order saved, but a brand order could not be stored.", true);
        await load();
        return;
      }
    }

    setBusy(false);
    setProductsDirty(false);
    flash("Product order saved on /products.");
    await load();
  };

  const onDelete = async () => {
    if (!pending) return;
    const item = pending;
    setPending(null);
    const result = await deleteCatalogueItem({
      productId: item.productId,
      enquiryId: item.enquiryId,
    });
    if (!result?.ok) {
      flash("Could not store this change. The item will come back after a refresh.", true);
      return;
    }
    setNotice("");
    load();
  };

  return (
    <div className="mx-auto max-w-[1680px] px-5 pb-16 pt-12 md:px-10 md:pb-24 md:pt-16">
      <AdminNav current="/agt-master/products" />

      <div className="mb-8 flex flex-wrap gap-3">
        <Link href="/agt-master/products/new" className="btn btn-solid">
          Add item
        </Link>
      </div>

      {notice ? (
        <p className={`mb-6 font-mono text-[14px] uppercase tracking-[0.14em] ${noticeBad ? "text-sand" : "text-steel"}`}>
          {notice}
        </p>
      ) : null}

      <section className="mb-14 border border-bone/10 bg-ink-800/40 p-5 md:p-8">
        <h2 className="font-display text-2xl uppercase tracking-wide text-bone md:text-3xl">Categories</h2>
        <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-bone-600">
          These labels become the filter pills on /products. Assign each product to a category when you edit it.
        </p>
        <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-bone-600">
          Use ↑ ↓ to change category order, then click Save categories.
        </p>

        <form onSubmit={onAddCategory} className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block min-w-0 flex-1">
            <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-600">
              New category
            </span>
            <input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="e.g. Plumbing"
              className="mt-2 w-full border-b border-bone/25 bg-transparent py-3 text-[18px] text-bone outline-none focus:border-steel"
            />
          </label>
          <button type="submit" className="btn btn-ghost !px-6 !py-3" disabled={busy || !newCategory.trim()}>
            Add category
          </button>
        </form>

        <ul className="mt-8 border-t border-bone/10">
          <li className="flex flex-col gap-3 border-b border-bone/10 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="py-2 font-display text-lg uppercase tracking-wide text-bone">All</p>
              <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-bone-600">
                Built-in · always first on /products · shows every product
              </p>
            </div>
            <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-bone-600">Fixed</p>
          </li>
          {categories.map((cat, index) => {
            const editing = editingCategoryId === cat.id;
            return (
              <li
                key={cat.id}
                className="flex flex-col gap-3 border-b border-bone/10 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                {editing ? (
                  <input
                    ref={editInputRef}
                    value={cat.label}
                    onChange={(e) => onRenameCategory(cat.id, e.target.value)}
                    onBlur={() => setEditingCategoryId(null)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === "Escape") {
                        e.preventDefault();
                        setEditingCategoryId(null);
                      }
                    }}
                    className="min-w-0 flex-1 border-b border-steel bg-transparent py-2 font-display text-lg uppercase tracking-wide text-bone outline-none"
                  />
                ) : (
                  <p className="min-w-0 flex-1 py-2 font-display text-lg uppercase tracking-wide text-bone">
                    {cat.label}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-ghost !px-4 !py-2"
                    disabled={busy || index === 0}
                    onClick={() => moveCategory(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost !px-4 !py-2"
                    disabled={busy || index === categories.length - 1}
                    onClick={() => moveCategory(index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost !px-4 !py-2"
                    disabled={busy}
                    onClick={() => setEditingCategoryId(cat.id)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost !px-4 !py-2"
                    disabled={busy}
                    onClick={() => requestDeleteCategory(cat)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            className="btn btn-solid !px-6 !py-3"
            disabled={busy || !categoriesDirty}
            onClick={saveCategories}
          >
            {busy && categoriesDirty ? "Saving" : "Save categories"}
          </button>
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl uppercase tracking-wide text-bone md:text-3xl">Products</h2>
        <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-bone-600">
          Every card on /products is its own row, brands included. All and each category have their own order, so moving
          a card in one does not move it in the others. Use ↑ ↓, or type a position and press Enter to jump anywhere,
          then click Save product order.
        </p>

        <div className="mt-8 space-y-10">
          {sections.list.map((section) => (
            <div key={section.id} className="border border-bone/10 bg-ink-800/30 p-4 md:p-6">
              <h3 className="font-display text-xl uppercase tracking-wide text-bone md:text-2xl">{section.label}</h3>
              <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.14em] text-bone-600">
                {section.cards.length
                  ? `${section.cards.length} card${section.cards.length === 1 ? "" : "s"} · ${
                      section.id === "all" ? "order shown on /products → All" : "order shown on this category's filter"
                    }`
                  : "No products in this category yet"}
              </p>

              <ul className="mt-5 border-t border-bone/10">
                {section.cards.map((card, index) => (
                  <li
                    key={card.id}
                    className="flex flex-col gap-4 border-b border-bone/10 py-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="on-dark relative h-16 w-20 shrink-0 overflow-hidden border border-bone/15 bg-ink">
                        {card.img ? (
                          <Cover src={card.img} alt="" sizes="80px" fit="contain" className="absolute inset-0" />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-[14px] uppercase tracking-[0.16em] text-bone-600">
                          {String(index + 1).padStart(2, "0")}
                        </p>
                        <p className="truncate font-display text-lg uppercase tracking-wide text-bone">{card.title}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        key={`${section.id}-${card.id}-${index}`}
                        type="number"
                        min={1}
                        max={section.cards.length}
                        defaultValue={index + 1}
                        disabled={busy}
                        aria-label={`Position of ${card.title}`}
                        title="Type a position and press Enter"
                        onFocus={(e) => e.target.select()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            e.currentTarget.blur();
                          }
                        }}
                        onBlur={(e) => {
                          const place = Number.parseInt(e.target.value, 10);
                          if (Number.isFinite(place)) moveCard(section.id, index, place - 1);
                        }}
                        className="w-16 border-b border-bone/25 bg-transparent px-1 py-3 text-center font-mono text-[15px] text-bone outline-none focus:border-steel"
                      />
                      <button
                        type="button"
                        className="btn btn-ghost !px-4 !py-3"
                        disabled={busy || index === 0}
                        onClick={() => moveCard(section.id, index, index - 1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost !px-4 !py-3"
                        disabled={busy || index === section.cards.length - 1}
                        onClick={() => moveCard(section.id, index, index + 1)}
                      >
                        ↓
                      </button>
                      <Link href={`/agt-master/products/${card.sourceId}${card.brand ? `?brand=${encodeURIComponent(card.brand)}` : ""}`} className="btn btn-ghost !px-5 !py-3">
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="btn btn-ghost !px-5 !py-3"
                        disabled={busy}
                        onClick={() => requestDeleteCard(card)}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {sections.contactOnly.length ? (
            <div className="border border-bone/10 bg-ink-800/30 p-4 md:p-6">
              <h3 className="font-display text-xl uppercase tracking-wide text-bone md:text-2xl">
                Contact form only
              </h3>
              <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.14em] text-bone-600">
                No photo, so not on /products. Only in the enquiry form
              </p>
              <ul className="mt-5 border-t border-bone/10">
                {sections.contactOnly.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-4 border-b border-bone/10 py-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <p className="truncate font-display text-lg uppercase tracking-wide text-bone">{item.title}</p>
                    <div className="flex gap-2">
                      <Link href={`/agt-master/products/${item.id}`} className="btn btn-ghost !px-5 !py-3">
                        Edit
                      </Link>
                      <button type="button" className="btn btn-ghost !px-5 !py-3" onClick={() => setPending(item)}>
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            className="btn btn-solid !px-6 !py-3"
            disabled={busy || !productsDirty}
            onClick={saveProducts}
          >
            {busy && productsDirty ? "Saving" : "Save product order"}
          </button>
        </div>
      </section>

      {pendingCategory ? (
        <ConfirmDialog
          title={pendingCategory.label}
          body="Remove this category from the list? Click Save categories afterward to keep the change."
          onConfirm={confirmDeleteCategory}
          onCancel={() => setPendingCategory(null)}
        />
      ) : null}

      {pendingBrand ? (
        <ConfirmDialog
          title={pendingBrand.title}
          body="Remove this card from /products under its parent item? Click Save product order afterward to keep the change."
          onConfirm={confirmDeleteBrand}
          onCancel={() => setPendingBrand(null)}
        />
      ) : null}

      {pending ? (
        <ConfirmDialog
          title={pending.title}
          body={
            pending.hasProduct
              ? "This will remove the product from the /products catalogue and the contact enquiry form. The homepage strip is a separate list under Home Products."
              : "This will remove it from the contact enquiry form."
          }
          onConfirm={onDelete}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </div>
  );
}
