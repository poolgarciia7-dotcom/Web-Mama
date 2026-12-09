// Imagen vertical para la historia de Instagram de cada mueble pendiente:
// /instagram/<mueble>/historia.jpg (ver src/lib/historia-instagram.ts).
import type { APIRoute, GetStaticPaths } from 'astro';
import { imagenHistoria } from '../../../lib/historia-instagram';
import { pendientesHistoria } from '../../../lib/instagram';
import type { Producto } from '../../../lib/util';

export const getStaticPaths = (async () => {
  const rutas = [];
  for (const p of await pendientesHistoria()) {
    const archivo = (p.data.fotos[0] as (typeof p.data.fotos)[0] & { fsPath?: string }).fsPath;
    if (archivo) rutas.push({ params: { slug: p.id }, props: { producto: p, archivo } });
  }
  return rutas;
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { producto, archivo } = props as { producto: Producto; archivo: string };
  const jpg = await imagenHistoria(producto, archivo);
  return new Response(new Uint8Array(jpg), { headers: { 'Content-Type': 'image/jpeg' } });
};
