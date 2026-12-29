"use client";

import {
  blankBarBlock,
  blankBarRow,
  blankRingBlock,
  blankRingDia,
  blankRingRow,
  isPerKgUnit,
} from "@/lib/tmt-chart";

const LABEL = "text-[14px] font-semibold uppercase tracking-[0.16em] text-bone-600";
const CELL =
  "w-full min-w-[84px] border-b border-bone/25 bg-transparent px-0 py-2 text-[16px] text-bone outline-none focus:border-steel";
const HEAD = "pb-2 pr-3 text-left font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-bone-600";
const SMALL_BTN = "btn btn-ghost !px-4 !py-2";

function money(weight, perKg) {
  const w = Number(String(weight).replace(/,/g, ""));
  const k = Number(String(perKg).replace(/,/g, ""));
  if (!Number.isFinite(w) || !Number.isFinite(k) || w <= 0 || k <= 0) return "—";
  return `₹ ${(w * k).toFixed(2)}`;
}

/**
 * The TMT chart for one product: every brand, size, weight and rate in a table.
 * `blocks` is the editable copy kept by CatalogueItemForm. With `scopeBrand` (editing one brand's
 * card) only that brand is shown; the other brands are kept as they are and saved with it.
 */
export default function TmtChartEditor({ kind, blocks, onChange, scopeBrand = "", ringRate = "", ringUnit = "" }) {
  const bars = kind === "tmt-bars";
  const perKgMode = isPerKgUnit(ringUnit);
  const shown = scopeBrand ? blocks.filter((block) => block.brand === scopeBrand) : blocks;

  const patchBlock = (id, change) =>
    onChange(blocks.map((block) => (block.id === id ? { ...block, ...change } : block)));

  const patchRow = (blockId, rowId, change) =>
    onChange(
      blocks.map((block) =>
        block.id === blockId
          ? { ...block, rows: block.rows.map((row) => (row.id === rowId ? { ...row, ...change } : row)) }
          : block
      )
    );
  const addRow = (blockId) =>
    onChange(blocks.map((block) => (block.id === blockId ? { ...block, rows: [...block.rows, blankBarRow()] } : block)));
  const removeRow = (blockId, rowId) =>
    onChange(
      blocks.map((block) =>
        block.id === blockId ? { ...block, rows: block.rows.filter((row) => row.id !== rowId) } : block
      )
    );

  const patchDia = (blockId, diaId, change) =>
    onChange(
      blocks.map((block) =>
        block.id === blockId
          ? { ...block, dias: block.dias.map((dia) => (dia.id === diaId ? { ...dia, ...change } : dia)) }
          : block
      )
    );
  const patchRingRow = (blockId, diaId, rowId, change) =>
    onChange(
      blocks.map((block) =>
        block.id === blockId
          ? {
              ...block,
              dias: block.dias.map((dia) =>
                dia.id === diaId
                  ? { ...dia, rows: dia.rows.map((row) => (row.id === rowId ? { ...row, ...change } : row)) }
                  : dia
              ),
            }
          : block
      )
    );
  const addRingRow = (blockId, diaId) =>
    onChange(
      blocks.map((block) =>
        block.id === blockId
          ? {
              ...block,
              dias: block.dias.map((dia) => (dia.id === diaId ? { ...dia, rows: [...dia.rows, blankRingRow()] } : dia)),
            }
          : block
      )
    );
  const removeRingRow = (blockId, diaId, rowId) =>
    onChange(
      blocks.map((block) =>
        block.id === blockId
          ? {
              ...block,
              dias: block.dias.map((dia) =>
                dia.id === diaId ? { ...dia, rows: dia.rows.filter((row) => row.id !== rowId) } : dia
              ),
            }
          : block
      )
    );
  const addDia = (blockId) =>
    onChange(blocks.map((block) => (block.id === blockId ? { ...block, dias: [...block.dias, blankRingDia()] } : block)));
  const removeDia = (blockId, diaId) =>
    onChange(
      blocks.map((block) =>
        block.id === blockId ? { ...block, dias: block.dias.filter((dia) => dia.id !== diaId) } : block
      )
    );

  const removeBlock = (id) => onChange(blocks.filter((block) => block.id !== id));
  const addBlock = () => onChange([...blocks, bars ? blankBarBlock() : blankRingBlock()]);

  return (
    <div className="mt-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className={LABEL}>{bars ? "TMT bar chart" : "TMT ring chart"}</p>
        {!scopeBrand ? (
          <button type="button" className="btn btn-ghost !px-4 !py-2.5" onClick={addBlock}>
            Add brand
          </button>
        ) : null}
      </div>
      <p className="mb-6 max-w-[64ch] text-sm leading-relaxed text-bone-600">
        {scopeBrand
          ? `This is the chart for ${scopeBrand}. The size dropdown and the weights on /products and the contact form come from these rows.`
          : "Every brand listed here gets its own card on /products and appears in the contact form. The size dropdown and weights come from these rows."}
        {bars
          ? " Leave pieces per bundle and bundle weight empty if the brand has no bundle figures."
          : " The price per piece is the weight multiplied by the selling rate per kg set above."}
      </p>

      {!shown.length ? (
        <p className="border border-dashed border-bone/15 px-4 py-6 text-sm text-bone-600">
          {scopeBrand ? `No chart rows found for ${scopeBrand}.` : "No brands yet. Add a brand to start the chart."}
        </p>
      ) : (
        <ul className="space-y-6">
          {shown.map((block) => (
            <li key={block.id} className="border border-bone/10 bg-ink p-5 md:p-6">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                {scopeBrand ? (
                  <p className="font-display text-[22px] uppercase leading-none text-bone">{block.brand}</p>
                ) : (
                  <label className="block min-w-[220px] flex-1">
                    <span className={LABEL}>Brand name</span>
                    <input
                      className={CELL}
                      value={block.brand}
                      onChange={(e) => patchBlock(block.id, { brand: e.target.value })}
                      placeholder={bars ? "e.g. TATA TMT" : "e.g. TIRUMALA"}
                    />
                  </label>
                )}
                {!scopeBrand ? (
                  <button type="button" className={SMALL_BTN} onClick={() => removeBlock(block.id)}>
                    Remove brand
                  </button>
                ) : null}
              </div>

              {bars ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr>
                          <th className={HEAD}>Size (mm)</th>
                          <th className={HEAD}>Pieces / bundle</th>
                          <th className={HEAD}>Bundle weight (kg)</th>
                          <th className={HEAD}>Weight / rod (kg)</th>
                          <th className={HEAD}>Rate (₹ per kg)</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {block.rows.map((row) => (
                          <tr key={row.id}>
                            {["size", "pcs", "bundle", "weight", "price"].map((field) => (
                              <td key={field} className="pr-3 align-bottom">
                                <input
                                  className={CELL}
                                  inputMode={field === "size" ? "numeric" : "decimal"}
                                  value={row[field]}
                                  onChange={(e) => patchRow(block.id, row.id, { [field]: e.target.value })}
                                  aria-label={`${block.brand} ${field}`}
                                />
                              </td>
                            ))}
                            <td className="align-bottom">
                              <button
                                type="button"
                                className="px-2 py-2 text-[14px] text-bone-600 hover:text-steel"
                                onClick={() => removeRow(block.id, row.id)}
                                aria-label="Remove this size"
                              >
                                ✕
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <button type="button" className={`${SMALL_BTN} mt-4`} onClick={() => addRow(block.id)}>
                    Add size
                  </button>
                </>
              ) : (
                <div className="space-y-6">
                  {block.dias.map((dia) => (
                    <div key={dia.id} className="border-t border-bone/10 pt-4 first:border-t-0 first:pt-0">
                      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                        <label className="block w-40">
                          <span className={LABEL}>Bar diameter (mm)</span>
                          <input
                            className={CELL}
                            inputMode="numeric"
                            value={dia.dia}
                            onChange={(e) => patchDia(block.id, dia.id, { dia: e.target.value })}
                            placeholder="e.g. 8"
                          />
                        </label>
                        <button type="button" className={SMALL_BTN} onClick={() => removeDia(block.id, dia.id)}>
                          Remove diameter
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                          <thead>
                            <tr>
                              <th className={HEAD}>Ring size</th>
                              <th className={HEAD}>Weight / piece (kg)</th>
                              <th className={HEAD}>{perKgMode ? "Price / kg (₹)" : "Price / piece (₹)"}</th>
                              <th />
                            </tr>
                          </thead>
                          <tbody>
                            {dia.rows.map((row) => (
                              <tr key={row.id}>
                                <td className="pr-3 align-bottom">
                                  <input
                                    className={CELL}
                                    value={row.size}
                                    onChange={(e) => patchRingRow(block.id, dia.id, row.id, { size: e.target.value })}
                                    placeholder="e.g. 4 x 4"
                                    aria-label="Ring size"
                                  />
                                </td>
                                <td className="pr-3 align-bottom">
                                  <input
                                    className={CELL}
                                    inputMode="decimal"
                                    value={row.weight}
                                    onChange={(e) => patchRingRow(block.id, dia.id, row.id, { weight: e.target.value })}
                                    aria-label="Weight per piece"
                                  />
                                </td>
                                <td className="pr-3 align-bottom">
                                  <input
                                    className={CELL}
                                    inputMode="decimal"
                                    value={row.price || ""}
                                    onChange={(e) => patchRingRow(block.id, dia.id, row.id, { price: e.target.value })}
                                    placeholder={perKgMode ? String(ringRate || "") : money(row.weight, ringRate).replace("₹ ", "")}
                                    aria-label={perKgMode ? "Price per kg" : "Price per piece"}
                                  />
                                </td>
                                <td className="align-bottom">
                                  <button
                                    type="button"
                                    className="px-2 py-2 text-[14px] text-bone-600 hover:text-steel"
                                    onClick={() => removeRingRow(block.id, dia.id, row.id)}
                                    aria-label="Remove this ring size"
                                  >
                                    ✕
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <button type="button" className={`${SMALL_BTN} mt-4`} onClick={() => addRingRow(block.id, dia.id)}>
                        Add ring size
                      </button>
                    </div>
                  ))}
                  <button type="button" className={SMALL_BTN} onClick={() => addDia(block.id)}>
                    Add diameter
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
