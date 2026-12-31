// Imagen de la historia de Instagram de cada mueble (1080 × 1920, JPG):
// logo, foto de portada, nombre, precio, «Toca nuestro perfil para ver más» y la
// dirección de la tienda. Se dibuja con satori (texto con las fuentes de la web, sin
// depender de las que tenga instaladas el ordenador que construye) y sharp la pasa a JPG.
// Instagram tapa unos 250 px arriba (barra de progreso y perfil) y abajo (responder),
// así que todo lo importante queda dentro de esa franja central.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { datosTiendaInstagram } from './instagram';
import { formatoPrecio, type Producto } from './util';

const ANCHO = 1080;
const ALTO = 1920;
const ROJO = '#c62828'; // el rojo del logo (--marca en global.css)
const TEXTO = '#1c1c1c';
const SUAVE = '#5e5e5e';
const FONDO = '#f6f5f3';
const FOTO = { ancho: 960, alto: 780 };

const raiz = process.cwd();
const fuente = (paquete: string, archivo: string) => readFile(join(raiz, 'node_modules/@fontsource', paquete, 'files', archivo));

let fuentes: Promise<Parameters<typeof satori>[1]['fonts']> | undefined;
function cargarFuentes() {
  fuentes ??= (async () => {
    const lista: [string, string, string, 400 | 500 | 600 | 700][] = [];
    for (const sub of ['latin', 'latin-ext']) {
      lista.push(['Fraunces', 'fraunces', `fraunces-${sub}-600-normal.woff`, 600]);
      for (const peso of [500, 700] as const) lista.push(['Inter', 'inter', `inter-${sub}-${peso}-normal.woff`, peso]);
    }
    return Promise.all(
      lista.map(async ([name, paquete, archivo, weight]) => ({ name, data: await fuente(paquete, archivo), weight, style: 'normal' as const })),
    );
  })();
  return fuentes;
}

let logo: Promise<{ src: string; ancho: number; alto: number }> | undefined;
function cargarLogo() {
  logo ??= (async () => {
    const alto = 120;
    const { data, info } = await sharp(join(raiz, 'src/assets/logo.png')).resize({ height: alto * 2 }).png().toBuffer({ resolveWithObject: true });
    return { src: `data:image/png;base64,${data.toString('base64')}`, ancho: Math.round((info.width / info.height) * alto), alto };
  })();
  return logo;
}

// Elementos para satori (lo mismo que JSX, escrito a mano).
type Nodo = { type: string; props: Record<string, unknown> };
const el = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Nodo => ({
  type,
  props: { style: { display: 'flex', ...style }, children, ...extra },
});

/** Chincheta de ubicación (no hay emojis en las fuentes). */
const chincheta = (color: string) =>
  el(
    'svg',
    { width: 42, height: 42, flexShrink: 0 },
    [
      { type: 'path', props: { d: 'M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7z', fill: color } },
      { type: 'circle', props: { cx: 12, cy: 9, r: 2.6, fill: '#fff' } },
    ],
    { viewBox: '0 0 24 24' },
  );

export async function imagenHistoria(p: Producto, archivoPortada: string): Promise<Buffer> {
  const d = p.data;
  const [fonts, marca] = await Promise.all([cargarFuentes(), cargarLogo()]);
  // Nombres muy largos: se cortan por una palabra para que quepan en tres líneas como mucho
  const nombre = d.nombre.length > 80 ? `${d.nombre.slice(0, 78).replace(/\s+\S*$/, '')}…` : d.nombre;
  // Los nombres que ocupan más de una línea dejan menos alto para la foto
  const { data: foto, info } = await sharp(archivoPortada)
    .rotate()
    .resize(FOTO.ancho, nombre.length > 24 ? FOTO.alto - 100 : FOTO.alto, { fit: 'inside' })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: 90 })
    .toBuffer({ resolveWithObject: true });

  const { calle, ciudad } = datosTiendaInstagram().partesDireccion;
  const oferta = d.precioAnterior && d.precio && d.precioAnterior > d.precio;

  const arbol = el(
    'div',
    {
      width: ANCHO,
      height: ALTO,
      flexDirection: 'column',
      alignItems: 'center',
      backgroundColor: FONDO,
      fontFamily: 'Inter',
      color: TEXTO,
    },
    [
      el('div', { height: 180, flexShrink: 0 }), // zona que tapa Instagram arriba
      { type: 'img', props: { src: marca.src, width: marca.ancho, height: marca.alto } },
      el('div', { flexGrow: 1, minHeight: 40 }),
      // Foto de portada entera (sin recortar el mueble), con las esquinas redondeadas
      {
        type: 'img',
        props: {
          src: `data:image/jpeg;base64,${foto.toString('base64')}`,
          width: info.width,
          height: info.height,
          style: { borderRadius: 36, boxShadow: '0 10px 40px rgba(0,0,0,0.10)', flexShrink: 0 },
        },
      },
      el(
        'div',
        {
          marginTop: 40,
          fontFamily: 'Fraunces',
          fontWeight: 600,
          fontSize: nombre.length > 50 ? 52 : nombre.length > 28 ? 60 : 72,
          lineHeight: 1.12,
          textAlign: 'center',
          justifyContent: 'center',
          maxWidth: 940,
          letterSpacing: '-0.01em',
        },
        nombre,
      ),
      el('div', { marginTop: 16, alignItems: 'baseline', gap: 24 }, [
        oferta ? el('div', { fontSize: 44, fontWeight: 500, color: SUAVE, textDecoration: 'line-through' }, formatoPrecio(d.precioAnterior)) : null,
        el('div', { fontSize: d.precio === undefined ? 52 : 76, fontWeight: 700, color: ROJO }, formatoPrecio(d.precio)),
      ].filter(Boolean)),
      el('div', { height: 44, flexShrink: 0 }),
      // Aviso de que hay más en el perfil (enlace de la bio)
      el(
        'div',
        {
          alignItems: 'center',
          gap: 18,
          backgroundColor: ROJO,
          color: '#ffffff',
          borderRadius: 999,
          padding: '22px 44px',
          fontSize: 38,
          fontWeight: 700,
        },
        [
          el('svg', { width: 40, height: 40 }, [{ type: 'path', props: { d: 'M12 19V5M5 12l7-7 7 7', stroke: '#fff', 'stroke-width': 2.6, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } }], { viewBox: '0 0 24 24' }),
          'Toca nuestro perfil para ver más',
        ],
      ),
      // Dirección de la tienda, centrada, con la chincheta en la primera línea;
      // se parte en « - » para que no quede una palabra suelta
      calle || ciudad
        ? el('div', { marginTop: 30, flexDirection: 'column', alignItems: 'center', maxWidth: 940, fontSize: 38, lineHeight: 1.35, textAlign: 'center' },
            [...calle.split(' - ').filter(Boolean), ciudad].filter(Boolean).map((linea, i) =>
              el('div', { alignItems: 'center', gap: 10, ...(linea === ciudad ? { fontWeight: 500, color: SUAVE } : { fontWeight: 700 }) }, [i === 0 ? chincheta(ROJO) : null, el('div', {}, linea)].filter(Boolean)),
            ))
        : null,
      el('div', { flexGrow: 1 }), // lo que sobra se reparte entre encima de la foto y aquí
      el('div', { height: 250, flexShrink: 0 }), // zona que tapa Instagram abajo
    ].filter(Boolean),
  );

  const svg = await satori(arbol as Parameters<typeof satori>[0], { width: ANCHO, height: ALTO, fonts });
  return sharp(Buffer.from(svg)).flatten({ background: FONDO }).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
}
