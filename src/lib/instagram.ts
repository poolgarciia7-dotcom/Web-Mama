// Publicación automática en Instagram (ver .github/workflows/deploy.yml y scripts/publicar-instagram.mjs).
// Al generarse, la web deja preparados en /instagram/ las fotos en JPG y el texto de cada
// mueble pendiente; después del despliegue, GitHub los publica y apunta en
// src/data/instagram-publicados.json que ya están, para no repetirlos nunca.
import publicados from '../data/instagram-publicados.json';
import historias from '../data/instagram-historias.json';
import reels from '../data/instagram-reels.json';
import { textoDias, tienda } from '../config/tienda';
import { comentarioInstagram, hashtagsReel, textoInstagram, textoReel } from './texto-instagram.js';
import { detallesProducto, getProductos, type Producto } from './util';

export type PublicacionInstagram = { fecha: string; id?: string; enlace?: string };
export const yaPublicados = publicados as Record<string, PublicacionInstagram>;
/** Historias ya publicadas (una por mueble), apuntadas aparte por el mismo flujo de GitHub. */
export const yaHistorias = historias as Record<string, PublicacionInstagram>;

/** Reels ya publicados (uno por mueble), apuntados por .github/workflows/reels.yml. */
export const yaReels = reels as Record<string, PublicacionInstagram>;

/** Instagram admite hasta 10 fotos por publicación (carrusel). */
export const MAX_FOTOS_INSTAGRAM = 10;

/** Muebles marcados para Instagram, publicados en la web, con foto y sin vender. */
async function marcadosInstagram(): Promise<Producto[]> {
  return (await getProductos()).filter((p) => p.data.instagram && p.data.fotos.length > 0 && p.data.disponibilidad !== 'vendido');
}

/** Los que aún no tienen su publicación (carrusel) en Instagram. */
export async function pendientesInstagram(): Promise<Producto[]> {
  return (await marcadosInstagram()).filter((p) => !yaPublicados[p.id]);
}

/** Los que aún no tienen su historia en Instagram. */
export async function pendientesHistoria(): Promise<Producto[]> {
  return (await marcadosInstagram()).filter((p) => !yaHistorias[p.id]);
}

/** Reels que faltan por salir, primero los muebles más antiguos. Sale uno cada víspera de abrir. */
export async function pendientesReel(): Promise<Producto[]> {
  return (await getProductos())
    .filter((p) => p.data.reel && p.data.fotos.length > 0 && p.data.disponibilidad !== 'vendido' && !yaReels[p.id])
    .reverse();
}

/** Primer comentario que pone la tienda en la publicación o el Reel. */
export const comentarioDe = (p: Producto): string => comentarioInstagram({ colores: detallesProducto(p, 'es').colores });

export function datosTiendaInstagram() {
  const d = tienda.direccion;
  const valido = (v?: string) => (v && !String(v).includes('[PENDIENTE]') ? String(v).trim() : '');
  return {
    direccion: [d.calle, d.ciudad].map(valido).filter(Boolean).join(', '),
    partesDireccion: { calle: valido(d.calle), ciudad: [valido(d.codigoPostal), valido(d.ciudad)].filter(Boolean).join(' ') },
    telefono: tienda.telefono,
    hashtags: (tienda as { instagram?: { hashtags?: string } }).instagram?.hashtags ?? '',
  };
}

/** Texto de la publicación o del Reel: el escrito a mano en el panel o, si está vacío, el automático. */
export function textoPublicacion(p: Producto, enlace: string, esReel = false): string {
  const d = p.data;
  if (d.textoInstagram?.trim()) return d.textoInstagram.trim();
  const det = detallesProducto(p, 'es');
  const datos = {
    nombre: d.nombre,
    categoria: d.categoria,
    descripcion: p.body ?? '',
    precio: d.precio,
    precioAnterior: d.precioAnterior,
    ofertaHasta: d.ofertaHasta?.toISOString().slice(0, 10),
    disponibilidad: d.disponibilidad,
    plazoEntrega: det.plazoEntrega,
    colores: det.colores,
    material: det.material,
    medidas: d.medidas,
    expuesto: d.expuesto,
    configurable: d.configurable,
    configuracion: det.configuracion,
    enlace,
  };
  if (!esReel) return textoInstagram(datos, datosTiendaInstagram());
  return textoReel(datos, {
    calle: datosTiendaInstagram().partesDireccion.calle,
    ciudad: tienda.direccion.ciudad,
    dias: textoDias(tienda.horario.flatMap((h) => h.dias), 'es').toLowerCase(),
    hashtags: hashtagsReel(d.categoria, d.nombre),
  });
}
