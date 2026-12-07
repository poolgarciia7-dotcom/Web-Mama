# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Static catalog website for a family furniture shop, built with Astro (no UI framework, no backend). The owner writes in Spanish; all site copy, file names, content fields and code identifiers are in Spanish — keep it that way.

## Commands

```bash
npm install
npm run dev       # dev server at http://localhost:4321
npm run build     # static output in dist/ — the main correctness check (validates product frontmatter)
npm run preview   # serve dist/
```

There are no tests or linter. To check a GitHub Pages-style subpath build locally, set `BASE_PATH=/Web-Mama` for **both** `build` and `preview` (preview with a different base 404s everything).

## Architecture

- **Products are a content collection**, defined in `src/content.config.ts`: one folder per product at `src/content/productos/<slug>/` containing `index.md` (frontmatter + Markdown description) and its photos. The folder name is the entry `id` and the URL slug (`/catalogo/<slug>/`). Photos are referenced relatively (`./foto-1.jpg`) and validated/optimized via the `image()` schema helper; the first photo is the cover. The README has the full frontmatter template.
- **Editable data lives in `src/data/*.json`** (`tienda.json`: contact, address, hours as day codes + time slots, socials, legal, store-photo list; `servicios.json`; `secciones.json` = catalog sections). `src/config/tienda.ts` imports and types them (plus `disponibilidades`, `textoDias()`). The collection schema derives the category enum from `secciones.json`. Values marked `[PENDIENTE]` / sample text are placeholders.
- **Non-technical editing via Sveltia CMS** at `/admin/` (`public/admin/index.html` + `config.yml`, GitHub backend on `main`, sign-in with a fine-grained token; see GUIA-EDITAR.md). Any change to frontmatter fields or the JSON shape must be mirrored in `public/admin/config.yml` — validate it against `https://unpkg.com/@sveltia/cms/schema/sveltia-cms.json`. The CMS writes empty fields as `''`/`null` and image names without `./`; the content schema preprocesses those, keep it tolerant. Panel look: `public/admin/panel.css` overrides Sveltia's `--sui-*` CSS variables (brand red, Inter) and draws the product form's step headings via `section.field[data-key-path=…]::before` (scoped by `html[data-coleccion]`, set in `index.html`) — if you rename/reorder product fields, update those selectors. `public/admin/vista-previa.js` (+ `.css`) is the product preview template (React via `CMS.React`), mirroring `etiquetasProducto()` and the card/product page by hand; keep it in sync when badge rules or fields change.
- **`src/lib/util.ts`**: `getProductos()` (published only, newest `fecha` first) is how pages should fetch products; `url()` must wrap every internal link/asset path so the configurable `base` works; `formatoPrecio()` renders "Consultar precio" when `precio` is absent.
- **Trilingual (es default, ca under `/ca/`, en under `/en/`)**: pages live in `src/pages/[...lang]/` and use `getStaticPaths = rutasIdioma` (product pages build every lang themselves); the language list is `listaIdiomas`/`Idioma` (type in `src/config/tienda.ts`). UI strings are in `src/i18n/index.ts` (`t(lang, key)`, `ca`/`en` dicts are type-checked against `es`); config texts are `{ es, ca?, en? }` objects read with `tx()` (falls back to es). Components get the language from the URL with `idiomaDe(Astro.url)`; build internal links with `urlIdioma(lang, path)`. Legal pages (`src/pages/legal/`) are Spanish only (`soloCastellano`).
- **Translation storage = Sveltia i18n `single_file_default_root`**: in product frontmatter and in `src/data/*.json`, Spanish values sit at the root and translations in `ca:` / `en:` objects (plus a CMS-managed `lang: [es, ca, en]`); lists (servicios, secciones) are repeated whole under `ca`/`en`, matched by index. `src/config/tienda.ts` rebuilds `{ es, ca, en }` Texto objects from that; products read translations via `traduccion()`, `nombreProducto()`, `detallesProducto()` in `util.ts`, and translated `body` is Markdown rendered with `marked`. Fields marked `i18n: true` in `config.yml` are the translatable ones — keep them in sync with what the site reads. Machine translation is Sveltia's built-in button (each editor enters their own Gemini / Google Cloud key in the browser); nothing translates at build time.
- **Two top-level tabs** in the header: "La tienda" (`/`, the landing page holding store gallery, location/map, hours and contact) and "Catálogo". There is no separate contact page; contact/location are `/#contacto` and `/#ubicacion`.
- **Catalog is grouped into sections**, one per entry in `categorias` (order taken from that list; empty ones show "Próximamente"). Section tabs use the URL hash (`/catalogo/#<id>`), used by home-page cards and product breadcrumbs. Filtering/sorting is client-side: cards carry `data-disponibilidad` / `data-precio` and an inline script hides/reorders them within each section.
- Store photos for the home gallery are any images in `src/assets/tienda/` (loaded via `import.meta.glob` in `src/lib/tienda-fotos.ts`, sorted by filename; the first is the hero).
- Products with `destacado` appear in the home "Destacados" section. Product badges come from `etiquetasProducto()` (oferta / últimas unidades / nuevo by `fecha` within `diasNovedad` / vendido). Favourites are client-only (localStorage via `src/scripts/favoritos.ts`, `[data-fav]` buttons, page `/favoritos/` rendered from embedded JSON). There are no cookies; the Google Maps iframe (`Mapa.astro`) only loads after consent (`src/scripts/consentimiento.ts`, banner `AvisoCookies.astro`).
- SEO: `Base.astro` sets canonical/hreflang/OG and accepts `jsonld`; home emits FurnitureStore (`src/lib/seo.ts`), product pages emit Product. Sitemap via `@astrojs/sitemap`, `robots.txt` from `src/pages/robots.txt.ts`.
- Fonts are self-hosted via `@fontsource-variable` (Fraunces for headings, Inter for text) — don't switch to Google Fonts CDN (GDPR).
- Contact is via WhatsApp deep links (`enlaceWhatsApp`), phone, email and social links (`src/components/Redes.astro`); there is no form or backend.
- Styling is a single global stylesheet `src/styles/global.css`; brand colours (red from the shop logo, white background, near-black text) are the CSS variables at its top. Elements with `data-aparecer` fade in on scroll (`src/scripts/animaciones.ts`).

## Deployment

`.github/workflows/deploy.yml` builds on push to `main` and deploys to GitHub Pages, passing `SITE_URL` and `BASE_PATH` from `actions/configure-pages` into `astro.config.mjs`. Pages must be set to "GitHub Actions" in repo settings.

## Sample content

The `ejemplo-*` product folders, their placeholder photos and `src/assets/tienda/tienda-*.jpg` are demo data meant to be deleted once real products are added.
