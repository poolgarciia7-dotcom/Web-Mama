/* Vista previa de un producto en el panel: imita la tarjeta del catálogo y la
   ficha del producto de la web, y se actualiza mientras se escribe.
   Es una aproximación: la web real se genera con src/pages/[...lang]/catalogo/[slug].astro. */
(() => {
  const { createElement: h, useEffect, useState } = CMS.React;
  const DIAS_NOVEDAD = 45; // igual que diasNovedad en src/config/tienda.ts
  const ESTADOS = {
    disponible: { texto: 'Disponible', clase: 'ok' },
    'bajo-pedido': { texto: 'Bajo pedido', clase: 'info' },
    reservado: { texto: 'Reservado', clase: 'warn' },
    vendido: { texto: 'Vendido', clase: 'off' },
  };

  const numero = (v) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? undefined : Number(v));
  const fechaBonita = (f) => String(f || '').slice(0, 10).split('-').reverse().join('/');
  const precioTexto = (n) =>
    n === undefined
      ? 'Consultar precio'
      : new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);

  /** Mismas reglas que etiquetasProducto() en src/lib/util.ts */
  // enTarjeta: en la tarjeta sale una sola etiqueta; el estado y «En exposición» van en el texto (igual que ProductoCard.astro)
  function etiquetas(d, enTarjeta) {
    const estado = d.disponibilidad || 'disponible';
    if (estado === 'vendido') return [{ texto: 'Vendido', clase: 'off' }];
    const res = [];
    if (d.precioAnterior !== undefined && d.precio !== undefined && d.precioAnterior > d.precio) res.push({ texto: `−${Math.round((1 - d.precio / d.precioAnterior) * 100)} %`, clase: 'oferta' });
    const fecha = d.fecha ? new Date(d.fecha) : undefined;
    if (fecha && !Number.isNaN(fecha.getTime()) && Date.now() - fecha.getTime() < DIAS_NOVEDAD * 86400000) res.push({ texto: 'Nuevo', clase: 'nuevo' });
    if (!enTarjeta && (estado === 'bajo-pedido' || estado === 'reservado')) res.push(ESTADOS[estado]);
    return enTarjeta ? res.slice(0, 1) : res;
  }

  const Etiquetas = ({ lista }) =>
    lista.length ? h('ul', { className: 'etiquetas' }, lista.map((e) => h('li', { key: e.texto, className: `etiqueta etiqueta--${e.clase}` }, e.texto))) : null;

  const Precio = ({ d }) =>
    h(
      'p',
      { className: 'precio' },
      d.precioAnterior !== undefined && d.precio !== undefined && d.precioAnterior > d.precio
        ? h('del', null, precioTexto(d.precioAnterior))
        : null,
      h('span', { className: d.precio === undefined ? 'consultar' : '' }, precioTexto(d.precio)),
    );

  function Producto({ entry, getAsset, widgetFor, getCollection }) {
    // En catalán o inglés solo vienen los campos traducidos; el resto (fotos, precio,
    // sección...) se toma del castellano para que la vista previa salga completa.
    const vacio = (v) => v === undefined || v === null || v === '' || (v && v.size === 0);
    const dato = (k) => {
      const v = entry.getIn(['data', k]);
      return vacio(v) ? entry.getIn(['i18n', 'es', 'data', k]) : v;
    };
    const lista = (k) => {
      const v = dato(k);
      return v && v.toJS ? v.toJS().filter(Boolean) : [];
    };
    const d = {
      nombre: dato('nombre') || '',
      categoria: dato('categoria') || '',
      precio: numero(dato('precio')),
      precioAnterior: numero(dato('precioAnterior')),
      disponibilidad: dato('disponibilidad') || 'disponible',
      expuesto: !!dato('expuesto'),
      publicado: dato('publicado') !== false,
      destacado: !!dato('destacado'),
      fecha: dato('fecha'),
      medidas: dato('medidas'),
      material: dato('material'),
      plazoEntrega: dato('plazoEntrega'),
      colores: lista('colores').map((c) => (typeof c === 'string' ? { nombre: c } : c)).filter((c) => c.nombre),
      ofertaHasta: dato('ofertaHasta'),
      plazo: dato('plazoEntrega'),
      configurable: !!dato('configurable'),
      configuracion: dato('configuracion'),
      body: dato('body') || '',
      instagram: !!dato('instagram'),
      reel: !!dato('reel'),
      textoInstagram: dato('textoInstagram') || '',
      fotos: lista('fotos').map((f) => {
        const a = getAsset(String(f));
        return a ? a.toString() : '';
      }),
    };

    // Nombre bonito de la sección (de La tienda › Secciones del catálogo)
    const [secciones, setSecciones] = useState({});
    useEffect(() => {
      let vivo = true;
      getCollection('ajustes', 'secciones')
        .then((e) => {
          const l = e.getIn(['data', 'secciones']);
          const mapa = {};
          (l && l.toJS ? l.toJS() : []).forEach((s) => (mapa[s.id] = (typeof s.nombre === 'string' ? s.nombre : s.nombre?.es) || s.id));
          if (vivo) setSecciones(mapa);
        })
        .catch(() => {});
      return () => (vivo = false);
    }, []);
    const seccion = secciones[d.categoria] || d.categoria || 'Sin sección';

    // Datos de la tienda para el texto y la historia de Instagram (dirección, teléfono, hashtags)
    const valido = (v) => (v && !String(v).includes('[PENDIENTE]') ? String(v).trim() : '');
    const [datosTienda, setDatosTienda] = useState({});
    useEffect(() => {
      let vivo = true;
      const leer = (archivo) => getCollection('ajustes', archivo).then((e) => e.getIn(['data'])?.toJS?.() || {});
      Promise.all([leer('tienda'), leer('contacto')])
        .then(([js, contacto]) => {
          const dir = js.direccion || {};
          if (vivo)
            setDatosTienda({
              direccion: [dir.calle, dir.ciudad].filter((v) => v && !String(v).includes('[PENDIENTE]')).join(', '),
              calle: valido(dir.calle),
              ciudad: [valido(dir.codigoPostal), valido(dir.ciudad)].filter(Boolean).join(' '),
              telefono: contacto.telefono || '',
              hashtags: js.instagram?.hashtags || '',
            });
        })
        .catch(() => {});
      return () => (vivo = false);
    }, []);

    // El código del texto de Instagram es el mismo que usa la web (texto-instagram.js, se carga aparte)
    const [libIG, setLibIG] = useState(() => window.textoInstagramPanel);
    useEffect(() => {
      if (libIG) return;
      const listo = () => setLibIG(window.textoInstagramPanel);
      window.addEventListener('texto-instagram-listo', listo);
      return () => window.removeEventListener('texto-instagram-listo', listo);
    }, []);

    // ¿Ya se publicó en Instagram? (lo apunta GitHub en src/data/instagram-publicados.json)
    const slug = (entry.get && entry.get('slug')) || '';
    const [yaPublicado, setYaPublicado] = useState(null);
    const [yaHistoria, setYaHistoria] = useState(null);
    const [yaReel, setYaReel] = useState(null);
    useEffect(() => {
      const g = window.panelGitHub;
      if (!slug || !g) return;
      let vivo = true;
      const leer = (archivo, guardar) =>
        g.gh(`/repos/${g.REPO}/contents/src/data/${archivo}?ref=${g.RAMA}`)
          .then((r) => vivo && guardar(JSON.parse(g.deBase64(r.content))[slug] || null))
          .catch(() => {});
      leer('instagram-publicados.json', setYaPublicado);
      leer('instagram-historias.json', setYaHistoria);
      leer('instagram-reels.json', setYaReel);
      return () => (vivo = false);
    }, [slug]);

    const [fotoActiva, setFotoActiva] = useState(0);
    const principal = d.fotos[fotoActiva] || d.fotos[0];
    const marcas = etiquetas(d);
    const estado = ESTADOS[d.disponibilidad] || ESTADOS.disponible;
    const nombre = d.nombre || 'Nombre del mueble';
    const hueco = (texto) => h('div', { className: 'sin-foto' }, h('span', null, '📷'), texto);

    const avisos = [];
    if (!d.publicado) avisos.push(h('p', { key: 'oculto', className: 'aviso aviso--oculto' }, '📝 Borrador: no se ve en la web.'));
    if (!d.fotos.length) avisos.push(h('p', { key: 'foto', className: 'aviso' }, 'Añade al menos una foto.'));
    if (d.destacado) avisos.push(h('p', { key: 'dest', className: 'aviso aviso--ok' }, '⭐ Sale en Destacados.'));

    const detalles = [
      ['Medidas', d.medidas],
      ['Material', d.material],
      ['Colores', d.colores.map((c) => c.nombre).join(', ')],
      ['Plazo de entrega', d.disponibilidad === 'bajo-pedido' ? d.plazoEntrega : ''],
    ].filter(([, v]) => v);

    return h(
      'div',
      { className: 'vista' + (d.publicado ? '' : ' vista--oculta') },
      avisos,

      h('p', { className: 'rotulo' }, 'Así sale en el catálogo'),
      h(
        'article',
        { className: 'tarjeta' },
        h('div', { className: 'tarjeta__foto' }, principal ? h('img', { src: d.fotos[0], alt: '' }) : hueco('Sin foto'), h(Etiquetas, { lista: etiquetas(d, true) })),
        h(
          'div',
          { className: 'tarjeta__texto' },
          h('p', { className: 'seccion-mini' }, seccion),
          h('h3', null, nombre),
          h(Precio, { d }),
          h('p', { className: 'tarjeta__meta' }, h('span', { className: `estado-pastilla estado-pastilla--${estado.clase}` }, estado.texto), d.expuesto && d.disponibilidad !== 'vendido' ? h('span', { className: 'tarjeta__expuesto' }, 'En exposición') : null, d.medidas ? h('span', { className: 'tarjeta__medidas' }, /[a-z]/i.test(d.medidas) ? d.medidas : `${d.medidas} cm`) : null),
        ),
      ),

      h('p', { className: 'rotulo' }, 'Así sale la ficha del producto'),
      h(
        'article',
        { className: 'ficha' },
        h('p', { className: 'migas' }, 'Catálogo › ', h('span', null, seccion)),
        h(
          'div',
          { className: 'galeria' },
          principal ? h('img', { className: 'galeria__grande', src: principal, alt: '' }) : hueco('Aquí irá la foto de portada'),
          d.fotos.length > 1
            ? h(
                'div',
                { className: 'galeria__miniaturas' },
                d.fotos.map((src, i) =>
                  h('button', { key: i, type: 'button', className: i === fotoActiva ? 'activa' : '', onClick: () => setFotoActiva(i) }, h('img', { src, alt: '' })),
                ),
              )
            : null,
        ),
        h(Etiquetas, { lista: marcas }),
        h('h1', null, nombre),
        h(Precio, { d }),
        h('p', { className: `estado estado--${estado.clase}` }, h('span', { className: 'punto' }), estado.texto),
        d.colores.some((c) => c.color)
          ? h(
              'div',
              { className: 'muestras' },
              d.colores.map((c, i) => h('span', { key: i, className: 'muestra', title: c.nombre, style: { background: c.color || '#ddd' } })),
            )
          : null,
        detalles.length ? h('dl', { className: 'detalles' }, detalles.map(([k, v]) => [h('dt', { key: k + 't' }, k), h('dd', { key: k + 'd' }, v)])) : null,
        h('div', { className: 'descripcion' }, widgetFor('body')),
        h('span', { className: 'boton-whatsapp' }, 'Consultar disponibilidad'),
      ),

      h(Instagram, { d, nombre, slug, datosTienda, libIG, yaPublicado, yaReel }),
      h(Historia, { d, nombre, datosTienda, yaHistoria }),
    );
  }

  const PREVIAS = 'https://previa.mobles-cerezales.pages.dev'; // la misma que en reels-previa.yml

  /** Así saldrá la publicación de Instagram (texto automático o el escrito a mano). */
  function Instagram({ d, nombre, slug, datosTienda, libIG, yaPublicado, yaReel }) {
    const enlace = new URL(`../catalogo/${slug || 'nombre-del-mueble'}/`, location.href).href;
    const texto = d.textoInstagram.trim()
      ? d.textoInstagram.trim()
      : libIG
        ? libIG.textoInstagram(
            {
              nombre,
              descripcion: d.body,
              precio: d.precio,
              precioAnterior: d.precioAnterior,
              ofertaHasta: d.ofertaHasta ? String(d.ofertaHasta).slice(0, 10) : undefined,
              disponibilidad: d.disponibilidad,
              plazoEntrega: d.plazo,
              colores: d.colores.map((c) => c.nombre),
              material: d.material,
              medidas: d.medidas,
              expuesto: d.expuesto,
              configurable: d.configurable,
              configuracion: d.configuracion,
              enlace,
            },
            datosTienda,
          )
        : 'Cargando…';
    const max = libIG ? libIG.MAX_CARACTERES : 2200;
    const fotos = d.fotos.slice(0, 10);

    let estado;
    if (yaPublicado)
      estado = h(
        'p',
        { className: 'aviso aviso--ok' },
        `✅ Ya se publicó en Instagram el ${fechaBonita(yaPublicado.fecha)}. No se vuelve a publicar. `,
        yaPublicado.enlace ? h('a', { href: yaPublicado.enlace, target: '_blank', rel: 'noopener' }, 'Ver publicación') : null,
      );
    else if (!d.instagram) estado = h('p', { className: 'aviso' }, 'Marca «Publicar en Instagram» para publicarlo así.');
    else if (!d.publicado) estado = h('p', { className: 'aviso aviso--oculto' }, 'Se publicará cuando enciendas «Publicado en la web».');
    else if (d.disponibilidad === 'vendido') estado = h('p', { className: 'aviso aviso--oculto' }, 'Los muebles vendidos no se publican en Instagram.');
    else if (!fotos.length) estado = h('p', { className: 'aviso aviso--oculto' }, 'Sin fotos no se puede publicar en Instagram.');
    else estado = h('p', { className: 'aviso aviso--ok' }, '📸 Al guardar se publica en Instagram (unos 5 minutos).');

    // Vídeo de muestra: lo hace .github/workflows/reels-previa.yml al guardar. Se mira cada 30 s hasta que esté.
    const verReel = !yaReel && d.reel && d.publicado && d.disponibilidad !== 'vendido' && fotos.length > 0;
    const [muestra, setMuestra] = useState(null);
    useEffect(() => {
      setMuestra(null);
      if (!verReel || !slug) return;
      let vivo = true;
      const mirar = () =>
        fetch(`${PREVIAS}/previas.json`, { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : {}))
          .then((l) => vivo && setMuestra((l[slug] && l[slug].v) || null))
          .catch(() => {});
      mirar();
      const cada = setInterval(mirar, 30000);
      return () => {
        vivo = false;
        clearInterval(cada);
      };
    }, [verReel, slug]);

    // Safari (iPad) pide los vídeos a trozos y pages.dev no los sirve así: se baja entero y se le da ya bajado
    const [video, setVideo] = useState('');
    useEffect(() => {
      setVideo('');
      if (!muestra) return;
      let vivo = true;
      let local = '';
      fetch(`${PREVIAS}/${slug}.mp4?h=${muestra}`)
        .then((r) => (r.ok ? r.blob() : Promise.reject()))
        .then((b) => {
          if (!vivo) return;
          local = URL.createObjectURL(b);
          setVideo(local);
        })
        .catch(() => {});
      return () => {
        vivo = false;
        if (local) URL.revokeObjectURL(local);
      };
    }, [muestra, slug]);

    let estadoReel = null;
    if (yaReel)
      estadoReel = h(
        'p',
        { className: 'aviso aviso--ok' },
        `✅ El Reel salió el ${fechaBonita(yaReel.fecha)}. `,
        yaReel.enlace ? h('a', { href: yaReel.enlace, target: '_blank', rel: 'noopener' }, 'Ver Reel') : null,
      );
    else if (verReel)
      estadoReel = h('p', { className: 'aviso aviso--ok' }, '🎬 El Reel saldrá una tarde, la víspera de abrir (uno por día), con un texto más corto.');

    return h(
      'section',
      { className: 'ig' },
      h('p', { className: 'rotulo' }, 'Así saldrá en Instagram'),
      estado,
      estadoReel,
      h(
        'article',
        { className: 'ig__post' },
        h('div', { className: 'ig__foto' }, fotos[0] ? h('img', { src: fotos[0], alt: '' }) : h('div', { className: 'sin-foto' }, h('span', null, '📷'), 'Sin foto'), fotos.length > 1 ? h('span', { className: 'ig__contador' }, `1/${fotos.length}`) : null),
        fotos.length > 1 ? h('div', { className: 'ig__puntos' }, fotos.map((_, i) => h('span', { key: i, className: i === 0 ? 'activo' : '' }))) : null,
        h('p', { className: 'ig__texto', style: { whiteSpace: 'pre-wrap' } }, texto),
        h('p', { className: 'ig__cuenta' + (texto.length > max ? ' ig__cuenta--mal' : '') }, `${texto.length} / ${max} caracteres`),
      ),
      verReel
        ? h(
            'div',
            { className: 'reel' },
            h('p', { className: 'rotulo' }, 'Así saldrá el Reel'),
            muestra
              ? h('video', { key: video || muestra, className: 'reel__video', src: video || undefined, poster: `${PREVIAS}/${slug}.jpg?v=${muestra}`, controls: true, playsInline: true, preload: 'metadata' })
              : null,
            h('p', { className: 'reel__nota' }, muestra ? 'Si guardas cambios, el vídeo se rehace en unos 5 minutos.' : '⏳ El vídeo aparece aquí unos 5 minutos después de guardar.'),
          )
        : null,
    );
  }

  /** Así saldrá la historia de Instagram. Copia a mano del diseño de src/lib/historia-instagram.ts
   *  (mismas medidas en píxeles, 1080 × 1920, reducida con CSS): si cambias uno, cambia el otro. */
  function Historia({ d, nombre: nombreMueble, datosTienda, yaHistoria }) {
    const portada = d.fotos[0];
    const nombre = nombreMueble.length > 80 ? `${nombreMueble.slice(0, 78).replace(/\s+\S*$/, '')}…` : nombreMueble;
    const oferta = d.precioAnterior && d.precio && d.precioAnterior > d.precio;
    const { calle, ciudad } = datosTienda;

    let estado = null;
    if (yaHistoria) estado = h('p', { className: 'aviso aviso--ok' }, `✅ La historia ya se publicó el ${fechaBonita(yaHistoria.fecha)}. No se vuelve a publicar.`);
    else if (d.instagram && d.publicado && d.disponibilidad !== 'vendido' && portada)
      estado = h('p', { className: 'aviso aviso--ok' }, '📱 Al guardar se publica también esta historia.');

    return h(
      'section',
      { className: 'ig' },
      h('p', { className: 'rotulo' }, 'Así saldrá la historia de Instagram'),
      estado,
      h(
        'div',
        { className: 'historia' },
        h(
          'div',
          { className: 'historia__lienzo' },
          h('div', { className: 'historia__arriba' }),
          h('img', { className: 'historia__logo', src: new URL('logo-tienda.png', location.href).href, alt: '' }),
          h('div', { className: 'historia__hueco' }),
          portada
            ? h('img', { className: 'historia__foto' + (nombre.length > 50 ? ' historia__foto--baja' : ''), src: portada, alt: '' })
            : h('div', { className: 'historia__sinfoto' }, 'Aquí irá la foto de portada'),
          h('div', { className: 'historia__nombre', style: { fontSize: nombre.length > 50 ? 52 : nombre.length > 28 ? 60 : 72 } }, nombre),
          h(
            'div',
            { className: 'historia__precio' },
            oferta ? h('del', null, precioTexto(d.precioAnterior)) : null,
            h('span', { style: { fontSize: d.precio === undefined ? 52 : 76 } }, precioTexto(d.precio)),
          ),
          h('div', { className: 'historia__separa' }),
          h('div', { className: 'historia__bio' }, '↑  Más información en el enlace de la bio'),
          calle || ciudad
            ? h(
                'div',
                { className: 'historia__direccion' },
                ...[...(calle || '').split(' - ').filter(Boolean), ciudad].filter(Boolean).map((linea, i) =>
                  h('div', { key: linea, className: linea === ciudad ? 'historia__ciudad' : '' }, i === 0 ? h('span', { className: 'historia__chincheta' }) : null, linea),
                ),
              )
            : null,
          h('div', { className: 'historia__resto' }),
          h('div', { className: 'historia__abajo' }),
        ),
      ),
    );
  }

  CMS.registerPreviewTemplate('productos', Producto);
  CMS.registerPreviewStyle('vista-previa.css?v=49');
})();
