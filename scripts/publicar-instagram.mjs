// Publica en Instagram los muebles pendientes (los marcados en el panel con
// «Publicar en Instagram» que aún no estaban publicados). Lo ejecuta GitHub después
// de cada despliegue de la web (ver .github/workflows/deploy.yml).
//
//   node scripts/publicar-instagram.mjs <pendientes.json>
//
// · <pendientes.json> lo genera la web al construirse (src/pages/instagram/pendientes.json.ts):
//   nombre, texto y direcciones públicas de las fotos JPG de cada mueble (carrusel) y de la
//   imagen vertical de su historia.
// · Necesita el secreto INSTAGRAM_TOKEN (ver GUIA-EDITAR.md). Sin él, no hace nada.
//   Vale cualquier tipo de llave: la de Instagram («IG…», graph.instagram.com) o la de usuario del
//   sistema de Meta («EA…», graph.facebook.com). INSTAGRAM_CUENTA (número de la cuenta de Instagram)
//   es opcional con la primera y necesario con la segunda.
// · Cada mueble sale una vez en el perfil (carrusel) y una vez en historias. Apunta cada
//   publicación en src/data/instagram-publicados.json y cada historia en
//   src/data/instagram-historias.json para no repetirlas nunca; el flujo de GitHub guarda
//   después esos archivos en el repositorio.
import { readFile, writeFile } from 'node:fs/promises';

const CUENTA = process.env.INSTAGRAM_CUENTA?.trim();
const token = process.env.INSTAGRAM_TOKEN?.trim();
// Las llaves de Instagram empiezan por «IG» y van por graph.instagram.com; las de Meta
// (usuario del sistema, «EA…») van por graph.facebook.com. INSTAGRAM_API: solo para pruebas.
const API = process.env.INSTAGRAM_API || (token?.startsWith('IG') ? 'https://graph.instagram.com/v26.0' : 'https://graph.facebook.com/v26.0');
const REGISTRO = 'src/data/instagram-publicados.json';
const REGISTRO_HISTORIAS = 'src/data/instagram-historias.json';
const MAX_POR_VEZ = 20; // tope por si acaso: Instagram limita las publicaciones al día; el resto sale en la siguiente

// Los muebles inventados (carpetas «ejemplo-…») solo salen en la cuenta de prueba, nunca en la de la tienda.
const CUENTA_PRUEBA = 'prueba.web.mc';

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const aviso = (tipo, texto) => console.log(`::${tipo}::${texto}`);

async function ig(metodo, ruta, datos = {}) {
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
    throw new Error(`Instagram respondió ${r.status}: ${e.error_user_msg || e.message || JSON.stringify(json)}${pista}`);
  }
  return json;
}

/** Espera a que Instagram termine de descargar y procesar una foto o el carrusel. */
async function esperarListo(id) {
  for (let i = 0; i < 30; i++) {
    const { status_code: estado } = await ig('GET', `/${id}`, { fields: 'status_code' });
    if (estado === 'FINISHED' || estado === 'PUBLISHED') return;
    if (estado === 'ERROR' || estado === 'EXPIRED') throw new Error(`Instagram no pudo procesar la foto (${estado}).`);
    await espera(5000);
  }
  throw new Error('Instagram tarda demasiado en procesar las fotos.');
}

/** Las fotos acaban de publicarse en la web: espera a que respondan antes de pasárselas a Instagram. */
async function esperarFotos(fotos) {
  for (const foto of fotos) {
    for (let i = 0; ; i++) {
      const r = await fetch(foto, { method: 'HEAD' }).catch(() => undefined);
      if (r?.ok && (r.headers.get('content-type') || '').includes('jpeg')) break;
      if (i >= 18) throw new Error(`La foto ${foto} no está disponible en la web.`);
      await espera(10000);
    }
  }
}

async function publicar(mueble, cuenta) {
  await esperarFotos(mueble.fotos);
  let contenedor;
  if (mueble.fotos.length === 1) {
    ({ id: contenedor } = await ig('POST', `/${cuenta}/media`, { image_url: mueble.fotos[0], caption: mueble.texto, alt_text: mueble.nombre }));
  } else {
    const hijos = [];
    for (const foto of mueble.fotos) hijos.push((await ig('POST', `/${cuenta}/media`, { image_url: foto, is_carousel_item: 'true' })).id);
    for (const hijo of hijos) await esperarListo(hijo);
    ({ id: contenedor } = await ig('POST', `/${cuenta}/media`, { media_type: 'CAROUSEL', children: hijos.join(','), caption: mueble.texto }));
  }
  await esperarListo(contenedor);
  const { id } = await ig('POST', `/${cuenta}/media_publish`, { creation_id: contenedor });
  const { permalink } = await ig('GET', `/${id}`, { fields: 'permalink' }).catch(() => ({}));
  return { id, enlace: permalink };
}

/** Historia: una sola imagen vertical (1080 × 1920). Instagram no deja poner enlaces por la API. */
async function publicarHistoria(mueble, cuenta) {
  await esperarFotos([mueble.historia]);
  const { id: contenedor } = await ig('POST', `/${cuenta}/media`, { image_url: mueble.historia, media_type: 'STORIES' });
  await esperarListo(contenedor);
  const { id } = await ig('POST', `/${cuenta}/media_publish`, { creation_id: contenedor });
  return { id };
}

const leer = async (archivo) => JSON.parse(await readFile(archivo, 'utf8').catch(() => '{}'));
const guardar = (archivo, datos) => writeFile(archivo, `${JSON.stringify(datos, null, 2)}\n`);
const hoy = () => new Date().toISOString().slice(0, 10);

async function main() {
  const archivo = process.argv[2];
  const pendientes = archivo ? JSON.parse(await readFile(archivo, 'utf8').catch(() => '[]')) : [];
  const registro = await leer(REGISTRO);
  const historias = await leer(REGISTRO_HISTORIAS);
  // Se vuelven a mirar los registros recién descargados: así nunca se publica dos veces lo mismo.
  const faltaPublicacion = (m) => !registro[m.slug] && m.fotos?.length > 0;
  const faltaHistoria = (m) => !historias[m.slug] && !!m.historia;
  const cola = pendientes.filter((m) => faltaPublicacion(m) || faltaHistoria(m));
  if (!cola.length) return console.log('No hay muebles pendientes de publicar en Instagram.');
  if (!token) {
    aviso('warning', `Hay ${cola.length} mueble(s) para Instagram, pero falta el secreto INSTAGRAM_TOKEN (ver GUIA-EDITAR.md). No se publica nada.`);
    return;
  }

  if (!CUENTA && !token.startsWith('IG')) {
    aviso('error', 'Con esta llave de Meta hace falta también el secreto INSTAGRAM_CUENTA (el número de la cuenta de Instagram, ver GUIA-EDITAR.md).');
    process.exitCode = 1;
    return;
  }
  const { user_id: cuenta, username } = CUENTA
    ? { user_id: CUENTA, ...(await ig('GET', `/${CUENTA}`, { fields: 'username' })) }
    : await ig('GET', '/me', { fields: 'user_id,username' });
  console.log(`Publicando en la cuenta de Instagram @${username}`);

  const esPrueba = username === CUENTA_PRUEBA;
  const lista = esPrueba ? cola : cola.filter((m) => !m.slug.startsWith('ejemplo-'));
  if (lista.length < cola.length) aviso('notice', `${cola.length - lista.length} mueble(s) inventado(s) no se publican: solo salen en @${CUENTA_PRUEBA}.`);

  let fallos = 0;
  for (const mueble of lista.slice(0, MAX_POR_VEZ)) {
    if (faltaPublicacion(mueble)) {
      try {
        const { id, enlace } = await publicar(mueble, cuenta);
        registro[mueble.slug] = { fecha: hoy(), id, ...(enlace ? { enlace } : {}) };
        // Se guarda tras cada publicación, por si la siguiente falla.
        await guardar(REGISTRO, registro);
        aviso('notice', `Publicado en Instagram: ${mueble.nombre}${enlace ? ` → ${enlace}` : ''}`);
      } catch (e) {
        fallos++;
        aviso('error', `No se pudo publicar «${mueble.nombre}»: ${e.message}`);
        continue; // la historia, cuando salga la publicación (siguiente despliegue)
      }
    }
    if (faltaHistoria(mueble)) {
      try {
        const { id } = await publicarHistoria(mueble, cuenta);
        historias[mueble.slug] = { fecha: hoy(), id };
        await guardar(REGISTRO_HISTORIAS, historias);
        aviso('notice', `Historia publicada en Instagram: ${mueble.nombre}`);
      } catch (e) {
        fallos++;
        aviso('error', `No se pudo publicar la historia de «${mueble.nombre}»: ${e.message}`);
      }
    }
  }
  if (lista.length > MAX_POR_VEZ) console.log(`Quedan ${lista.length - MAX_POR_VEZ} para el siguiente despliegue (como mucho ${MAX_POR_VEZ} cada vez).`);
  if (fallos) process.exitCode = 1;
}

main().catch((e) => {
  aviso('error', e.message);
  process.exitCode = 1;
});
