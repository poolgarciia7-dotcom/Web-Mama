// ─────────────────────────────────────────────────────────────
// Texto automático de la publicación de Instagram de un mueble.
// Lo usan dos sitios, así que no depende de Astro ni del navegador:
//  · la web al generarse (src/lib/instagram.ts), que es el texto que se publica;
//  · la vista previa del panel (/admin/texto-instagram.js, servido desde
//    src/pages/admin/texto-instagram.js.ts), para ver cómo quedará antes de guardar.
// ─────────────────────────────────────────────────────────────

export const ESTADOS_INSTAGRAM = {
  disponible: 'Disponible',
  'bajo-pedido': 'Bajo pedido',
  reservado: 'Reservado',
  vendido: 'Vendido',
};

// Instagram admite como máximo 2.200 caracteres y 30 hashtags.
export const MAX_CARACTERES = 2200;
export const MAX_HASHTAGS = 30;

const precioTexto = (n) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);

const fechaTexto = (dia) => {
  const f = new Date(`${String(dia).slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(f.getTime()) ? '' : new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(f);
};

/**
 * Instagram no admite negrita, así que se usan las letras «negritas» de Unicode
 * (𝗔𝗕𝗖…). Las tildes y la ñ se añaden encima como acento combinado.
 */
export function negrita(texto = '') {
  return [...String(texto).normalize('NFD')]
    .map((c) => {
      const n = c.codePointAt(0);
      if (n >= 65 && n <= 90) return String.fromCodePoint(0x1d5d4 + n - 65); // A-Z
      if (n >= 97 && n <= 122) return String.fromCodePoint(0x1d5ee + n - 97); // a-z
      if (n >= 48 && n <= 57) return String.fromCodePoint(0x1d7ec + n - 48); // 0-9
      return c;
    })
    .join('');
}

/** Pasa la descripción (Markdown) a texto normal: Instagram no entiende negritas ni enlaces. */
export function textoPlano(md = '') {
  return String(md)
    .replace(/\r/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // imágenes
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // enlaces → solo el texto
    .replace(/(\*\*|__)(.+?)\1/g, '$2') // negrita
    .replace(/(\*|_)(.+?)\1/g, '$2') // cursiva
    .replace(/^#+\s*/gm, '') // títulos
    .replace(/^\s*[-*+]\s+/gm, '• ') // listas
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Hashtags limpios: con #, sin repetir y como mucho 30. */
export function limpiarHashtags(texto = '') {
  const vistos = new Set();
  return String(texto)
    .split(/[\s,]+/)
    .map((h) => h.replace(/^#+/, '').replace(/[^\p{L}\p{N}_]/gu, ''))
    .filter((h) => h && !vistos.has(h.toLowerCase()) && vistos.add(h.toLowerCase()))
    .slice(0, MAX_HASHTAGS)
    .map((h) => `#${h}`)
    .join(' ');
}

/**
 * @param {object} p  Datos del mueble (los del panel, ya en castellano):
 *   nombre, descripcion (Markdown), precio, precioAnterior, ofertaHasta, disponibilidad,
 *   plazoEntrega, colores (nombres), material, medidas, expuesto, configurable,
 *   configuracion, enlace (dirección completa de la ficha)
 * @param {object} t  Datos de la tienda: direccion (texto), telefono, hashtags
 */
export function textoInstagram(p, t = {}) {
  const lineas = [];
  const enOferta = p.precio != null && p.precioAnterior != null && p.precioAnterior > p.precio;
  const vendido = p.disponibilidad === 'vendido';

  // Cabecera
  const marcas = [];
  if (vendido) marcas.push('VENDIDO');
  else if (enOferta) marcas.push('🔥 OFERTA');
  lineas.push(`✨ ${negrita((p.nombre || 'Nuevo mueble').toLocaleUpperCase('es'))}${marcas.length ? ` · ${marcas.join(' · ')}` : ''}`);

  const DESCRIPCION = '\u0000'; // hueco que se rellena al final (y se acorta si no cabe)
  const descripcion = textoPlano(p.descripcion);
  if (descripcion) lineas.push('', DESCRIPCION);

  // Ficha técnica
  const ficha = [];
  const rotulo = (r) => negrita(`${r}:`);
  if (p.precio == null) ficha.push(`💶 ${rotulo('Precio')} consúltanos`);
  else if (enOferta) {
    const hasta = p.ofertaHasta ? fechaTexto(p.ofertaHasta) : '';
    ficha.push(`💶 ${rotulo('Precio')} ${precioTexto(p.precio)} (antes ${precioTexto(p.precioAnterior)})${hasta ? ` · oferta hasta el ${hasta}` : ''}`);
  } else ficha.push(`💶 ${rotulo('Precio')} ${precioTexto(p.precio)}`);
  const colores = (p.colores || []).filter(Boolean);
  if (colores.length) ficha.push(`🎨 ${rotulo(colores.length > 1 ? 'Colores y acabados' : 'Color')} ${colores.join(', ')}`);
  if (p.material) ficha.push(`🪵 ${rotulo('Material')} ${p.material}`);
  if (p.medidas) ficha.push(`📐 ${rotulo('Medidas')} ${p.medidas}${/×|x|\*/i.test(p.medidas) ? ' (ancho × fondo × alto)' : ''}`);
  const estado = ESTADOS_INSTAGRAM[p.disponibilidad] || ESTADOS_INSTAGRAM.disponible;
  ficha.push(`📦 ${rotulo('Estado')} ${estado}${p.plazoEntrega && p.disponibilidad === 'bajo-pedido' ? ` · ${rotulo('Entrega')} ${p.plazoEntrega}` : ''}`);
  if (p.expuesto && !vendido) ficha.push(`👀 ${rotulo('En exposición')} ven a verlo y probarlo en la tienda`);
  if (p.configurable) ficha.push(`🛠️ ${rotulo('A tu gusto')} ${p.configuracion || 'se puede pedir en otras medidas, telas o acabados'}`);
  lineas.push('', ...ficha);

  // Cómo llegar y contactar
  const contacto = [];
  if (t.direccion) contacto.push(`📍 ${rotulo('Dirección')} ${t.direccion}`);
  if (t.telefono) contacto.push(`💬 ${rotulo('WhatsApp o llamada')} ${t.telefono}`);
  // Los enlaces del texto no se pueden pulsar en Instagram: se remite a la bio.
  contacto.push('🔗 Todas las fotos y detalles en la web (enlace en la bio)');
  if (contacto.length) lineas.push('', ...contacto);

  const hashtags = limpiarHashtags(t.hashtags);
  if (hashtags) lineas.push('', hashtags);

  // Si no cabe en 2.200 caracteres, se acorta la descripción (la ficha y el enlace siempre salen).
  const plantilla = lineas.join('\n');
  const sitio = MAX_CARACTERES - (plantilla.length - 1);
  const desc = descripcion.length <= sitio ? descripcion : `${descripcion.slice(0, Math.max(0, sitio - 1)).trimEnd()}…`;
  const texto = plantilla.replace(DESCRIPCION, desc);
  return texto.length <= MAX_CARACTERES ? texto : `${texto.slice(0, MAX_CARACTERES - 1)}…`;
}

// Desde diciembre de 2025 Instagram solo admite 5 hashtags por publicación: 3 locales y 2 del mueble.
const HASHTAGS_REEL = {
  sofas: ['sofasbarcelona', 'mueblesbarcelona', 'encantsbarcelona', 'sofas', 'decoracionsalon'],
  mesas: ['mesasbarcelona', 'mueblesbarcelona', 'encantsbarcelona', 'mesas', 'decoracioncomedor'],
  sillas: ['sillasbarcelona', 'mueblesbarcelona', 'encantsbarcelona', 'sillas', 'decoracioncomedor'],
  dormitorio: ['dormitoriosbarcelona', 'mueblesbarcelona', 'encantsbarcelona', 'dormitorio', 'decoraciondormitorio'],
  'salon-almacenaje': ['mueblesbarcelona', 'encantsbarcelona', 'decoracionbarcelona', 'mueblessalon', 'decoracionsalon'],
  'iluminacion-decoracion': ['decoracionbarcelona', 'mueblesbarcelona', 'encantsbarcelona', 'iluminacion', 'decoracionhogar'],
};
export function hashtagsReel(categoria, nombre = '') {
  const lista = [...(HASHTAGS_REEL[categoria] || ['mueblesbarcelona', 'encantsbarcelona', 'decoracionbarcelona', 'muebles', 'decoracionhogar'])];
  if (/chaise/i.test(nombre)) lista[3] = 'chaiselongue';
  return lista.map((h) => `#${h}`).join(' ');
}

/**
 * Descripción corta de los Reels: Instagram solo enseña el principio, y las medidas y el material ya
 * salen en el vídeo. Mismo `p` que textoInstagram(); `t`: calle, ciudad, dias (texto), hashtags.
 */
export function textoReel(p, t = {}) {
  // Primera frase de la descripción (sin listas), que es lo que se lee sin pulsar «más»
  const parrafo = textoPlano(p.descripcion).split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('•')) || '';
  let gancho = (parrafo.match(/^.+?[.!?…](?=\s|$)/) || [parrafo])[0];
  if (gancho.length > 125) gancho = `${gancho.slice(0, 124).replace(/\s+\S*$/, '').replace(/[,;:]$/, '')}…`;

  const lineas = gancho ? [`${gancho} ✨`, ''] : [];
  lineas.push(negrita(p.nombre || 'Nuevo mueble'));
  const enOferta = p.precio != null && p.precioAnterior != null && p.precioAnterior > p.precio;
  const hasta = enOferta && p.ofertaHasta ? fechaTexto(p.ofertaHasta) : '';
  if (p.precio == null) lineas.push('💶 Pregúntanos el precio');
  else lineas.push(`💶 ${precioTexto(p.precio)}${enOferta ? ` (antes ${precioTexto(p.precioAnterior)})` : ''}${hasta ? `, hasta el ${hasta}` : ''}`);
  const colores = (p.colores || []).filter(Boolean);
  if (colores.length > 4) lineas.push(`🎨 En ${colores.length} colores y acabados`);
  else if (colores.length) lineas.push(`🎨 ${colores.length > 1 ? `${colores.slice(0, -1).join(', ')} o ${colores.at(-1)}` : colores[0]}`);

  lineas.push('');
  const paradas = (String(t.calle || '').match(/paradas?\s+([^)]+)/i) || [])[1];
  const sitio = /encants/i.test(t.calle || '') ? 'Mercat dels Encants' : t.calle;
  // La misma llamada que el cierre del vídeo (scripts/reel/guion.mjs)
  const llamada = !p.expuesto ? 'Te esperamos' : ['sofas', 'sillas', 'dormitorio'].includes(p.categoria) ? 'Ven a probarlo' : 'Ven a verlo';
  if (sitio) lineas.push(`📍 ${llamada}${p.expuesto ? ':' : ' en'} ${[sitio, t.ciudad].filter(Boolean).join(', ')}${paradas && sitio !== t.calle ? ` (paradas ${paradas.trim()})` : ''}`);
  if (t.dias) lineas.push(`🗓️ Abrimos ${t.dias}`);
  lineas.push('💬 Precios y dudas por mensaje directo');
  if (t.hashtags) lineas.push('', t.hashtags);
  return lineas.join('\n').slice(0, MAX_CARACTERES);
}

/** Primer comentario de la tienda en cada publicación y Reel, para animar a contestar. */
export function comentarioInstagram(p) {
  const colores = (p.colores || []).filter(Boolean);
  const cierre = 'Os leemos 👇 Respondemos precios y dudas por mensaje directo.';
  if (colores.length === 2) return `¿Equipo ${colores[0]} o ${colores[1]}? ${cierre}`;
  if (colores.length > 2) return `¿Con qué color te quedas: ${colores.slice(0, -1).join(', ')} o ${colores.at(-1)}? ${cierre}`;
  return `¿En qué rincón de casa lo pondrías? ${cierre}`;
}
