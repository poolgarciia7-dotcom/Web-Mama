/* Página "Pendientes" del panel (#/pages/pendientes): repasa todos los muebles y los
   datos de la tienda y dice qué falta: fotos, precio, medidas, descripción,
   traducciones, textos de relleno o marcados como [PENDIENTE] y muebles de ejemplo.
   Solo lee (no cambia nada). Usa las funciones de GitHub de estado-rapido.js
   (window.panelGitHub), así que tiene que cargarse después. Estilos: panel.css (.pend-*). */
(() => {
  const { createElement: h, useEffect, useState } = CMS.React;
  const IDIOMAS = { ca: 'catalán', en: 'inglés' };
  const AJUSTES = [
    { archivo: 'src/data/contacto.json', entrada: 'contacto', nombre: 'Teléfono y correo' },
    { archivo: 'src/data/aviso.json', entrada: 'aviso', nombre: 'Aviso en la portada' },
    { archivo: 'src/data/tienda.json', entrada: 'tienda', nombre: 'Textos, mapa y datos legales' },
    { archivo: 'src/data/comprar.json', entrada: 'comprar', nombre: 'Cómo comprar' },
    { archivo: 'src/data/servicios.json', entrada: 'servicios', nombre: 'Servicios' },
    { archivo: 'src/data/secciones.json', entrada: 'secciones', nombre: 'Secciones del catálogo' },
  ];
  // Textos de relleno que dejó la plantilla (o marcados a mano con [PENDIENTE])
  const MARCA = /\[(PENDIENTE|PENDENT|PENDING)\]|ejemplo\.com|600 ?000 ?000|^34600000000$|^Calle Ejemplo|^0{5}$|^(Ciudad|Provincia)$|^Aquí irá|^Ejemplo de|^https:\/\/www\.(instagram|facebook|tiktok)\.com\/?$/i;
  // Nombres en castellano de los campos, para decir dónde está lo pendiente
  const CAMPOS = { telefono: 'Teléfono', whatsapp: 'WhatsApp', email: 'Correo', direccion: 'Dirección', calle: 'Calle', codigoPostal: 'Código postal', ciudad: 'Ciudad', provincia: 'Provincia', redes: 'Redes sociales', legal: 'Datos legales', titular: 'Titular', nif: 'NIF', historia: 'Nuestra historia', aviso: 'Aviso', texto: 'Texto', preguntas: 'Preguntas', respuesta: 'Respuesta', pregunta: 'Pregunta', pasos: 'Pasos', titulo: 'Título', intro: 'Introducción', coordenadas: 'Coordenadas del mapa' };

  // Valor de una clave dentro de un bloque sangrado (ca:, en:) del frontmatter
  function bloque(cabeza, clave) {
    const m = cabeza.match(new RegExp(`^${clave}:[ \\t]*\\r?\\n((?:[ \\t]+.*(?:\\r?\\n|$))*)`, 'm'));
    return m ? m[1] : '';
  }
  const tiene = (texto, clave) => {
    const m = texto.match(new RegExp(`^[ \\t]*${clave}:[ \\t]*(.*)$`, 'm'));
    if (!m) return false;
    const v = m[1].trim();
    if (/^[|>]/.test(v)) return true; // texto de varias líneas
    return v !== '' && v !== "''" && v !== '""' && v !== 'null' && v !== '[]';
  };
  const vacio = (v) => v === undefined || v === '' || v === "''" || v === 'null' || v === '[]';

  // `rutas`: todos los archivos de la web; `secciones`: códigos que existen (undefined = no se sabe)
  function revisarMueble(carpeta, texto, rutas, secciones) {
    const { partes, leer } = window.panelGitHub;
    const p = partes(texto);
    if (!p) return null;
    const c = p.cabeza;
    const faltas = [];
    const fotos = (c.match(/^fotos:[ \t]*\r?\n((?:[ \t]*-[ \t]*.*(?:\r?\n|$))+)/m)?.[1] || '')
      .split(/\r?\n/)
      .map((l) => l.replace(/^[ \t]*-[ \t]*/, '').trim().replace(/^(['"])(.*)\1$/, '$2').replace(/^\.\//, ''))
      .filter(Boolean);
    if (!fotos.length) faltas.push({ tipo: 'grave', texto: 'Sin fotos' });
    const perdidas = rutas ? fotos.filter((f) => !rutas.has(`${window.panelGitHub.CARPETA}/${carpeta}/${f}`)).length : 0;
    if (perdidas) faltas.push({ tipo: 'grave', texto: perdidas === 1 ? 'Una foto se ha borrado: quítala o vuelve a subirla' : `${perdidas} fotos se han borrado: quítalas o vuelve a subirlas` });
    if (secciones && !secciones.has(leer(c, 'categoria'))) faltas.push({ tipo: 'grave', texto: 'No sale en la web: su sección ya no existe' });
    if (vacio(leer(c, 'precio')) || Number(leer(c, 'precio')) <= 0) faltas.push({ tipo: 'leve', texto: 'Sin precio (sale «Consultar precio»)' });
    if (vacio(leer(c, 'medidas'))) faltas.push({ tipo: 'leve', texto: 'Sin medidas' });
    const descripcion = p.resto.trim();
    if (!descripcion) faltas.push({ tipo: 'grave', texto: 'Sin descripción' });
    for (const [l, nombre] of Object.entries(IDIOMAS)) {
      const b = bloque(c, l);
      const sinNombre = !tiene(b, 'nombre');
      const sinTexto = Boolean(descripcion) && !tiene(b, 'body');
      if (sinNombre && sinTexto) faltas.push({ tipo: 'idioma', texto: `Sin traducir al ${nombre}` });
      else if (sinNombre) faltas.push({ tipo: 'idioma', texto: `Falta el nombre en ${nombre}` });
      else if (sinTexto) faltas.push({ tipo: 'idioma', texto: `Falta la descripción en ${nombre}` });
    }
    if (carpeta.startsWith('ejemplo-')) faltas.unshift({ tipo: 'grave', texto: 'Es un mueble de ejemplo: bórralo cuando tengas los de verdad' });
    return {
      carpeta,
      nombre: leer(c, 'nombre') || carpeta,
      borrador: leer(c, 'publicado') === 'false',
      faltas,
    };
  }

  // Busca textos con [PENDIENTE] en un JSON y devuelve dónde están, en palabras
  function marcasEn(dato, ruta = []) {
    if (ruta[ruta.length - 1] === 'coordenadas' && dato && !Number(dato.lat) && !Number(dato.lng)) return [ruta];
    if (typeof dato === 'string') return MARCA.test(dato) ? [ruta] : [];
    if (Array.isArray(dato)) return dato.flatMap((v, i) => marcasEn(v, [...ruta, `nº ${i + 1}`]));
    if (dato && typeof dato === 'object') return Object.entries(dato).flatMap(([k, v]) => marcasEn(v, [...ruta, k]));
    return [];
  }
  const NOMBRES = { ca: '(catalán)', en: '(inglés)' };
  const rutaLegible = (r) => {
    const idioma = NOMBRES[r[0]];
    const resto = idioma ? r.slice(1) : r;
    return { texto: resto.map((k) => CAMPOS[k] || k).join(' › ') + (idioma ? ` ${idioma}` : ''), idioma: Boolean(idioma) };
  };

  async function cargar() {
    const { gh, deBase64, REPO, RAMA, CARPETA } = window.panelGitHub;
    const lista = await gh(`/repos/${REPO}/contents/${CARPETA}?ref=${RAMA}`);
    const carpetas = lista.filter((x) => x.type === 'dir').map((x) => x.name);
    const [rutas, secciones] = await Promise.all([
      gh(`/repos/${REPO}/git/trees/${RAMA}?recursive=1`).then((r) => (r.truncated ? undefined : new Set(r.tree.map((x) => x.path)))).catch(() => undefined),
      gh(`/repos/${REPO}/contents/src/data/secciones.json?ref=${RAMA}`).then((r) => new Set(JSON.parse(deBase64(r.content)).secciones.map((s) => s.id))).catch(() => undefined),
    ]);
    const muebles = [];
    for (let i = 0; i < carpetas.length; i += 6) {
      const tanda = await Promise.all(
        carpetas.slice(i, i + 6).map((c) =>
          gh(`/repos/${REPO}/contents/${CARPETA}/${c}/index.md?ref=${RAMA}`)
            .then((a) => revisarMueble(c, deBase64(a.content), rutas, secciones))
            .catch(() => null),
        ),
      );
      muebles.push(...tanda.filter(Boolean));
    }
    const ajustes = await Promise.all(
      AJUSTES.map((a) =>
        gh(`/repos/${REPO}/contents/${a.archivo}?ref=${RAMA}`)
          .then((r) => {
            const todas = marcasEn(JSON.parse(deBase64(r.content)));
            // En castellano, una por una; las traducciones, juntas por idioma
            const marcas = todas.filter((m) => !NOMBRES[m[0]]).map(rutaLegible);
            for (const [l, nombre] of Object.entries(NOMBRES)) {
              const n = todas.filter((m) => m[0] === l).length;
              if (n) marcas.push({ texto: `${n} ${n === 1 ? 'texto' : 'textos'} ${nombre.replace(/[()]/g, '').replace(/^/, 'en ')}`, idioma: true });
            }
            return { ...a, marcas };
          })
          .catch(() => ({ ...a, marcas: [] })),
      ),
    );
    return { muebles, ajustes };
  }

  function Pendientes() {
    const [datos, setDatos] = useState(null);
    const [error, setError] = useState('');
    const [verIdiomas, setVerIdiomas] = useState(true);

    useEffect(() => {
      if (!window.panelGitHub?.llave()) return setError('Para ver los pendientes hay que entrar al panel con GitHub (no funciona en modo local).');
      cargar().then(setDatos).catch((e) => setError('No se ha podido revisar la web. ' + e.message));
    }, []);

    const muebles = datos
      ? datos.muebles
          .map((m) => ({ ...m, faltas: m.faltas.filter((f) => verIdiomas || f.tipo !== 'idioma') }))
          .filter((m) => m.faltas.length)
          .sort((a, b) => b.faltas.filter((f) => f.tipo === 'grave').length - a.faltas.filter((f) => f.tipo === 'grave').length || b.faltas.length - a.faltas.length)
      : [];
    const ajustes = datos
      ? datos.ajustes.map((a) => ({ ...a, marcas: a.marcas.filter((m) => verIdiomas || !m.idioma) })).filter((a) => a.marcas.length)
      : [];
    const completos = datos ? datos.muebles.length - muebles.length : 0;

    return h(
      'div',
      { className: 'rapido pend' },
      h('p', { className: 'rapido__intro' }, 'Pulsa un nombre para completarlo.'),
      error ? h('p', { className: 'rapido__error' }, error) : null,
      !datos && !error ? h('p', null, 'Revisando la web…') : null,
      datos
        ? h(
            CMS.React.Fragment,
            null,
            h(
              'div',
              { className: 'pend-resumen' },
              h('span', { className: 'pend-cifra' }, h('strong', null, muebles.length), ' muebles con cosas pendientes'),
              h('span', { className: 'pend-cifra pend-cifra--ok' }, h('strong', null, completos), ' completos'),
              h('span', { className: 'pend-cifra' }, h('strong', null, ajustes.reduce((n, a) => n + a.marcas.filter((m) => !m.idioma).length, 0)), ' datos de la tienda por rellenar'),
              h('label', { className: 'pend-opcion' }, h('input', { type: 'checkbox', checked: verIdiomas, onChange: (e) => setVerIdiomas(e.target.checked) }), ' Mostrar traducciones que faltan'),
            ),
            ajustes.length
              ? h(
                  'section',
                  { className: 'pend-bloque' },
                  h('h2', null, 'Datos de la tienda'),
                  h(
                    'ul',
                    { className: 'rapido__lista' },
                    ajustes.map((a) =>
                      h(
                        'li',
                        { key: a.entrada, className: 'rapido-fila pend-fila' },
                        h('a', { href: `#/collections/ajustes/entries/${a.entrada}` }, a.nombre),
                        h('ul', { className: 'pend-faltas' }, a.marcas.map((m, i) => h('li', { key: i, className: `pend-falta pend-falta--${m.idioma ? 'idioma' : 'grave'}` }, m.idioma && /^\d/.test(m.texto) ? `${m.texto} sin rellenar` : `${m.texto}: sin rellenar`))),
                      ),
                    ),
                  ),
                )
              : null,
            h(
              'section',
              { className: 'pend-bloque' },
              h('h2', null, 'Muebles'),
              muebles.length
                ? h(
                    'ul',
                    { className: 'rapido__lista' },
                    muebles.map((m) =>
                      h(
                        'li',
                        { key: m.carpeta, className: 'rapido-fila pend-fila' + (m.borrador ? ' rapido-fila--borrador' : '') },
                        h(
                          'div',
                          { className: 'rapido-fila__nombre' },
                          h('a', { href: `#/collections/productos/entries/${m.carpeta}/index` }, m.nombre),
                          m.borrador ? h('small', null, 'Borrador') : null,
                        ),
                        h('ul', { className: 'pend-faltas' }, m.faltas.map((f, i) => h('li', { key: i, className: `pend-falta pend-falta--${f.tipo}` }, f.texto))),
                      ),
                    ),
                  )
                : h('p', { className: 'pend-ok' }, '✓ Todos los muebles están completos.'),
            ),
          )
        : null,
    );
  }

  // Para la página Inicio (inicio.js), que enseña el total
  window.panelPendientes = { cargar };

  CMS.registerCustomPage({ id: 'pendientes', label: 'Pendientes', icon: 'checklist', component: Pendientes });
})();
