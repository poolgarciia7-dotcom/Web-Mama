// ¿Toca publicar un Reel ahora? Sí si son entre las 19:30 y las 22:00 en España, mañana abre la tienda
// (horario y festivos de src/data/horario.json) y hoy aún no ha salido ninguno.
//   node scripts/reel/turno.mjs        → escribe «toca=si» o «toca=no» para el flujo de GitHub
// GitHub lo llama varias veces cada tarde porque a veces retrasa los avisos programados.
import { appendFile, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const DIAS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/** ¿Abre la tienda ese día (AAAA-MM-DD)? Los festivos mandan sobre el horario normal, como en la web. */
export function abre(dia, { horario = [], horarioEspecial = [] }) {
  const f = (v) => String(v ?? '').slice(0, 10);
  const especial = (horarioEspecial ?? []).find((h) => f(h.desde) && f(h.desde) <= dia && dia <= (f(h.hasta) || f(h.desde)));
  if (especial) return !especial.cerrado && (especial.franjas ?? []).length > 0;
  const d = DIAS[new Date(`${dia}T12:00:00Z`).getUTCDay()];
  return horario.some((h) => h.dias.includes(d) && h.franjas.length > 0);
}

export function toca(ahora, horario, reels) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ahora).map((x) => [x.type, x.value]));
  const hoy = `${p.year}-${p.month}-${p.day}`;
  const manana = new Date(Date.parse(`${hoy}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
  const minutos = Number(p.hour) * 60 + Number(p.minute);
  if (minutos < 19 * 60 + 30 || minutos >= 22 * 60) return [false, `son las ${p.hour}:${p.minute} en España (salen entre las 19:30 y las 22:00)`];
  if (!abre(manana, horario)) return [false, `mañana (${manana}) la tienda no abre`];
  if (Object.values(reels).some((r) => r.fecha === hoy)) return [false, 'hoy ya ha salido un Reel'];
  return [true, `mañana (${manana}) abre la tienda`];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const json = async (a) => JSON.parse(await readFile(a, 'utf8'));
  const [si, motivo] = process.env.FORZAR === 'true' ? [true, 'pedido a mano'] : toca(new Date(), await json('src/data/horario.json'), await json('src/data/instagram-reels.json'));
  console.log(`${si ? 'Toca' : 'No toca'} publicar un Reel: ${motivo}.`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `toca=${si ? 'si' : 'no'}\n`);
}
