// Índice ligero para el buscador de la cabecera (se descarga solo al abrirlo).
import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import { rutasIdioma, type Idioma } from '../../i18n';
import { detallesProducto, formatoPrecio, getProductos, nombreCategoria, nombreProducto, traduccion, urlIdioma } from '../../lib/util';

export const getStaticPaths = rutasIdioma;

export const GET: APIRoute = async ({ props }) => {
  const { lang } = props as { lang: Idioma };
  const productos = await getProductos();
  const indice = await Promise.all(
    productos.map(async (producto) => {
      const p = producto.data;
      const nombre = nombreProducto(producto, lang);
      const { material, colores } = detallesProducto(producto, lang);
      const seccion = nombreCategoria(p.categoria, lang);
      const texto = (traduccion(producto, lang)?.body ?? producto.body ?? '').slice(0, 400);
      return {
        i: producto.id,
        n: nombre,
        s: seccion,
        p: formatoPrecio(p.precio, lang),
        u: urlIdioma(lang, `/catalogo/${producto.id}/`),
        f: p.fotos[0] ? (await getImage({ src: p.fotos[0], width: 120, height: 120, fit: 'cover', format: 'webp' })).src : '',
        b: [nombre, p.nombre, material, colores.join(' '), seccion, texto].filter(Boolean).join(' '),
      };
    }),
  );
  return new Response(JSON.stringify(indice), { headers: { 'Content-Type': 'application/json' } });
};
