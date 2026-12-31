// Vídeos de muestra para el panel: hace el de cada Reel pendiente (los primeros) y los deja en una carpeta
// que .github/workflows/reels-previa.yml sube a Cloudflare (rama «previa»). El panel los enseña en la
// vista previa (public/admin/vista-previa.js). Si el mueble no ha cambiado, se aprovecha el ya subido.
//   node scripts/reel/previas.mjs <reels.json> <carpeta> <dirección de lo ya subido>
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { guion } from './guion.mjs';
import { hacerReel } from './hacer.mjs';

const MAX = 6;
const [, , lista, carpeta, direccion] = process.argv;
const cola = JSON.parse(await readFile(lista, 'utf8')).filter((m) => m.fotos.length).slice(0, MAX);
const publicados = Object.keys(JSON.parse(await readFile('src/data/instagram-reels.json', 'utf8'))).length;
await mkdir(carpeta, { recursive: true });

const bajar = async (nombre) => {
  const r = await fetch(`${direccion}/${nombre}`, { cache: 'no-store' });
  if (!r.ok) throw new Error(`${nombre}: ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
};
const anteriores = await bajar('previas.json').then((b) => JSON.parse(b)).catch(() => ({}));

// Si cambia el programa que hace los vídeos, se rehacen todos
const programa = createHash('sha1');
for (const f of (await readdir(import.meta.dirname)).filter((f) => /\.(mjs|py)$/.test(f) && f !== 'previas.mjs').sort()) programa.update(await readFile(join(import.meta.dirname, f)));
const base = programa.digest('hex');

const previas = {};
let fallos = 0;
for (const [i, m] of cola.entries()) {
  // El mismo turno de canción que tendrá al publicarse (scripts/publicar-reel.mjs)
  const turno = publicados + i;
  const huella = createHash('sha1').update(base).update(JSON.stringify(guion(m, turno)));
  for (const f of m.fotos) huella.update(await readFile(f));
  const v = huella.digest('hex').slice(0, 12);
  try {
    if (anteriores[m.slug]?.v === v) {
      for (const ext of ['mp4', 'jpg']) await writeFile(join(carpeta, `${m.slug}.${ext}`), await bajar(`${m.slug}.${ext}`));
      console.log(`${m.nombre}: sin cambios.`);
      previas[m.slug] = { v };
      continue;
    }
  } catch (e) {
    console.log(`${m.nombre}: se rehace (${e.message}).`);
  }
  try {
    await hacerReel(m, join(carpeta, `${m.slug}.mp4`), turno);
    previas[m.slug] = { v };
    console.log(`${m.nombre}: vídeo hecho.`);
  } catch (e) {
    fallos++;
    console.log(`::error::No se ha podido hacer el vídeo de «${m.nombre}»: ${e.message}`);
  }
}
await writeFile(join(carpeta, 'previas.json'), JSON.stringify(previas));
await writeFile(join(carpeta, '_headers'), '/*\n  X-Robots-Tag: noindex\n/previas.json\n  Access-Control-Allow-Origin: *\n  Cache-Control: no-store\n');
if (cola.length && fallos === cola.length) process.exitCode = 1;
