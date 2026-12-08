# Web de la tienda de muebles

> **Para editar la web sin tocar código**, usa el panel `/admin/`. Instrucciones en [GUIA-EDITAR.md](GUIA-EDITAR.md).

Web del catálogo de la tienda. Hecha con [Astro](https://astro.build): genera páginas
HTML estáticas, así que se puede alojar gratis (GitHub Pages, Netlify o Cloudflare Pages)
y no necesita base de datos ni servidor.

## Páginas

| Página | Ruta | Archivo |
|---|---|---|
| La tienda (inicio): fotos, secciones del catálogo, ofertas, servicios, historia, opiniones, mapa, horario y contacto | `/` | `src/pages/[...lang]/index.astro` |
| Catálogo por secciones con pestañas, buscador, orden y más filtros (precio, material, color); `/catalogo/#salon` abre una sección y `?q=` busca | `/catalogo/` | `src/pages/[...lang]/catalogo/index.astro` |
| Ficha de producto | `/catalogo/<producto>/` | `src/pages/[...lang]/catalogo/[slug].astro` |
| Novedades: ofertas, recién llegados y «Nuestra selección» | `/novedades/` | `src/pages/[...lang]/novedades.astro` |
| Cómo comprar: pasos y preguntas frecuentes (se edita en el panel, `src/data/comprar.json`) | `/como-comprar/` | `src/pages/[...lang]/como-comprar.astro` |
| Comparar hasta 3 muebles (se eligen con el botón *Comparar* de cada tarjeta; se guardan en el navegador) | `/comparar/` | `src/pages/[...lang]/comparar.astro` |
| Índice del buscador de la cabecera (JSON) | `/buscar.json` | `src/pages/[...lang]/buscar.json.ts` |
| Favoritos (se guardan en el móvil u ordenador de cada cliente, sin registro) | `/favoritos/` | `src/pages/[...lang]/favoritos.astro` |
| Aviso legal, privacidad y cookies (plantillas a revisar) | `/legal/...` | `src/pages/legal/` |

Todas las páginas (salvo las legales) existen también en catalán bajo `/ca/` y en inglés bajo `/en/`. Los textos fijos
están en [`src/i18n/index.ts`](src/i18n/index.ts).

## Datos de la tienda

Nombre, teléfono, WhatsApp, dirección, horario, redes, fotos de la tienda, servicios y
**secciones del catálogo** están en `src/data/*.json` y se editan desde el panel `/admin/`. Todo lo marcado con `[PENDIENTE]` son datos
de relleno. Los colores están al principio de [`src/styles/global.css`](src/styles/global.css).

- **Fotos de la tienda**: panel → La tienda → Datos de la tienda → Fotos de la tienda (se guardan en
  `src/assets/tienda/`). La primera es la foto grande de portada. Las `tienda-*.jpg` actuales son de relleno.
- **Logo**: `src/assets/logo.png`.
- **Secciones del catálogo**: panel → La tienda → Secciones del catálogo (o `src/data/secciones.json`).
  Una sección sin productos aparece como "Próximamente".

## Cómo añadir un producto

1. Crea una carpeta en `src/content/productos/` con un nombre corto, sin espacios ni tildes
   (será la dirección web): por ejemplo `mesa-centro-nogal`.
2. Mete dentro las fotos (`.jpg`, `.png` o `.webp`, del tamaño que salgan del móvil: la web
   las optimiza sola).
3. Crea dentro un archivo `index.md` así:

```md
---
nombre: Mesa de centro de nogal
categoria: salon          # el código de una sección (src/data/secciones.json)
precio: 240               # opcional: sin precio sale "Consultar precio"
precioAnterior: 300       # opcional: muestra el precio tachado
ofertaHasta: 2027-01-31   # opcional: último día de la oferta; después vuelve sola al precio anterior
disponibilidad: disponible  # disponible | bajo-pedido | reservado | vendido
fotos:
  - ./foto-1.jpg          # la primera es la portada
  - ./foto-2.jpg
medidas: 110 × 60 × 45 cm # opcional
material: Nogal macizo    # opcional
colores:                  # opcional: bolitas de color en la ficha
  - nombre: Natural
    color: '#b08a5a'      # opcional: tono de la bolita
    foto: ./foto-2.jpg    # opcional: al pulsarla cambia la foto grande
  - nombre: Blanco roto
plazoEntrega: Inmediato   # opcional
ultimasUnidades: false    # true = etiqueta "Últimas unidades"
unidades: 2               # opcional: con 3 o menos la ficha dice "¡Solo quedan 2!"
destacado: false          # true = sale en la pestaña Novedades (Nuestra selección)
ca:                       # opcional: traducción al catalán (el panel la rellena con "Traducir")
  nombre: Taula de centre de noguera
  material: Noguera massissa
  body: Descripció en català (Markdown).
en:                       # opcional: traducción al inglés
  nombre: Walnut coffee table
  body: English description (Markdown).
publicado: true           # false = oculto
fecha: 2026-12-07         # para ordenar (los más nuevos primero)
---
Descripción del producto. Puede tener varios párrafos, **negritas** y listas.
```

Etiquetas automáticas: **Oferta** si `precioAnterior` es mayor que `precio`; **Nuevo** durante 45 días
desde `fecha` (o fuerza con `nuevo: true/false`); **Vendido** con `disponibilidad: vendido`.

Para quitar un producto: borra su carpeta o pon `publicado: false`.
Para marcarlo vendido: `disponibilidad: vendido` (o desde el panel, en **Cambio rápido ⚡**).

Si las `medidas` tienen tres números (ancho × fondo × alto, en cm o m), la ficha dibuja la silueta
con sus medidas y ofrece el comprobador "¿Cabe en mi casa?".

Los tres productos `ejemplo-*` son de muestra: bórralos al subir los reales.

## Trabajar en local

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # genera la web en dist/
```

## Publicar

`.github/workflows/deploy.yml` publica en GitHub Pages cada vez que se actualiza `main`.
Hay que activarlo una vez en **Settings → Pages → Source: GitHub Actions**.
Con dominio propio, se configura en esa misma pantalla.
