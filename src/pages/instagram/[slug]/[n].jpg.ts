// Fotos para Instagram de los muebles pendientes de publicar: /instagram/<mueble>/1.jpg, 2.jpg…
// Instagram solo acepta JPG y en un carrusel recorta todas las fotos a la forma de la primera,
// así que el marco tiene la forma de la portada (entre 4:5 vertical y 1,91:1 horizontal, lo que
// admite Instagram). Las que tienen otra forma muy distinta salen enteras, con la misma foto difuminada detrás.
import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import { MAX_FOTOS_INSTAGRAM, pendientesInstagram } from '../../../lib/instagram';

const ANCHO = 1080;
const FORMA_MIN = 0.8;
const FORMA_MAX = 1.91;

export const getStaticPaths = (async () => {
  const rutas = [];
  for (const p of await pendientesInstagram()) {
    const portada = p.data.fotos[0];
    const forma = Math.min(FORMA_MAX, Math.max(FORMA_MIN, portada.width / portada.height));
    const alto = Math.round(ANCHO / forma);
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
  // rotate(): respeta la orientación de las fotos del móvil; flatten(): blanco bajo las transparencias
  const foto = await sharp(archivo).rotate().flatten({ background: '#ffffff' }).toBuffer();
  const { width, height } = await sharp(foto).metadata();
  const diferencia = width! / height! / (ANCHO / alto);
  const marco = sharp(foto).resize(ANCHO, alto, { fit: 'cover' });
  // Si casi coincide con el marco, se recorta ese poco; si no, entera sobre el fondo difuminado.
  if (diferencia < 0.85 || diferencia > 1.18) {
    const entera = await sharp(foto).resize(ANCHO, alto, { fit: 'inside' }).toBuffer();
    marco.blur(40).composite([{ input: entera, gravity: 'centre' }]);
  }
  const jpg = await marco
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { 'Content-Type': 'image/jpeg' } });
};
