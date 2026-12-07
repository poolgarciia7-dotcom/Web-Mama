import { getCollection, type CollectionEntry } from 'astro:content';
import { categorias, diasNovedad, tienda } from '../config/tienda';
import { t, tx, type Idioma } from '../i18n';

export type Producto = CollectionEntry<'productos'>;

/** Enlace interno que respeta la ruta base del despliegue. */
export function url(path = '/'): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}

/** Enlace interno en un idioma: el catalán va bajo /ca/. */
export function urlIdioma(lang: Idioma, path = '/'): string {
  return url(lang === 'ca' ? `/ca${path.startsWith('/') ? path : `/${path}`}` : path);
}

export function formatoPrecio(n: number | undefined, lang: Idioma = 'es'): string {
  if (n === undefined) return t(lang, 'precio.consultar');
  return new Intl.NumberFormat(lang === 'ca' ? 'ca-ES' : 'es-ES', {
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

export function nombreProducto(p: Producto, lang: Idioma): string {
  return (lang === 'ca' && p.data.ca?.nombre) || p.data.nombre;
}

export function nombreCategoria(id: string, lang: Idioma): string {
  const c = categorias.find((c) => c.id === id);
  return c ? tx(c.nombre, lang) : id;
}

/** Etiquetas automáticas de un producto (en orden de importancia). */
export function etiquetasProducto(p: Producto): ('vendido' | 'oferta' | 'ultimas' | 'nuevo')[] {
  const d = p.data;
  if (d.disponibilidad === 'vendido') return ['vendido'];
  const res: ('oferta' | 'ultimas' | 'nuevo')[] = [];
  if (d.precioAnterior && d.precio && d.precioAnterior > d.precio) res.push('oferta');
  if (d.ultimasUnidades) res.push('ultimas');
  const reciente = d.fecha && Date.now() - d.fecha.getTime() < diasNovedad * 86_400_000;
  if (d.nuevo ?? reciente) res.push('nuevo');
  return res;
}

export function enlaceWhatsApp(texto: string): string {
  return `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(texto)}`;
}

export function telefonoEnlace(): string {
  return `tel:${tienda.telefono.replace(/\s/g, '')}`;
}
