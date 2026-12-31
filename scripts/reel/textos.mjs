// Dibuja los rótulos del Reel como PNG transparentes de 1080 × 1920 (satori + sharp, como la historia).
// Si un texto no cabe en la zona segura, se reduce la letra hasta que quepa.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';

const W = 1080, H = 1920, SEGURO = 830; // ancho útil: a la derecha van los botones de Instagram
const fuente = (p, f) => readFile(join('node_modules/@fontsource', p, 'files', f));
let fuentes;
const cargar = () => (fuentes ??= Promise.all(
  ['latin', 'latin-ext'].flatMap((x) => [
    ['Serif', 'fraunces', `fraunces-${x}-500-italic.woff`, 500, 'italic'],
    ['Sans', 'inter', `inter-${x}-500-normal.woff`, 500, 'normal'],
    ['Sans', 'inter', `inter-${x}-600-normal.woff`, 600, 'normal'],
    ['Sans', 'inter', `inter-${x}-700-normal.woff`, 700, 'normal'],
  ]).map(async ([name, p, f, weight, style]) => ({ name, data: await fuente(p, f), weight, style })),
));

async function rotulo({ t, f = 'sans', y, c, x = W / 2, ancho = SEGURO, peso = 600, alinear = 'center' }) {
  const fonts = await cargar();
  for (let cuerpo = c; ; ) {
    const estilo = f === 'serif'
      ? { fontFamily: 'Serif', fontStyle: 'italic', fontWeight: 500, letterSpacing: '-0.02em' }
      : { fontFamily: 'Sans', fontWeight: peso, letterSpacing: cuerpo > 60 ? '-0.035em' : '-0.012em' };
    const lado = 1400; // se dibuja centrado en x aunque sobresalga, para poder medirlo
    const arbol = { type: 'div', props: { style: { display: 'flex', width: W, height: H }, children: [{ type: 'div', props: {
      style: { display: 'flex', position: 'absolute', top: y, left: alinear === 'center' ? x - lado / 2 : x, width: lado, justifyContent: alinear === 'center' ? 'center' : 'flex-start',
        fontSize: cuerpo, lineHeight: 1.1, whiteSpace: 'nowrap', color: '#fff', textShadow: '0 2px 22px rgba(30,18,8,0.38)', ...estilo }, children: t } }] } };
    const svg = await satori(arbol, { width: W, height: H, fonts });
    const png = await sharp(Buffer.from(svg)).ensureAlpha().png().toBuffer();
    // Ancho real de las letras (sin la sombra)
    const { data, info } = await sharp(png).extractChannel(3).threshold(150).raw().toBuffer({ resolveWithObject: true });
    let a = W, b = 0;
    for (let k = 0; k < data.length; k += info.channels) if (data[k]) { const px = (k / info.channels) % W; if (px < a) a = px; if (px > b) b = px; }
    if (b - a <= ancho || cuerpo < 26) return { png, caja: [a, b] };
    cuerpo = Math.floor(cuerpo * Math.min(0.96, ancho / (b - a)));
  }
}

export async function dibujarTextos(g, carpeta) {
  await mkdir(carpeta, { recursive: true });
  const capas = {};
  const poner = async (n, r) => { if (!r.t) return; const { png, caja } = await rotulo(r); await writeFile(join(carpeta, `${n}.png`), png); capas[n] = caja; };
  const tareas = [];
  g.escenas.forEach((e, k) => {
    (e.textos ?? []).forEach((t, j) => tareas.push([`${k}-t${j}`, t]));
    if (e.cotas) {
      const L = e.forma === 'L';
      tareas.push([`${k}-ancho`, { t: e.cotas.ancho, y: L ? 612 : 1010, c: 46, x: L ? 510 : 440 }]);
      tareas.push([`${k}-fondo`, { t: e.cotas.fondo, y: L ? 842 : 950, c: 46, x: L ? 815 : 760, ancho: 180, alinear: 'left' }]);
      tareas.push([`${k}-alto`, { t: e.cotas.alto, y: L ? 1110 : 0, c: 46, x: L ? 290 : 0, alinear: 'left', ancho: 400 }]);
    }
    if (e.colores) {
      const n = e.colores.length, paso = n === 2 ? 420 : n === 3 ? 285 : 215;
      e.colores.forEach((c, j) => tareas.push([`${k}-c${j}`, { t: c.nombre, y: n === 2 ? 962 : 930, c: n === 2 ? 50 : 40, x: 540 + (j - (n - 1) / 2) * paso, ancho: paso - 24 }]));
    }
    if (e.pasos) {
      e.pasos.forEach((t, j) => tareas.push([`${k}-v${j}`, { t, y: 430, c: 224, peso: 700 }]));
      tareas.push([`${k}-antes`, { t: e.antes, y: 330, c: 72, peso: 500 }], [`${k}-ahorro`, { t: e.ahorro, f: 'serif', y: 700, c: 118 }]);
    }
    if (e.precio) tareas.push([`${k}-precio`, { t: e.precio, y: 470, c: 232, peso: 700 }]);
    if (e.nota) tareas.push([`${k}-nota`, { t: e.nota, y: e.pasos ? 862 : 752, c: 48 }]);
    if (e.cta) tareas.push([`${k}-cta`, { t: e.cta, f: 'serif', y: 800, c: 128 }], [`${k}-sitio`, { t: e.sitio, y: 978, c: 50 }], [`${k}-sitio2`, { t: e.detalleSitio, y: 1048, c: 46, peso: 500 }]);
  });
  // El alto de la caja necesita saber dónde va el dibujo (lo calcula cajaMedidas)
  for (const [n, r] of tareas) {
    const e = g.escenas[Number(n.split('-')[0])];
    if (e.forma === 'caja') {
      const d = (e.dibujo ??= cajaMedidas(e.dimensiones));
      if (n.endsWith('-ancho')) Object.assign(r, { x: d.rotulos.ancho[0], y: d.rotulos.ancho[1] });
      if (n.endsWith('-fondo')) Object.assign(r, { x: d.rotulos.fondo[0], y: d.rotulos.fondo[1] });
      if (n.endsWith('-alto')) Object.assign(r, { x: d.rotulos.alto[0], y: d.rotulos.alto[1], ancho: 160 });
    }
    await poner(n, r);
  }
  return capas;
}

/** Caja en perspectiva sencilla con las proporciones del mueble, dentro de la zona segura. */
export function cajaMedidas({ ancho, fondo, alto }) {
  const dx = 0.5, dy = 0.34; // hacia dónde se va el fondo
  // Los muebles muy finos (un espejo, un cuadro) necesitan un grosor mínimo para que se entienda el dibujo
  const f = Math.max(fondo, 0.12 * Math.max(ancho, alto)), a = Math.max(ancho, 0.12 * alto), h = Math.max(alto, 0.1 * ancho);
  const e = Math.min(520 / (a + f * dx), 400 / (h + f * dy));
  const A = a * e, F = f * e, L = h * e;
  const total = A + F * dx, x0 = Math.round(560 - total / 2), y1 = 1050, X = x0 + A, y0 = y1 - L;
  const p = (x, y) => [Math.round(x), Math.round(y)];
  const V = (x, y) => p(x + F * dx, y - F * dy);
  return {
    trazos: [
      [p(x0, y1), p(x0, y0), p(X, y0), p(X, y1), p(x0, y1)],
      [p(x0, y0), V(x0, y0), V(X, y0), p(X, y0)],
      [V(X, y0), V(X, y1), p(X, y1)],
    ],
    rotulos: {
      ancho: [Math.round((x0 + X) / 2), y1 + 28],
      fondo: [Math.round(X + (F * dx) / 2 + 26), Math.round(y1 - (F * dy) / 2 + 12)],
      alto: [x0 - 176, Math.round((y0 + y1) / 2 - 26)],
    },
  };
}
