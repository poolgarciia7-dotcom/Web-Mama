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
import { readFile } from 'node:fs/promises';
import { abrirCuenta, aviso, buscarUbicacion, comentar, crearConUbicacion, CUENTA_PRUEBA, esperarArchivo, esperarListo, guardar, hoy, ig, leer, token } from './instagram-api.mjs';

const REGISTRO = 'src/data/instagram-publicados.json';
const REGISTRO_HISTORIAS = 'src/data/instagram-historias.json';
const MAX_POR_VEZ = 20; // tope por si acaso: Instagram limita las publicaciones al día; el resto sale en la siguiente

const esperarFotos = async (fotos) => {
  for (const foto of fotos) await esperarArchivo(foto, 'jpeg');
};

async function publicar(mueble, cuenta, ubicacion) {
  await esperarFotos(mueble.fotos);
  let contenedor;
  if (mueble.fotos.length === 1) {
    contenedor = await crearConUbicacion(cuenta, { image_url: mueble.fotos[0], caption: mueble.texto, alt_text: mueble.nombre }, ubicacion);
  } else {
    const hijos = [];
    for (const foto of mueble.fotos) hijos.push((await ig('POST', `/${cuenta}/media`, { image_url: foto, is_carousel_item: 'true' })).id);
    for (const hijo of hijos) await esperarListo(hijo);
    contenedor = await crearConUbicacion(cuenta, { media_type: 'CAROUSEL', children: hijos.join(','), caption: mueble.texto }, ubicacion);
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

  const abierta = await abrirCuenta();
  if (!abierta) return;
  const { cuenta, esPrueba } = abierta;
  const lista = esPrueba ? cola : cola.filter((m) => !m.slug.startsWith('ejemplo-'));
  if (lista.length < cola.length) aviso('notice', `${cola.length - lista.length} mueble(s) inventado(s) no se publican: solo salen en @${CUENTA_PRUEBA}.`);

  let fallos = 0;
  const ubicacion = lista.some(faltaPublicacion) ? await buscarUbicacion() : undefined;
  for (const mueble of lista.slice(0, MAX_POR_VEZ)) {
    if (faltaPublicacion(mueble)) {
      try {
        const { id, enlace } = await publicar(mueble, cuenta, ubicacion);
        registro[mueble.slug] = { fecha: hoy(), id, ...(enlace ? { enlace } : {}) };
        // Se guarda tras cada publicación, por si la siguiente falla.
        await guardar(REGISTRO, registro);
        await comentar(id, mueble.comentario);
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
