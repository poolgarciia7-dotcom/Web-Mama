// Lista de muebles que GitHub tiene que publicar en Instagram tras este despliegue
// (la lee scripts/publicar-instagram.mjs). Vacía si no hay ninguno pendiente.
import type { APIRoute } from 'astro';
import { MAX_FOTOS_INSTAGRAM, pendientesInstagram, textoPublicacion } from '../../lib/instagram';
import { url } from '../../lib/util';

export const GET: APIRoute = async ({ site }) => {
  const absoluta = (ruta: string) => new URL(url(ruta), site).href;
  const lista = (await pendientesInstagram()).map((p) => {
    const enlace = absoluta(`/catalogo/${p.id}/`);
    return {
      slug: p.id,
      nombre: p.data.nombre,
      enlace,
      texto: textoPublicacion(p, enlace),
      fotos: p.data.fotos.slice(0, MAX_FOTOS_INSTAGRAM).map((_, i) => absoluta(`/instagram/${p.id}/${i + 1}.jpg`)),
    };
  });
  return new Response(JSON.stringify(lista, null, 2), { headers: { 'Content-Type': 'application/json' } });
};
