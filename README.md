# Lamsa — Laptop Skins Algeria

Premium e-commerce platform for **laptop skins only** (v1), built for the Algerian market: trilingual storefront (Arabic RTL, French, English), server-side pricing in DZD, device-specific compatibility, a precision print engine, and a complete French-language admin/production back office.

Built with Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4 and SQLite via Node's built-in `node:sqlite` (no ORM, no native modules).

---

## Screenshots

| Home (FR) | Shop |
| --- | --- |
| ![Home](./docs/screenshots/home-fr.png) | ![Shop](./docs/screenshots/shop-fr.png) |

| Product | Finder (AR, RTL) |
| --- | --- |
| ![Product](./docs/screenshots/product-fr.png) | ![Finder](./docs/screenshots/finder-ar.png) |

| Custom editor | Admin dashboard |
| --- | --- |
| ![Editor](./docs/screenshots/custom-fr.png) | ![Admin](./docs/screenshots/admin-dashboard.png) |

More in [`docs/screenshots`](./docs/screenshots): home AR, mobile AR/FR, brands, checkout, admin orders/catalog.

---

## Quick start

Requirements: Node.js **20+** (Node 22+ recommended for `node:sqlite`; tested on Node 24).

```bash
npm install
cp .env.example .env.local     # optional in dev
npm run dev                   # http://localhost:3000
```

The SQLite database and upload folders are created automatically in `storage/` on first request, seeded with brands, models, templates, designs, materials, 58 wilayas and an admin account.

### Admin access (development)

- URL: `/admin/login`
- Username: `admin`
- Password: `admin1234`

Override with `ADMIN_USERNAME` / `ADMIN_PASSWORD` before the first seed, and **change it in production** (Settings → administrator password). Set a strong `AUTH_SECRET` in production.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Dev server (port 3000) |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | TypeScript check (`tsc --noEmit`) |
| `npm run test:unit` | Unit tests with `node:test` |
| `npm run test:e2e` | Playwright e2e (starts/reuses dev server) |
| `npm run db:reset` | Delete local DB + uploads (re-seeded on next start) |

---

## What is implemented

### Storefront
- Home page: hero, laptop finder, brand grid, design collections carousel, best sellers, how-it-works, custom-design promo, materials, why-us, genuine reviews (empty state until real ones exist), FAQ.
- Sticky header with mega menus, typo-tolerant autocomplete search, wishlist, account, cart, language switcher; mobile drawer, full-screen mobile search and a native-feeling bottom tab bar.
- Brand pages (`/brands`, `/brands/[brand]`) generated from the catalogue.
- Smart finder: brand → series → exact model → compatibility confirmation; manual identification guide (Windows/Mac/sticker); “request a model” and verification flows. Unverified models are never presented as compatible.
- Catalogue with category, colour, model-compatibility and price filters plus 4 sort orders.
- Product pages: gallery + laptop mockup, exact model selector, coverage selector, material/finish, custom text, live print specification with template diagram, reviews, related products.
- Custom editor: artwork upload, text layers, drag & drop, scale/rotate, undo/redo, draft saving (local), SVG/PNG export, exact template visualisation with cut/bleed/safe guides, live print validation.
- Cart drawer + cart page + guest checkout (Algerian phone validation, 58 wilayas, home/office delivery, DZD totals shown before confirmation).
- Payments: cash on delivery, plus BaridiMob/CCP with transaction reference + receipt upload and admin verification when instructions are configured. CIB/Edahabia stay disabled until a real gateway is integrated.
- Order confirmation with access token, public order tracking (order number **and** phone required), customer accounts (optional, guest orders are associated by verified phone).

### Admin (French UI, `/admin`)
Dashboard · Orders (status workflow, model/artwork verification, payment verification, shipping tracking number, customer message, production jobs) · Production/print queue (QC fields) · Payments · Catalogue (brands, series, models, templates with per-coverage availability and measured dimensions) · Designs/products · Materials · Delivery fees for all 58 wilayas · Customers · Model & support requests · Reviews moderation · Reports (revenue based on **collected** payments) · Settings (announcements, contact, payment instructions, COD, promo thresholds, password) · Audit log.

Role-aware: `owner`/`admin` can reach settings and audit; `operator` is limited to order/production work.

### Internationalisation
Every customer-facing string exists in `ar`, `fr` and `en`; the Arabic UI renders RTL with the Cairo font, Latin locales use Inter. Both fonts are bundled locally (no runtime CDN dependency).

---

## Architecture

```
src/
  app/
    (store)/[locale]/...     customer storefront (ar default, fr, en)
    (admin)/admin/...        admin panel (French)
    api/...                  search, orders, tracking, uploads, files, payment proof, promo, reviews…
    layout.tsx               root html lang/dir from the x-locale header set by middleware
    sitemap.ts, robots.ts, icon.svg, globals.css
  components/{store,ui,admin}
  lib/
    db.ts                    SQLite singleton (auto-migrate + seed) and all/get/run/tx helpers
    schema.sql → schema.ts    embedded schema (single source of truth)
    seed.ts, seed-data/      catalogue, designs, wilayas
    print.ts                 print engine: mm/cm/in/px, DPI, bleed, safe zone, cut path, validation
    orders.ts                server-side pricing + order creation + access rules
    auth.ts                  HMAC-signed session cookies (admin & customer)
    search.ts                accent/Arabic-aware, typo-tolerant search
    i18n/                    dictionaries + locale config
  middleware.ts              locale redirect + x-locale + NEXT_LOCALE cookie
e2e/                         Playwright specs
tests/unit/                  node:test specs
scripts/                     db reset, screenshot capture, test PNG generator
storage/                     SQLite DB + uploads (gitignored)
```

**Money** is stored as integer DZD. **All prices are recomputed on the server** in `createOrder()` from the database (product, coverage, material, delivery wilaya, promo) — the client never decides what an order costs.

**Uploads** are validated by magic bytes (PNG/JPEG/SVG/PDF/TIFF), size-limited, SVG-sanitised, and served with `nosniff` + sandbox CSP. Receipts live in `storage/private` and are only readable by an authenticated admin. Customer artwork lives in `storage/uploads`.

---

## Compatibility and measurement honesty

The device database stores brand, series, exact model, product number, identifiers, dimensions, ports/vents, template version, source, date and verification status. **No measurement is presented as verified unless it was physically verified.**

Seeded templates are `provisional`: lid dimensions only, derived from manufacturer-published external dimensions, with a source label stating that physical confirmation is required. Only the top-lid coverage is enabled for them; palm rest, trackpad, keyboard deck, bottom and full-skin coverages stay disabled until someone measures them (admin → Catalogue → template). The UI shows “Provisoire” and the production workflow includes a compatibility check step. Models without templates can still be requested for verification.

---

## Tests

Results on this machine (Node 24, Windows):

- `npm run lint` (tsc) — **passes**
- `npm run test:unit` — **13/13 passing** (print conversions, 300 DPI validation, artwork too small/low-res/transparent warnings, unavailable coverage, Algerian phone formats, colour families, DZD formatting)
- `npm run test:e2e` (Playwright, Chromium) — **17/17 passing**, covering:
  - AR/FR/EN rendering with correct `lang`/`dir`
  - no horizontal overflow at 320, 360, 390, 430, 768, 1024, 1366, 1440, 1920 px on home, shop, product, finder and checkout
  - no browser console errors on key pages
  - autocomplete search, finder pre-selection
  - full cart → checkout → order → tracking journey
  - custom editor upload → print validation → add to cart
  - order-access denial without token
  - admin login (wrong + right credentials), every admin module, order detail
  - API security: upload type/size/SVG-script rejection, admin-only private files, tracking requires matching phone, order input validation
- `npm run build` — production build **passes**

---

## Known limitations

- **Template measurements are provisional** and only top-lid coverages are enabled. Physical measurement of each chassis revision is a business task that code cannot invent.
- **Communes**: the location table is seeded with each wilaya's chef-lieu; checkout accepts a commune as free text with suggestions from the table. Full commune lists can be imported into SQLite by an administrator.
- **Online card payments (CIB/Edahabia)** are not integrated: no authorised gateway is configured, so the methods are displayed as unavailable instead of pretending.
- **Notifications**: no SMS or email provider is configured; orders are confirmed by phone, as the product flow states. WhatsApp/phone buttons only appear once real numbers are set in Settings.
- **Product imagery** is original generated SVG artwork and stylised mockups, not studio photography.
- **Wishlist and editor drafts** are stored on the device (localStorage), not synced to accounts.
- Delivery tariffs are demo defaults and must be reviewed per carrier in Admin → Livraison.
- Reviews are moderated manually; verified-purchase marking is a manual admin step.
- Admin UI is French-only by design; the storefront is fully trilingual.
- One dependency advisory remains in Next 15's bundled PostCSS; fixing it requires the Next 16 major upgrade.

## Deployment readiness

- Production build passes; all pages are dynamic (DB-backed) and run on the Node.js runtime with `node:sqlite`.
- Set `AUTH_SECRET` (required), `NEXT_PUBLIC_SITE_URL`, and admin credentials; persist `storage/` on a volume with backups.
- Review delivery fees, payment instructions, WhatsApp/support numbers, and templates in the admin panel before going live.
- Uploads and receipts are stored on disk; for multi-instance deployments move `storage/` to shared storage.

## Artwork licence

All design artwork in this repository was generated programmatically as original vector compositions (Lamsa Studio). No third-party or copyrighted character artwork is included.
