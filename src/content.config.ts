import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { categorias, disponibilidades, estancias } from './config/tienda';

const ids = categorias.map((c) => c.id) as [string, ...string[]];
const estados = Object.keys(disponibilidades) as [string, ...string[]];
const idsEstancias = new Set(estancias.map((e) => e.id));

// El panel de edición puede dejar campos vacíos como "" o null: los tratamos como "sin valor".
const vacio = (v: unknown) => (v === '' || v === null ? undefined : v);
const texto = () => z.preprocess(vacio, z.string().optional());
// Un color puede ser solo un nombre ("Gris perla") o { nombre, color: "#aabbcc", foto }.
const nombreColor = (v: unknown) => (typeof v === 'string' ? v : (v as { nombre?: string } | null)?.nombre);
const nombresColores = () =>
  z.preprocess((v) => (Array.isArray(v) ? v.map(nombreColor).filter(Boolean) : v ?? []), z.array(z.string()).default([]));
const traduccion = () =>
  z.preprocess(
    vacio,
    z
      .object({
        nombre: texto(),
        material: texto(),
        colores: nombresColores(),
        plazoEntrega: texto(),
        configuracion: texto(),
        body: texto(), // descripción en Markdown
        descripcion: texto(), // formato antiguo (antes de "body")
      })
      .transform(({ descripcion, ...t }) => ({ ...t, body: t.body ?? descripcion }))
      .optional(),
  );
const numero = () => z.preprocess(vacio, z.coerce.number().positive().optional());

// Cada producto es una carpeta en src/content/productos/<slug>/
// con un index.md (datos + descripción) y sus fotos al lado.
const productos = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/productos', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: ({ image }) =>
    z.object({
      nombre: z.string(),
      categoria: z.enum(ids),
      // Estancias donde encaja (para los bloques de inspiración de la portada). Las que ya no existan se ignoran.
      estancias: z.preprocess(
        (v) => (Array.isArray(v) ? v.filter((e) => typeof e === 'string' && idsEstancias.has(e)) : typeof v === 'string' && idsEstancias.has(v) ? [v] : []),
        z.array(z.string()).default([]),
      ),
      expuesto: z.preprocess(vacio, z.boolean().default(false)), // se puede ver en la exposición de la tienda
      configurable: z.preprocess(vacio, z.boolean().default(false)), // en tienda se puede pedir en otras medidas/telas/acabados
      configuracion: texto(), // qué se puede cambiar (opcional)
      precio: numero(), // sin precio → "Consultar precio"
      precioAnterior: numero(), // para mostrar rebaja
      ofertaHasta: z.preprocess(vacio, z.coerce.date().optional()), // último día de la oferta; después vuelve sola al precio anterior
      disponibilidad: z.preprocess(vacio, z.enum(estados).default('disponible')),
      fotos: z.preprocess((v) => (Array.isArray(v) ? v.filter(Boolean) : v ?? []), z.array(image()).default([])), // la primera es la portada
      medidas: texto(),
      material: texto(),
      // Colores disponibles. Con "color" sale una muestra redonda; con "foto", al pulsarla cambia la foto.
      colores: z.preprocess(
        (v) => (Array.isArray(v) ? v.filter(Boolean).map((c) => (typeof c === 'string' ? { nombre: c } : c)).filter((c) => c.nombre) : v ?? []),
        z
          .array(
            z.object({
              nombre: z.string(),
              color: z.preprocess(vacio, z.string().regex(/^#[0-9a-f]{3,8}$/i).optional()),
              foto: z.preprocess(vacio, image().optional()),
            }),
          )
          .default([]),
      ),
      unidades: z.preprocess(vacio, z.coerce.number().int().min(0).optional()), // unidades en tienda (para "¡Quedan 2!")
      plazoEntrega: texto(), // p. ej. "Inmediato" o "3–4 semanas"
      ultimasUnidades: z.preprocess(vacio, z.boolean().default(false)), // etiqueta "Últimas unidades"
      nuevo: z.preprocess(vacio, z.boolean().optional()), // fuerza (true) o quita (false) la etiqueta "Nuevo"; si no, se calcula por la fecha
      destacado: z.preprocess(vacio, z.boolean().default(false)), // aparece en la portada
      publicado: z.preprocess(vacio, z.boolean().default(true)), // false = oculto en la web
      fecha: z.preprocess(vacio, z.coerce.date().optional()), // para ordenar (más nuevos primero)
      // Instagram: si está marcado, al desplegar se publica una vez (ver src/lib/instagram.ts)
      instagram: z.preprocess(vacio, z.boolean().default(false)),
      textoInstagram: texto(), // texto propio; vacío = texto automático
      // Traducciones (las escribe el panel). Lo que falte se muestra en castellano.
      lang: z.array(z.string()).optional(), // idiomas activados en el panel; no se usa en la web
      ca: traduccion(),
      en: traduccion(),
    }),
});

export const collections = { productos };
