import { DatabaseSync } from "node:sqlite";
import path from "node:path";

/**
 * The production catalogue starts empty (seed v12 removed the hand-seeded
 * designs). Several e2e flows still need one real product, so the suite
 * inserts its own "Monolith" fixture directly in SQLite the first time a
 * spec asks for it. The row is inert for production and survives restarts
 * because the purge only runs when the seed version increases.
 */

const FIXTURE_SVG = [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">`,
  `<rect width="1200" height="800" fill="#F2EFE6"/>`,
  `<rect x="150" y="120" width="420" height="560" rx="18" fill="#141414"/>`,
  `<rect x="620" y="120" width="14" height="560" fill="#C6F135"/>`,
  `<circle cx="880" cy="400" r="150" fill="none" stroke="#141414" stroke-width="10"/>`,
  `<circle cx="880" cy="400" r="22" fill="#141414"/>`,
  `<text x="150" y="740" font-family="Helvetica, Arial, sans-serif" font-size="26" letter-spacing="14" fill="#141414">LAMSA EDITIONS</text>`,
  `</svg>`,
].join("");

let done = false;

export function ensureFixtureDesign(): void {
  if (done) return;
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "storage");
  const db = new DatabaseSync(path.join(dataDir, "lamsa.db"));
  try {
    const existing = db.prepare("SELECT id FROM designs WHERE slug = 'monolith'").get() as { id: number } | undefined;
    if (!existing) {
      db.prepare(
        `INSERT INTO designs (slug, title_fr, title_ar, title_en, category, palette, tags, svg, popularity, is_active)
         VALUES ('monolith', 'Monolith', 'مونوليث', 'Monolith', 'minimal', ?, ?, ?, 82, 1)`,
      ).run(
        JSON.stringify(["#F2EFE6", "#141414", "#C6F135"]),
        JSON.stringify(["minimal", "light"]),
        FIXTURE_SVG,
      );
      const design = db.prepare("SELECT id FROM designs WHERE slug = 'monolith'").get() as { id: number };
      db.prepare("INSERT INTO products (design_id, base_price, is_featured, is_active) VALUES (?, 2400, 1, 1)").run(
        design.id,
      );
    }
    done = true;
  } finally {
    db.close();
  }
}
