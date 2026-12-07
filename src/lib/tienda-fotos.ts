import type { ImageMetadata } from 'astro';
import { tienda } from '../config/tienda';

// Fotos de la tienda física para la galería de inicio. El orden lo marca la lista
// "fotos" de src/data/tienda.json (se edita desde el panel); la primera es la portada.
const archivos = import.meta.glob<{ default: ImageMetadata }>('../assets/tienda/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true });
const porNombre = new Map(Object.entries(archivos).map(([ruta, m]) => [ruta.split('/').pop()!, m.default]));

export const fotosTienda: ImageMetadata[] = tienda.fotos
  .map((f) => porNombre.get(f.split('/').pop() ?? ''))
  .filter((f): f is ImageMetadata => Boolean(f));
