// Decide qué escenas y qué textos lleva el Reel de un mueble (formato elegido por Pol, dic 2026).
// Entrada: un mueble de /instagram/reels.json (src/pages/instagram/reels.json.ts). Salida: guion para textos.mjs y reel.py.
// Los tiempos van en golpes de la canción (3 golpes ≈ 2,2 s). Máximo 5-7 palabras por pantalla.

// Se turnan en este orden, cada una distinta de las de al lado. Entre 79 y 88 golpes por minuto, para que el Reel dure 13-14,5 s.
// Inicio del fragmento = golpe 0; con 3 golpes de gancho, el primer corte cae en el golpe fuerte
export const CANCIONES = [
  { archivo: 'puppy-love.opus', golpe: 0.75 },
  { archivo: 'fresh-fit.opus', golpe: 60 / 80 },
  { archivo: 'space.opus', golpe: 60 / 82.45 },
  { archivo: 'ode-to-forgetting.opus', golpe: 60 / 87 },
  { archivo: 'sky-scrapers.opus', golpe: 60 / 85 },
  { archivo: 'august-never-lasts.opus', golpe: 60 / 85 },
  { archivo: 'currents-we-used-to-know.opus', golpe: 60 / 83 },
  { archivo: 'new-shoes.opus', golpe: 0.75 },
  { archivo: 'hooptie-with-the-windows-down.opus', golpe: 60 / 80 },
  { archivo: 'doodles.opus', golpe: 60 / 85 },
  { archivo: 'toy-box.opus', golpe: 60 / 80 },
  { archivo: 'strange-enough.opus', golpe: 60 / 80 },
  { archivo: 'cellar-door.opus', golpe: 60 / 87 },
  { archivo: 'the-best-of-times.opus', golpe: 60 / 80 },
  { archivo: 'blue-skies.opus', golpe: 60 / 82 },
  { archivo: 'hope-on-repeat.opus', golpe: 60 / 85 },
  { archivo: 'summer-felt-longer-then.opus', golpe: 60 / 80.05 },
  { archivo: 'bus-stop.opus', golpe: 60 / 88 },
  { archivo: 'ocean-breeze.opus', golpe: 60 / 85 },
  { archivo: 'feeling-human-again.opus', golpe: 60 / 79 },
];

const GANCHOS = {
  sofas: ['Tu salón cambia', 'por completo'],
  mesas: ['El sitio donde', 'pasa todo'],
  sillas: ['Siéntate como', 'te mereces'],
  dormitorio: ['Descansa como', 'te mereces'],
  'salon-almacenaje': ['Todo en orden,', 'todo bonito'],
  'iluminacion-decoracion': ['El detalle que', 'faltaba en casa'],
};
// Material → beneficio. El primero que aparezca en el texto del material.
const MATERIALES = [
  [/terciopelo/i, 'Terciopelo suave', 'que invita a quedarse'],
  [/m[áa]rmol/i, 'Mármol', 'que luce solo'],
  [/\bpiel\b|cuero/i, 'Piel', 'que gana con los años'],
  [/lino/i, 'Lino natural', 'fresco y ligero'],
  [/roble/i, 'Madera de roble', 'con carácter'],
  [/nogal/i, 'Madera de nogal', 'cálida y elegante'],
  [/haya/i, 'Madera de haya', 'de líneas suaves'],
  [/cerezo/i, 'Madera de cerezo', 'cálida y elegante'],
  [/pino/i, 'Madera de pino', 'cálida y natural'],
  [/madera maciza/i, 'Madera maciza', 'que se nota'],
  [/^madera/i, 'Madera', 'que da calidez'],
  [/crist?al|vidrio/i, 'Cristal', 'que da luz'],
  [/^tela|tejido/i, 'Tela agradable', 'al tacto'],
  [/^metal|acero|hierro/i, 'Líneas de metal', 'limpias y modernas'],
];

const euros = (n) => `${new Intl.NumberFormat('es-ES', { useGrouping: 'always', maximumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n)} €`;
const dia = (f) => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${f}T12:00:00Z`));
const corta = (t, n) => (t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);

/** «Carrer X, 158 (Paradas B776-B779) - Mercat dels Encants» → ['Mercat dels Encants, Barcelona', 'Paradas B776–B779'] */
export function lugar({ calle = '', ciudad = '' }) {
  const paradas = calle.match(/\(([^)]*)\)/)?.[1]?.replace(/(\w)-(\w)/g, '$1–$2') ?? '';
  const mercado = calle.split(/\s+-\s+/)[1]?.trim();
  if (mercado) return [[mercado, ciudad].filter(Boolean).join(', '), paradas];
  return [calle.replace(/\s*\([^)]*\)/, ''), [paradas, ciudad].filter(Boolean).join(', ')];
}

export function guion(m, turno = 0) {
  const i = 'sans', s = 'serif';
  const escenas = [];
  const enL = /chaise|rinconer|esquiner/i.test(m.nombre);
  const nFotos = m.fotos.length;
  const oferta = m.precio && m.precioAnterior > m.precio;

  const [g1, g2] = GANCHOS[m.categoria] ?? ['Dale a tu casa', 'un aire nuevo'];
  escenas.push({ tipo: 'gancho', golpes: 3, foto: 0, textos: [{ t: g1, f: i, y: 400, c: 106 }, { t: g2, f: s, y: 514, c: 128 }] });

  const mat = MATERIALES.find(([re]) => re.test(m.material ?? ''));
  const detalle = mat ? [mat[1], mat[2]] : m.material ? [corta(m.material, 28), 'cuidado al detalle'] : ['Míralo de cerca,', 'cuidado al detalle'];
  escenas.push({ tipo: 'detalle', golpes: 3, foto: 1 % nFotos, textos: [{ t: detalle[0], f: i, y: 400, c: 92 }, { t: detalle[1], f: s, y: 502, c: 100 }] });

  if (m.dimensiones) {
    const { ancho, fondo, alto } = m.dimensiones;
    const grande = m.categoria === 'sofas' && ancho >= 220;
    escenas.push({
      tipo: 'medidas', golpes: 3, foto: nFotos > 2 ? 2 : 0, forma: enL ? 'L' : 'caja', dimensiones: m.dimensiones,
      textos: grande ? [{ t: 'Sitio para', f: i, y: 330, c: 84 }, { t: 'toda la familia', f: s, y: 418, c: 116 }] : [{ t: 'Toma nota', f: i, y: 330, c: 84 }, { t: 'de sus medidas', f: s, y: 418, c: 116 }],
      cotas: { ancho: `${ancho} cm`, fondo: `${fondo} cm`, alto: enL ? `${alto} cm de alto` : `${alto} cm` },
    });
  }
  const colores = (m.colores ?? []).filter((c) => c.color).slice(0, 4);
  if (colores.length > 1) {
    escenas.push({ tipo: 'colores', golpes: 3, foto: nFotos > 3 ? 3 : 1 % nFotos, textos: [{ t: 'Elige', f: i, y: 340, c: 88 }, { t: 'tu color', f: s, y: 432, c: 116 }], colores });
  }
  // Con pocos datos, una escena más con el nombre, para no bajar de unos 12 segundos
  if (escenas.length < 4) {
    const [a, b] = partir(m.nombre);
    escenas.splice(2, 0, { tipo: 'detalle', golpes: 3, foto: 0, alReves: true, textos: [{ t: a, f: i, y: 400, c: 92 }, ...(b ? [{ t: b, f: s, y: 502, c: 104 }] : [])] });
  }

  const hasta = oferta && m.ofertaHasta ? `Hasta el ${dia(m.ofertaHasta)}` : '';
  const nota = hasta || (m.expuesto ? 'En exposición en la tienda' : '');
  if (oferta) {
    escenas.push({
      tipo: 'oferta', golpes: 4, foto: 0, antes: euros(m.precioAnterior),
      // La cuenta atrás del precio, en 11 pasos
      pasos: Array.from({ length: 11 }, (_, k) => euros(k === 10 ? m.precio : Math.round(m.precioAnterior - ((m.precioAnterior - m.precio) * k) / 10))),
      ahorro: `Ahorras ${euros(Math.round((m.precioAnterior - m.precio) * 100) / 100)}`, nota,
    });
  } else if (m.precio) escenas.push({ tipo: 'precio', golpes: 4, foto: 0, precio: euros(m.precio), nota });
  else escenas.push({ tipo: 'precio', golpes: 4, foto: 0, textos: [{ t: 'Pregúntanos', f: i, y: 440, c: 106 }, { t: 'el precio', f: s, y: 552, c: 128 }], nota });

  const [sitio, detalleSitio] = lugar(m.lugar);
  const cta = m.expuesto ? (['sofas', 'sillas', 'dormitorio'].includes(m.categoria) ? 'Ven a probarlo' : 'Ven a verlo') : 'Te esperamos';
  escenas.push({ tipo: 'cierre', golpes: 3, foto: 0, cta, sitio, detalleSitio });

  return { slug: m.slug, fotos: m.fotos, cancion: CANCIONES[turno % CANCIONES.length], escenas };
}

/** «Mesa de comedor Montseny» → ['Mesa de comedor', 'Montseny'] */
function partir(nombre) {
  const p = nombre.trim().split(/\s+/);
  if (p.length < 2) return [nombre, ''];
  return [corta(p.slice(0, -1).join(' '), 30), p.at(-1)];
}
