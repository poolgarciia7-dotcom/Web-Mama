import type { ImageMetadata } from 'astro';

// Fotos de la tienda física: cualquier imagen en src/assets/tienda/ sale en la
// galería de inicio, ordenadas por nombre de archivo (la primera es la portada).
const archivos = import.meta.glob<{ default: ImageMetadata }>('../assets/tienda/*.{jpg,jpeg,png,webp}', { eager: true });

export const fotosTienda: ImageMetadata[] = Object.keys(archivos)
  .sort()
  .map((k) => archivos[k].default);
