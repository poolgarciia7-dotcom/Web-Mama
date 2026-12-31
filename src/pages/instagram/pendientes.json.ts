// Lista de muebles que GitHub tiene que publicar en Instagram tras este despliegue
// (la lee scripts/publicar-instagram.mjs). Vacía si no hay ninguno pendiente.
// · fotos: las del carrusel (vacío si la publicación ya está hecha).
// · historia: la imagen vertical de la historia (sin ella si la historia ya está hecha).
import type { APIRoute } from 'astro';
import { comentarioDe, MAX_FOTOS_INSTAGRAM, pendientesHistoria, pendientesInstagram, textoPublicacion } from '../../lib/instagram';
import { url, type Producto } from '../../lib/util';

export const GET: APIRoute = async ({ site }) => {
  const absoluta = (ruta: string) => new URL(url(ruta), site).href;
  const publicacion = await pendientesInstagram();
  const historia = await pendientesHistoria();
  const muebles = new Map<string, Producto>([...publicacion, ...historia].map((p) => [p.id, p]));
  const lista = [...muebles.values()].map((p) => {
    const enlace = absoluta(`/catalogo/${p.id}/`);
    const conPublicacion = publicacion.some((x) => x.id === p.id);
    return {
      slug: p.id,
      nombre: p.data.nombre,
      enlace,
      texto: textoPublicacion(p, enlace),
      comentario: comentarioDe(p),
      fotos: conPublicacion ? p.data.fotos.slice(0, MAX_FOTOS_INSTAGRAM).map((_, i) => absoluta(`/instagram/${p.id}/${i + 1}.jpg`)) : [],
      ...(historia.some((x) => x.id === p.id) ? { historia: absoluta(`/instagram/${p.id}/historia.jpg`) } : {}),
    };
  });
  return new Response(JSON.stringify(lista, null, 2), { headers: { 'Content-Type': 'application/json' } });
};
