import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { categorias, disponibilidades } from './config/tienda';

const ids = categorias.map((c) => c.id) as [string, ...string[]];
const estados = Object.keys(disponibilidades) as [string, ...string[]];

// Cada producto es una carpeta en src/content/productos/<slug>/
// con un index.md (datos + descripción) y sus fotos al lado.
const productos = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/productos', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: ({ image }) =>
    z.object({
      nombre: z.string(),
      categoria: z.enum(ids),
      precio: z.number().positive().optional(), // sin precio → "Consultar precio"
      precioAnterior: z.number().positive().optional(), // para mostrar rebaja
      disponibilidad: z.enum(estados).default('disponible'),
      fotos: z.array(image()).default([]), // la primera es la portada
      medidas: z.string().optional(),
      material: z.string().optional(),
      color: z.string().optional(),
      destacado: z.boolean().default(false), // aparece en la portada
      publicado: z.boolean().default(true), // false = oculto en la web
      fecha: z.coerce.date().optional(), // para ordenar (más nuevos primero)
    }),
});

export const collections = { productos };
