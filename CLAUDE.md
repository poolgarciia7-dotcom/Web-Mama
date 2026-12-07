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
- **`src/config/tienda.ts` is the single source of shop data**: name, contact, WhatsApp number, address, opening hours, socials, plus the `categorias` list and `disponibilidades` map. The collection schema derives its enums from these, so adding a category or availability state means editing this file only. Values marked `[PENDIENTE]` are placeholders awaiting real data.
- **`src/lib/util.ts`**: `getProductos()` (published only, newest `fecha` first) is how pages should fetch products; `url()` must wrap every internal link/asset path so the configurable `base` works; `formatoPrecio()` renders "Consultar precio" when `precio` is absent.
- **Two top-level tabs** in the header: "La tienda" (`/`, the landing page holding store gallery, location/map, hours and contact) and "Catálogo". There is no separate contact page; contact/location are `/#contacto` and `/#ubicacion`.
- **Catalog is grouped into sections**, one per entry in `categorias` (order taken from that list; empty ones show "Próximamente"). Section tabs use the URL hash (`/catalogo/#<id>`), used by home-page cards and product breadcrumbs. Filtering/sorting is client-side: cards carry `data-disponibilidad` / `data-precio` and an inline script hides/reorders them within each section.
- Store photos for the home gallery are any images in `src/assets/tienda/` (loaded via `import.meta.glob` in `src/lib/tienda-fotos.ts`, sorted by filename; the first is the hero).
- Contact is via WhatsApp deep links (`enlaceWhatsApp`), phone, email and social links (`src/components/Redes.astro`); there is no form or backend.
- Styling is a single global stylesheet `src/styles/global.css`; brand colours (red from the shop logo, white background, near-black text) are the CSS variables at its top.

## Deployment

`.github/workflows/deploy.yml` builds on push to `main` and deploys to GitHub Pages, passing `SITE_URL` and `BASE_PATH` from `actions/configure-pages` into `astro.config.mjs`. Pages must be set to "GitHub Actions" in repo settings.

## Sample content

The `ejemplo-*` product folders, their placeholder photos and `src/assets/tienda/tienda-*.jpg` are demo data meant to be deleted once real products are added.
