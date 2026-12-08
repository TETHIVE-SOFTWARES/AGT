"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import Cover from "@/components/Cover";
import { deleteCatalogueItem, getCatalogueItems } from "@/lib/api";

/** Same groupings as the public step catalogue (What we stock). */
const CATALOGUE_GROUPS = [
  {
    id: "steel",
    label: "Steel & TMT",
    titles: ["TMT Bars", "TMT Rings", "Binding Wire"],
  },
  {
    id: "cement",
    label: "Cement",
    titles: ["Cement"],
  },
  {
    id: "sand",
    label: "Sand",
    titles: ["M-Sand", "P-Sand", "Jalli"],
  },
  {
    id: "masonry",
    label: "Bricks & blocks",
    titles: ["Bricks", "Cement Bricks / Solid Blocks"],
  },
  {
    id: "paints",
    label: "Paints",
    titles: ["Paints"],
  },
  {
    id: "waterproof",
    label: "Waterproofing",
    titles: [
      "Waterproofing",
      "Bitu Pro",
      "Waterproofing Compound",
      "Weather Pro",
      "Seal & Dry",
      "Seal & Dry Hi-Flex",
    ],
  },
  {
    id: "tile",
    label: "Tile adhesives & grout",
    titles: ["Tile Fixo", "Tile Flex", "Tile Grout", "Epoxy Grout"],
  },
  {
    id: "joinery",
    label: "Doors & hardware",
    titles: ["Doors", "Windows", "Gates", "Hardware"],
  },
];

function kindLabel(kind) {
  if (kind === "tmt-bars") return "TMT bars chart";
  if (kind === "tmt-rings") return "TMT rings chart";
  return "Custom fields";
}

function groupItems(items) {
  const remaining = new Map(items.map((item) => [item.id, item]));
  const groups = CATALOGUE_GROUPS.map((group) => {
    const rows = [];
    for (const title of group.titles) {
      for (const [id, item] of remaining) {
        if (item.title === title) {
          rows.push(item);
          remaining.delete(id);
        }
      }
    }
    return { ...group, items: rows };
  }).filter((group) => group.items.length);

  const extras = [...remaining.values()].sort(
    (a, b) => (a.order - b.order) || a.title.localeCompare(b.title)
  );
  if (extras.length) {
    groups.push({ id: "other", label: "Other / added here", items: extras });
  }
  return groups;
}

function ItemRow({ item, onDelete }) {
  return (
    <li className="flex flex-col gap-4 border-b border-bone/10 py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        {item.img ? (
          <div className="on-dark relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-bone/15 bg-ink">
            <Cover src={item.img} alt="" sizes="80px" fit="contain" className="absolute inset-0" />
          </div>
        ) : (
          <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl border border-dashed border-bone/25 bg-ink">
            <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-bone-600">No photo</span>
          </div>
        )}
        <div className="min-w-0">
          <p className="font-mono text-[14px] uppercase tracking-[0.16em] text-bone-600">
            {String(item.order).padStart(2, "0")}
            {item.managed ? " · Added here" : ""}
            {" · "}
            {item.hasProduct ? "Catalogue" : "Contact only"}
            {" · "}
            {kindLabel(item.kind)}
            {item.quantity ? " · Qty" : ""}
            {item.selects?.length
              ? ` · ${item.selects.length} dropdown${item.selects.length === 1 ? "" : "s"}`
              : ""}
          </p>
          <p className="truncate font-display text-lg uppercase tracking-wide text-bone">{item.title}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href={`/admin/products/${item.id}`} className="btn btn-ghost !px-5 !py-3">
          Edit
        </Link>
        <button type="button" onClick={() => onDelete(item)} className="btn btn-ghost !px-5 !py-3">
          Delete
        </button>
      </div>
    </li>
  );
}

export default function ProductsEnquiryAdmin() {
  const [items, setItems] = useState([]);
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);

  const load = () => getCatalogueItems().then(setItems);

  useEffect(() => {
    load();
  }, []);

  const groups = useMemo(() => groupItems(items), [items]);

  const onDelete = async () => {
    if (!pending) return;
    const item = pending;
    setPending(null);
    const result = await deleteCatalogueItem({
      productId: item.productId,
      enquiryId: item.enquiryId,
    });
    if (!result?.ok) {
      setNoticeBad(true);
      setNotice("Could not store this change. The item will come back after a refresh.");
      return;
    }
    setNotice("");
    load();
  };

  return (
    <div className="mx-auto max-w-[1680px] px-5 pb-16 pt-12 md:px-10 md:pb-24 md:pt-16">
      <AdminNav current="/admin/products" />

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[13px] uppercase tracking-[0.16em] text-bone-600">
            {items.length} items · grouped like the public catalogue
          </p>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-bone-600">
            Photos feed What we stock. Contact fields power the enquiry form — including quantities carried over
            from My Quote → Send enquiry.
          </p>
        </div>
        <Link href="/admin/products/new" className="btn btn-solid shrink-0">
          Add item
        </Link>
      </div>

      {notice ? (
        <p className={`mb-6 font-mono text-[14px] uppercase tracking-[0.14em] ${noticeBad ? "text-sand" : "text-steel"}`}>
          {notice}
        </p>
      ) : null}

      <div className="space-y-12">
        {groups.map((group) => (
          <section key={group.id}>
            <div className="mb-2 flex items-baseline justify-between gap-4 border-b border-bone/10 pb-3">
              <h2 className="font-display text-2xl uppercase tracking-wide text-bone">{group.label}</h2>
              <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-bone-600">
                {String(group.items.length).padStart(2, "0")}
              </p>
            </div>
            <ul>
              {group.items.map((item) => (
                <ItemRow key={item.id} item={item} onDelete={setPending} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      {pending ? (
        <ConfirmDialog
          title={pending.title}
          body={
            pending.hasProduct
              ? "This will remove the product from the catalogue and the contact enquiry form in this browser."
              : "This will remove it from the contact enquiry form in this browser."
          }
          onConfirm={onDelete}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </div>
  );
}
