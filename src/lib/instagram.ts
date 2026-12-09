// Publicación automática en Instagram (ver .github/workflows/deploy.yml y scripts/publicar-instagram.mjs).
// Al generarse, la web deja preparados en /instagram/ las fotos en JPG y el texto de cada
// mueble pendiente; después del despliegue, GitHub los publica y apunta en
// src/data/instagram-publicados.json que ya están, para no repetirlos nunca.
import publicados from '../data/instagram-publicados.json';
import { tienda } from '../config/tienda';
import { textoInstagram } from './texto-instagram.js';
import { detallesProducto, getProductos, type Producto } from './util';

export type PublicacionInstagram = { fecha: string; id?: string; enlace?: string };
export const yaPublicados = publicados as Record<string, PublicacionInstagram>;

/** Instagram admite hasta 10 fotos por publicación (carrusel). */
export const MAX_FOTOS_INSTAGRAM = 10;

/** Muebles marcados para Instagram que aún no se han publicado (con foto y sin vender). */
export async function pendientesInstagram(): Promise<Producto[]> {
  return (await getProductos()).filter(
    (p) => p.data.instagram && !yaPublicados[p.id] && p.data.fotos.length > 0 && p.data.disponibilidad !== 'vendido',
  );
}

export function datosTiendaInstagram() {
  const d = tienda.direccion;
  return {
    direccion: [d.calle, d.ciudad].filter((v) => v && !String(v).includes('[PENDIENTE]')).join(', '),
    telefono: tienda.telefono,
    hashtags: (tienda as { instagram?: { hashtags?: string } }).instagram?.hashtags ?? '',
  };
}

/** Texto de la publicación: el escrito a mano en el panel o, si está vacío, el automático. */
export function textoPublicacion(p: Producto, enlace: string): string {
  const d = p.data;
  if (d.textoInstagram?.trim()) return d.textoInstagram.trim();
  const det = detallesProducto(p, 'es');
  return textoInstagram(
    {
      nombre: d.nombre,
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
      unidades: d.unidades,
      ultimasUnidades: d.ultimasUnidades,
      enlace,
    },
    datosTiendaInstagram(),
  );
}
