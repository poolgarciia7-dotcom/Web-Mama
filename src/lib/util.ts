import { getCollection, type CollectionEntry } from 'astro:content';
import { categorias, diasNovedad, estancias, tienda } from '../config/tienda';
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
/** Fecha de hoy en la tienda (hora de Madrid) como "AAAA-MM-DD". */
export function hoyTienda(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
}

/** true si la fecha "hasta" (incluida) ya pasó. Sin fecha nunca caduca. */
export function caducado(hasta?: Date | string): boolean {
  if (!hasta) return false;
  const dia = typeof hasta === 'string' ? hasta.slice(0, 10) : hasta.toISOString().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(dia) && dia < hoyTienda();
}

/** Fecha corta en el idioma de la página ("31 de enero"). */
export function formatoFecha(fecha: Date, lang: Idioma): string {
  return new Intl.DateTimeFormat(regionIdioma[lang], { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(fecha);
}

/** Si la oferta ya terminó, el producto vuelve a su precio de antes (la web se reconstruye cada noche). */
function sinOfertaCaducada(p: Producto): Producto {
  const d = p.data;
  if (!caducado(d.ofertaHasta)) return p;
  const enOferta = d.precioAnterior && d.precio && d.precioAnterior > d.precio;
  return { ...p, data: { ...d, precio: enOferta ? d.precioAnterior : d.precio, precioAnterior: undefined, ofertaHasta: undefined } };
}

export async function getProductos(): Promise<Producto[]> {
  const todos = (await getCollection('productos', ({ data }) => data.publicado)).map(sinOfertaCaducada);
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
    // Nombres de los colores, traducidos por posición si hay traducción.
    colores: p.data.colores.map((c, i) => tr?.colores?.[i] || c.nombre),
    plazoEntrega: tr?.plazoEntrega || p.data.plazoEntrega,
    configuracion: tr?.configuracion || p.data.configuracion,
  };
}

export function nombreEstancia(id: string, lang: Idioma): string {
  const e = estancias.find((e) => e.id === id);
  return e ? tx(e.nombre, lang) : id;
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

/**
 * Medidas en cm a partir del texto "ancho × fondo × alto" (p. ej. "210 × 90 × 85 cm").
 * Acepta x, ×, * o comas decimales; si está en metros ("1,80 × 0,9 × 0,75 m") pasa a cm.
 * Devuelve undefined si no hay exactamente tres números.
 */
export function medidasNumericas(texto?: string): { ancho: number; fondo: number; alto: number } | undefined {
  if (!texto) return undefined;
  const numeros = [...texto.matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => Number(m[0].replace(',', '.')));
  if (numeros.length !== 3) return undefined;
  const enMetros = /\bm\b/i.test(texto) && !/cm/i.test(texto);
  const [ancho, fondo, alto] = numeros.map((n) => Math.round(enMetros ? n * 100 : n));
  return ancho && fondo && alto ? { ancho, fondo, alto } : undefined;
}
