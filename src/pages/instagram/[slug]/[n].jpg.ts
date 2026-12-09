// Fotos para Instagram de los muebles pendientes de publicar: /instagram/<mueble>/1.jpg, 2.jpg…
// Instagram solo acepta JPG y en un carrusel recorta todas las fotos a la forma de la primera,
// así que todas se encajan enteras (sin cortar el mueble) sobre fondo blanco en el mismo marco:
// cuadrado 1080 × 1080 si la portada es horizontal, o vertical 1080 × 1350 si no lo es.
import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import { MAX_FOTOS_INSTAGRAM, pendientesInstagram } from '../../../lib/instagram';

const ANCHO = 1080;

export const getStaticPaths = (async () => {
  const rutas = [];
  for (const p of await pendientesInstagram()) {
    const portada = p.data.fotos[0];
    const alto = portada.width >= portada.height ? 1080 : 1350;
    p.data.fotos.slice(0, MAX_FOTOS_INSTAGRAM).forEach((foto, i) => {
      // fsPath: ruta del archivo original (Astro la guarda en cada imagen, aunque no se vea)
      const archivo = (foto as typeof foto & { fsPath?: string }).fsPath;
      if (archivo) rutas.push({ params: { slug: p.id, n: String(i + 1) }, props: { archivo, alto } });
    });
  }
  return rutas;
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { archivo, alto } = props as { archivo: string; alto: number };
  const jpg = await sharp(archivo)
    .rotate() // respeta la orientación de las fotos del móvil
    .resize(ANCHO, alto, { fit: 'contain', background: '#ffffff' })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { 'Content-Type': 'image/jpeg' } });
};
