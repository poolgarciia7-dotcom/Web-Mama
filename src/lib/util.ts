import { getCollection, type CollectionEntry } from 'astro:content';
import { categorias, diasNovedad, tienda } from '../config/tienda';
import { regionIdioma, t, tx, type Idioma } from '../i18n';

export type Producto = CollectionEntry<'productos'>;

/** Enlace interno que respeta la ruta base del despliegue. */
export function url(path = '/'): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}

/** Enlace interno en un idioma: el catalán va bajo /ca/ y el inglés bajo /en/. */
export function urlIdioma(lang: Idioma, path = '/'): string {
  return url(lang === 'es' ? path : `/${lang}${path.startsWith('/') ? path : `/${path}`}`);
}

export function formatoPrecio(n: number | undefined, lang: Idioma = 'es'): string {
  if (n === undefined) return t(lang, 'precio.consultar');
  return new Intl.NumberFormat(regionIdioma[lang], {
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

/** Traducción de un producto (lo escrito en "ca:" o "en:"), o nada en castellano. */
export function traduccion(p: Producto, lang: Idioma) {
  return lang === 'es' ? undefined : p.data[lang];
}

export function nombreProducto(p: Producto, lang: Idioma): string {
  return traduccion(p, lang)?.nombre || p.data.nombre;
}

/** Material, colores y plazo de entrega en el idioma pedido (si no están traducidos, en castellano). */
export function detallesProducto(p: Producto, lang: Idioma) {
  const tr = traduccion(p, lang);
  return {
    material: tr?.material || p.data.material,
    colores: tr?.colores?.length ? tr.colores : p.data.colores,
    plazoEntrega: tr?.plazoEntrega || p.data.plazoEntrega,
  };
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
