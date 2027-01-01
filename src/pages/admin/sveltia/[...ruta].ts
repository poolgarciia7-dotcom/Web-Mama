// Sirve Sveltia CMS y sus piezas desde la propia web (/admin/sveltia/…) en vez de unpkg.com.
// Si unpkg no contestaba, el móvil se quedaba sin react-dom y la vista previa salía en blanco.
// Las versiones son las de package.json y van en la dirección: al subir una, hay que cambiarla
// también en public/admin/index.html (si no coinciden, esta página para la construcción).
import type { APIRoute, GetStaticPaths } from 'astro';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PAQUETES = [
  { nombre: 'cms', paquete: '@sveltia/cms', carpeta: 'dist' },
  { nombre: 'immutable', paquete: 'immutable', carpeta: 'dist', solo: ['immutable.es.js'] },
  { nombre: 'transliterate', paquete: '@sindresorhus/transliterate', carpeta: '.', solo: ['index.js', 'replacements.js', 'locale-replacements.js'] },
];

export const getStaticPaths: GetStaticPaths = () => {
  const indice = readFileSync('public/admin/index.html', 'utf8');
  return PAQUETES.flatMap(({ nombre, paquete, carpeta, solo }) => {
    const raiz = join('node_modules', paquete);
    const { version } = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8'));
    const base = `${nombre}-${version}`;
    if (!indice.includes(`sveltia/${base}/`)) throw new Error(`public/admin/index.html no carga sveltia/${base}/: pon ahí la versión de package.json.`);
    const archivos = solo ?? (readdirSync(join(raiz, carpeta), { recursive: true }) as string[]).filter((f) => /\.(js|png|css|wasm)$/.test(f));
    return archivos.map((f) => ({ params: { ruta: `${base}/${f.replaceAll('\\', '/')}` }, props: { archivo: join(raiz, carpeta, f) } }));
  });
};

const TIPOS: Record<string, string> = { js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', png: 'image/png', wasm: 'application/wasm' };

export const GET: APIRoute = ({ props }) =>
  new Response(new Uint8Array(readFileSync(props.archivo)), { headers: { 'Content-Type': TIPOS[props.archivo.split('.').pop()!] } });
