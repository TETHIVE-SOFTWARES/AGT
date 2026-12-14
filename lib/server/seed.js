import { query } from "./db";
import { events } from "@/data/events";
import { jobs } from "@/data/careers";
import { seedEnquiryMaterials } from "@/data/enquiry-materials";
import { products } from "@/lib/data";

/**
 * First-run content, copied out of data/*.js into PostgreSQL once per table.
 * After that the database is the source of truth: edits and deletes made in
 * the yard desk are never overwritten, because the "seeded" flag stays set.
 */
const SEEDS = {
  events: () => events,
  jobs: () => jobs,
  products: () =>
    products.map((item) => ({
      ...item,
      id: item.id || `prod-${String(item.n).padStart(2, "0")}`,
    })),
  enquiry_materials: () => seedEnquiryMaterials,
};

export async function seedAll() {
  const { rows: flags } = await query("select key from meta where key like 'seeded:%'");
  const seeded = new Set(flags.map((row) => row.key));
  for (const [table, load] of Object.entries(SEEDS)) {
    const flag = `seeded:${table}`;
    if (seeded.has(flag)) continue;
    const rows = load();
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      await query(
        `insert into ${table} (id, slug, position, data) values ($1, $2, $3, $4)
         on conflict (id) do nothing`,
        [row.id, row.slug || null, index, JSON.stringify(row)]
      );
    }
    await query("insert into meta (key, value) values ($1, 'yes') on conflict do nothing", [flag]);
  }
}
