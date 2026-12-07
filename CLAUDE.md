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
- **Catalog filtering is client-side**: all cards are rendered statically in `src/pages/catalogo/index.astro` with `data-categoria` / `data-disponibilidad` / `data-precio` attributes, and an inline script hides/reorders them. `?categoria=<id>` preselects a filter (used by home-page links and breadcrumbs).
- Category chips only show categories that currently have products.
- Contact is via WhatsApp deep links (`enlaceWhatsApp`) and phone; there is no form or backend.
- Styling is a single global stylesheet `src/styles/global.css`; brand colours are the CSS variables at its top.

## Deployment

`.github/workflows/deploy.yml` builds on push to `main` and deploys to GitHub Pages, passing `SITE_URL` and `BASE_PATH` from `actions/configure-pages` into `astro.config.mjs`. Pages must be set to "GitHub Actions" in repo settings.

## Sample content

The `ejemplo-*` product folders and their generated placeholder photos are demo data meant to be deleted once real products are added.
