// Lo que comparten publicar-instagram.mjs (publicaciones e historias) y publicar-reel.mjs.
import { readFile, writeFile } from 'node:fs/promises';

const CUENTA = process.env.INSTAGRAM_CUENTA?.trim();
export const token = process.env.INSTAGRAM_TOKEN?.trim();
// Las llaves de Instagram empiezan por «IG» y van por graph.instagram.com; las de Meta
// (usuario del sistema, «EA…») van por graph.facebook.com. INSTAGRAM_API: solo para pruebas.
const API = process.env.INSTAGRAM_API || (token?.startsWith('IG') ? 'https://graph.instagram.com/v26.0' : 'https://graph.facebook.com/v26.0');

// Los muebles inventados (carpetas «ejemplo-…») solo salen en la cuenta de prueba, nunca en la de la tienda.
export const CUENTA_PRUEBA = 'prueba.web.mc';

export const espera = (ms) => new Promise((r) => setTimeout(r, process.env.INSTAGRAM_API ? Math.min(ms, 5) : ms));
export const aviso = (tipo, texto) => console.log(`::${tipo}::${texto}`);

export async function ig(metodo, ruta, datos = {}) {
  const params = new URLSearchParams({ ...datos, access_token: token });
  const r = metodo === 'GET' ? await fetch(`${API}${ruta}?${params}`) : await fetch(`${API}${ruta}`, { method: 'POST', body: params });
  const json = await r.json().catch(() => ({}));
  if (!r.ok || json.error) {
    const e = json.error || {};
    const pista =
      e.code === 190
        ? ' (el token ha caducado o no es válido: genera uno nuevo y cámbialo en GitHub › Settings › Secrets › INSTAGRAM_TOKEN)'
        : e.code === 9 || e.code === 4
          ? ' (Instagram limita cuántas publicaciones se pueden hacer al día; se reintentará en el siguiente despliegue)'
          : '';
    throw Object.assign(new Error(`Instagram respondió ${r.status}: ${e.error_user_msg || e.message || JSON.stringify(json)}${pista}`), { codigo: e.code });
  }
  return json;
}

/** Comprueba la llave y devuelve la cuenta, o undefined (con el aviso ya dado) si falta algo. */
export async function abrirCuenta() {
  if (!CUENTA && !token.startsWith('IG')) {
    aviso('error', 'Con esta llave de Meta hace falta también el secreto INSTAGRAM_CUENTA (el número de la cuenta de Instagram, ver GUIA-EDITAR.md).');
    process.exitCode = 1;
    return undefined;
  }
  const { user_id: cuenta, username } = CUENTA
    ? { user_id: CUENTA, ...(await ig('GET', `/${CUENTA}`, { fields: 'username' })) }
    : await ig('GET', '/me', { fields: 'user_id,username' });
  console.log(`Publicando en la cuenta de Instagram @${username}`);
  return { cuenta, esPrueba: username === CUENTA_PRUEBA };
}

/** Espera a que Instagram termine de descargar y procesar una foto, un carrusel o un vídeo. */
export async function esperarListo(id, veces = 30) {
  for (let i = 0; i < veces; i++) {
    const { status_code: estado } = await ig('GET', `/${id}`, { fields: 'status_code' });
    if (estado === 'FINISHED' || estado === 'PUBLISHED') return;
    if (estado === 'ERROR' || estado === 'EXPIRED') throw new Error(`Instagram no pudo procesar el archivo (${estado}).`);
    await espera(5000);
  }
  throw new Error('Instagram tarda demasiado en procesar el archivo.');
}

/** Espera a que un archivo recién subido a la web responda, antes de pasárselo a Instagram. */
export async function esperarArchivo(direccion, tipo) {
  for (let i = 0; ; i++) {
    const r = await fetch(direccion, { method: 'HEAD' }).catch(() => undefined);
    if (r?.ok && (r.headers.get('content-type') || '').includes(tipo)) return;
    if (i >= 18) throw new Error(`El archivo ${direccion} no está disponible en la web.`);
    await espera(10000);
  }
}

/**
 * Etiqueta de ubicación. Instagram pide el número de la página de Facebook del sitio (no hace falta que
 * la tienda tenga una). Se usa el de tienda.json (instagram.ubicacion) o, si está vacío, se busca
 * el Mercat dels Encants de Barcelona. Si Meta no deja buscar, se publica sin ubicación.
 */
export async function buscarUbicacion() {
  const { instagram } = JSON.parse(await readFile('src/data/tienda.json', 'utf8').catch(() => '{}'));
  if (/^\d+$/.test(String(instagram?.ubicacion ?? '').trim())) return String(instagram.ubicacion).trim();
  try {
    const { data = [] } = await ig('GET', '/pages/search', { q: 'Mercat dels Encants Barcelona', fields: 'id,name,location' });
    const sitio = data.find((p) => /encants/i.test(p.name) && /^barcelona$/i.test(p.location?.city ?? '') && p.location?.latitude);
    if (sitio) console.log(`Ubicación: ${sitio.name} (${sitio.id})`);
    return sitio?.id;
  } catch (e) {
    console.log(`Sin etiqueta de ubicación: ${e.message}`);
    return undefined;
  }
}

/** Crea la publicación con la ubicación y, si Instagram no la acepta, sin ella. */
export async function crearConUbicacion(cuenta, datos, ubicacion) {
  if (ubicacion) {
    try {
      return (await ig('POST', `/${cuenta}/media`, { ...datos, location_id: ubicacion })).id;
    } catch (e) {
      aviso('warning', `Se intenta sin etiqueta de ubicación: ${e.message}`);
    }
  }
  return (await ig('POST', `/${cuenta}/media`, datos)).id;
}

/** Primer comentario de la tienda. Si falla, la publicación ya está hecha: solo se avisa. */
export async function comentar(id, texto) {
  if (!texto) return;
  try {
    await ig('POST', `/${id}/comments`, { message: texto });
  } catch (e) {
    const permiso = [3, 10, 200].includes(e.codigo) || /permission/i.test(e.message);
    aviso('warning', `Publicado sin el primer comentario: ${permiso ? 'a la llave INSTAGRAM_TOKEN le falta el permiso «instagram_manage_comments» (ver GUIA-EDITAR.md)' : e.message}`);
  }
}

export const leer = async (archivo) => JSON.parse(await readFile(archivo, 'utf8').catch(() => '{}'));
export const guardar = (archivo, datos) => writeFile(archivo, `${JSON.stringify(datos, null, 2)}\n`);
/** Fecha de hoy en España (AAAA-MM-DD). */
export const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
