import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { categorias, disponibilidades } from './config/tienda';

const ids = categorias.map((c) => c.id) as [string, ...string[]];
const estados = Object.keys(disponibilidades) as [string, ...string[]];

// El panel de edición puede dejar campos vacíos como "" o null: los tratamos como "sin valor".
const vacio = (v: unknown) => (v === '' || v === null ? undefined : v);
const texto = () => z.preprocess(vacio, z.string().optional());
const numero = () => z.preprocess(vacio, z.coerce.number().positive().optional());

// Cada producto es una carpeta en src/content/productos/<slug>/
// con un index.md (datos + descripción) y sus fotos al lado.
const productos = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/productos', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: ({ image }) =>
    z.object({
      nombre: z.string(),
      categoria: z.enum(ids),
      precio: numero(), // sin precio → "Consultar precio"
      precioAnterior: numero(), // para mostrar rebaja
      disponibilidad: z.preprocess(vacio, z.enum(estados).default('disponible')),
      fotos: z.preprocess((v) => (Array.isArray(v) ? v.filter(Boolean) : v ?? []), z.array(image()).default([])), // la primera es la portada
      medidas: texto(),
      material: texto(),
      colores: z.preprocess((v) => (Array.isArray(v) ? v.filter(Boolean) : v ?? []), z.array(z.string()).default([])), // colores disponibles
      plazoEntrega: texto(), // p. ej. "Inmediato" o "3–4 semanas"
      ultimasUnidades: z.preprocess(vacio, z.boolean().default(false)), // etiqueta "Últimas unidades"
      nuevo: z.preprocess(vacio, z.boolean().optional()), // fuerza (true) o quita (false) la etiqueta "Nuevo"; si no, se calcula por la fecha
      destacado: z.preprocess(vacio, z.boolean().default(false)), // aparece en la portada
      publicado: z.preprocess(vacio, z.boolean().default(true)), // false = oculto en la web
      fecha: z.preprocess(vacio, z.coerce.date().optional()), // para ordenar (más nuevos primero)
      // Traducción opcional al catalán; si falta, se muestra el castellano
      ca: z.preprocess(vacio, z.object({ nombre: texto(), descripcion: texto() }).optional()),
    }),
});

export const collections = { productos };
