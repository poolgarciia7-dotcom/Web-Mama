// Muebles con el Reel marcado en el panel que aún no lo tienen. La lee .github/workflows/reels.yml,
// que cada víspera de abrir hace el vídeo del primero (scripts/reel) y lo publica.
import type { APIRoute } from 'astro';
import { relative } from 'node:path';
import { comentarioDe, datosTiendaInstagram, pendientesReel, textoPublicacion } from '../../lib/instagram';
import { tienda } from '../../config/tienda';
import { medidasNumericas, url } from '../../lib/util';

export const GET: APIRoute = async ({ site }) => {
  const { calle } = datosTiendaInstagram().partesDireccion;
  const lista = (await pendientesReel()).map((p) => {
    const d = p.data;
    return {
      slug: p.id,
      nombre: d.nombre,
      categoria: d.categoria,
      texto: textoPublicacion(p, new URL(url(`/catalogo/${p.id}/`), site).href, true),
      comentario: comentarioDe(p),
      fotos: d.fotos.map((f) => (f as typeof f & { fsPath?: string }).fsPath).filter((f): f is string => !!f).map((f) => relative(process.cwd(), f)),
      precio: d.precio,
      precioAnterior: d.precioAnterior,
      ofertaHasta: d.ofertaHasta?.toISOString().slice(0, 10),
      expuesto: d.expuesto,
      material: d.material,
      colores: d.colores.map((c) => ({ nombre: c.nombre, color: c.color })),
      dimensiones: medidasNumericas(d.medidas),
      lugar: { calle, ciudad: tienda.direccion.ciudad },
    };
  });
  return new Response(JSON.stringify(lista, null, 2), { headers: { 'Content-Type': 'application/json' } });
};
