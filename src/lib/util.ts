import { getCollection, type CollectionEntry } from 'astro:content';
import { tienda } from '../config/tienda';

export type Producto = CollectionEntry<'productos'>;

/** Enlace interno que respeta la ruta base del despliegue. */
export function url(path = '/'): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}

export function formatoPrecio(n?: number): string {
  if (n === undefined) return 'Consultar precio';
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: tienda.moneda,
    maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
  }).format(n);
}

/** Productos publicados, los más nuevos primero. */
export async function getProductos(): Promise<Producto[]> {
  const todos = await getCollection('productos', ({ data }) => data.publicado);
  return todos.sort(
    (a, b) => (b.data.fecha?.getTime() ?? 0) - (a.data.fecha?.getTime() ?? 0) || a.data.nombre.localeCompare(b.data.nombre, 'es'),
  );
}

export function enlaceWhatsApp(texto: string): string {
  return `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(texto)}`;
}
