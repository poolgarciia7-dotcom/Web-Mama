// Hace y publica el siguiente Reel (lo llama .github/workflows/reels.yml). En dos pasos, porque
// Instagram descarga el vídeo de una dirección pública y hay que subirlo entre medias:
//   node scripts/publicar-reel.mjs hacer <reels.json> <carpeta>      → elige el mueble y deja reel.mp4, reel.jpg y mueble.json
//   node scripts/publicar-reel.mjs publicar <carpeta> <dirección>    → lo publica, comenta y lo apunta en instagram-reels.json
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { abrirCuenta, aviso, buscarUbicacion, comentar, crearConUbicacion, CUENTA_PRUEBA, esperarArchivo, esperarListo, guardar, hoy, ig, leer, token } from './instagram-api.mjs';

const REGISTRO = 'src/data/instagram-reels.json';
const [, , paso, a, b] = process.argv;

async function hacer(lista, carpeta) {
  const registro = await leer(REGISTRO);
  let cola = JSON.parse(await readFile(lista, 'utf8')).filter((m) => !registro[m.slug] && m.fotos.length);
  if (!cola.length) return console.log('No hay ningún Reel pendiente.');
  if (!token) return aviso('warning', 'Hay un Reel pendiente, pero falta el secreto INSTAGRAM_TOKEN (ver GUIA-EDITAR.md). No se publica nada.');
  const cuenta = await abrirCuenta();
  if (!cuenta) return;
  if (!cuenta.esPrueba) cola = cola.filter((m) => !m.slug.startsWith('ejemplo-'));
  if (!cola.length) return aviso('notice', `Los muebles inventados no se publican: solo salen en @${CUENTA_PRUEBA}.`);
  const mueble = cola[0];
  await mkdir(carpeta, { recursive: true });
  console.log(`Haciendo el Reel de «${mueble.nombre}»…`);
  const { hacerReel } = await import('./reel/hacer.mjs');
  // Las canciones se van turnando
  await hacerReel(mueble, join(carpeta, 'reel.mp4'), Object.keys(registro).length);
  await guardar(join(carpeta, 'mueble.json'), mueble);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'hecho=si\n');
}

async function publicar(carpeta, direccion) {
  const mueble = await leer(join(carpeta, 'mueble.json'));
  const registro = await leer(REGISTRO);
  if (registro[mueble.slug]) return console.log('Ese Reel ya estaba publicado.');
  const cuenta = await abrirCuenta();
  if (!cuenta) return;
  if (!cuenta.esPrueba && mueble.slug.startsWith('ejemplo-')) return aviso('notice', 'Mueble inventado: no se publica.');
  const base = direccion.replace(/\/$/, '');
  await esperarArchivo(`${base}/reel.mp4`, 'video');
  await esperarArchivo(`${base}/reel.jpg`, 'jpeg');
  const contenedor = await crearConUbicacion(cuenta.cuenta, { media_type: 'REELS', video_url: `${base}/reel.mp4`, cover_url: `${base}/reel.jpg`, caption: mueble.texto, share_to_feed: 'true' }, await buscarUbicacion());
  await esperarListo(contenedor, 120);
  const { id } = await ig('POST', `/${cuenta.cuenta}/media_publish`, { creation_id: contenedor });
  // Se apunta nada más publicarlo, para no repetirlo aunque falle lo siguiente
  registro[mueble.slug] = { fecha: hoy(), id };
  await guardar(REGISTRO, registro);
  const { permalink } = await ig('GET', `/${id}`, { fields: 'permalink' }).catch(() => ({}));
  if (permalink) {
    registro[mueble.slug].enlace = permalink;
    await guardar(REGISTRO, registro);
  }
  await comentar(id, mueble.comentario);
  aviso('notice', `Reel publicado: ${mueble.nombre}${permalink ? ` → ${permalink}` : ''}`);
}

try {
  if (paso === 'hacer') await hacer(a, b);
  else if (paso === 'publicar') await publicar(a, b);
  else throw new Error('Uso: publicar-reel.mjs hacer|publicar …');
} catch (e) {
  aviso('error', e.message);
  process.exitCode = 1;
}
