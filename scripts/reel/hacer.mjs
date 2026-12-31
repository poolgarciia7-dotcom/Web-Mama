// Hace el Reel de un mueble:  node scripts/reel/hacer.mjs <reels.json> <mueble> <salida.mp4> [turno] [t1,t2,…]
// Deja también la portada al lado, con el mismo nombre y .jpg.
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { guion } from './guion.mjs';
import { dibujarTextos } from './textos.mjs';

export async function hacerReel(mueble, salida, turno = 0, tiempos) {
  const g = guion(mueble, turno);
  const tmp = await mkdtemp(join(tmpdir(), 'reel-'));
  const cajas = await dibujarTextos(g, tmp);
  g.escenas.forEach((e, k) => { if (e.tipo === 'oferta') e.cajaAntes = cajas[`${k}-antes`]; });
  g.fotos = g.fotos.map((f) => resolve(f));
  await writeFile(join(tmp, 'guion.json'), JSON.stringify(g));
  execFileSync(process.env.PYTHON || 'python3', [join(import.meta.dirname, 'reel.py'), join(tmp, 'guion.json'), tmp, resolve(salida), ...(tiempos ? [tiempos] : [])], { stdio: 'inherit' });
  return g;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , lista, slug, salida, turno, tiempos] = process.argv;
  const mueble = JSON.parse(await readFile(lista, 'utf8')).find((m) => m.slug === slug);
  if (!mueble) throw new Error(`No está «${slug}» en ${lista}`);
  await hacerReel(mueble, salida, Number(turno) || 0, tiempos);
}
