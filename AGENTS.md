# AGENTS.md - Lamsa laptop skins platform

Algerian e-commerce for **laptop skins only** (v1). Next.js 15 App Router · React 19 · TypeScript · Tailwind CSS v4 · SQLite via `node:sqlite` (no ORM, no native deps).

## Commands

- `npm run dev` - dev server on http://localhost:3000
- `npm run build` then `npm start` - production build/serve
- `npm run lint` - TypeScript check (`tsc --noEmit`)
- `npm run test:unit` - node:test unit tests (`tests/unit`)
- `npm run test:e2e` - Playwright (`e2e/`), starts or reuses a dev server
- `npm run db:reset` - deletes the local DB and uploads; re-seeded on next start

## Architecture

- `src/app/(store)/[locale]/...` - customer storefront, locales `ar` (default, RTL), `fr`, `en`
- `src/app/(admin)/admin/...` - admin panel, French UI, HMAC-signed session cookie
- `src/app/api/...` - JSON APIs (search, orders, track, uploads, files, payment proof…)
- `src/lib/db.ts` - SQLite singleton + `all/get/run/tx` helpers; schema in `schema.sql`, embedded as `schema.ts`
- `src/lib/seed.ts`, `seed-data/` - brands, models, templates, designs, wilayas
- `src/lib/print.ts` - precision print engine (mm/cm/in/px, DPI, bleed, safe zone, cut path, validation). Pure and unit-tested.
- `src/lib/orders.ts` - server-side pricing and order creation
- `src/lib/i18n/` - ar/fr/en dictionaries; `ar.ts` and `en.ts` are typed against `fr.ts`
- `src/components/{store,ui,admin}` - UI; `e2e/` and `tests/unit/` - tests

## Hard rules

- **Prices are computed server-side** in `src/lib/orders.ts`. Never trust client prices.
- **Never invent device measurements.** Templates are `provisional` until physically verified; only enable a coverage when its dimensions are measured. Never label unverified data as verified.
- Keep artwork dimensions, cut path, bleed, safe zone and tolerance as **separate** values.
- **No fake reviews, statistics or discounts.** `compare_at_price` only for real former prices.
- Admin UI is French; customer UI must stay fully translated in ar/fr/en.
- Payment receipts go to `storage/private` (admin-only); customer artwork to `storage/uploads`.
- Do not add phone/console/poster merchandise to the v1 storefront. Keep the schema extensible instead.
- Never commit secrets or the `storage/` directory.

## Testing

- `tsc` must pass before any commit.
- Unit tests cover the print engine, phone validation, colours and money formatting.
- Playwright covers 320→1920 px widths, AR RTL, search, finder, custom editor, checkout→tracking, admin login/modules and API security.
