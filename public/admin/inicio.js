/* Página "Inicio" del panel (#/pages/inicio): la primera pantalla al entrar.
   Resume el estado de la tienda (muebles publicados, borradores, ofertas, vendidos…),
   lo que falta por completar, los últimos muebles y cambios, Instagram, el aviso
   de la portada y los próximos días con horario especial. Solo lee, no cambia nada.
   Usa window.panelGitHub (estado-rapido.js) y window.panelPendientes (pendientes.js),
   así que tiene que cargarse después de los dos. Estilos: panel.css (.inicio-*). */
(() => {
  const { createElement: h, useEffect, useState, Fragment } = CMS.React;
  const ESTADOS = { disponible: 'Disponible', 'entrega-inmediata': 'Entrega inmediata', 'bajo-pedido': 'Bajo pedido', reservado: 'Reservado', vendido: 'Vendido' };

  // Fecha de hoy (y dentro de n días) en Madrid, AAAA-MM-DD
  const fecha = (n = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(Date.now() + n * 86400000));
  const fechaBonita = (f) => (f ? new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${f.slice(0, 10)}T12:00:00Z`)) : '');
  const haceCuanto = (iso) => {
    const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (min < 1) return 'ahora mismo';
    if (min < 60) return `hace ${min} min`;
    const horas = Math.round(min / 60);
    if (horas < 24) return `hace ${horas} h`;
    const dias = Math.round(horas / 24);
    return dias === 1 ? 'ayer' : `hace ${dias} días`;
  };
  const icono = (nombre) => h('span', { className: 'material-symbols-outlined', 'aria-hidden': 'true' }, nombre);

  async function leerJson(ruta) {
    const { gh, deBase64, REPO, RAMA } = window.panelGitHub;
    try {
      return JSON.parse(deBase64((await gh(`/repos/${REPO}/contents/${ruta}?ref=${RAMA}`)).content));
    } catch {
      return {};
    }
  }

  async function cargar() {
    const { gh, REPO, RAMA, cargarTodos } = window.panelGitHub;
    const [muebles, pendientes, tienda, publicados, historias, commits] = await Promise.all([
      cargarTodos(),
      window.panelPendientes ? window.panelPendientes.cargar().catch(() => null) : null,
      leerJson('src/data/tienda.json'),
      leerJson('src/data/instagram-publicados.json'),
      leerJson('src/data/instagram-historias.json'),
      gh(`/repos/${REPO}/commits?sha=${RAMA}&per_page=15`).catch(() => []),
    ]);
    return { muebles, pendientes, tienda, publicados, historias, commits };
  }

  function Cifra({ icon, numero, texto, detalle, tono, enlace }) {
    return h(
      enlace ? 'a' : 'div',
      { className: `inicio-cifra inicio-cifra--${tono || 'normal'}`, href: enlace },
      h('span', { className: 'inicio-cifra__icono' }, icono(icon)),
      h('span', { className: 'inicio-cifra__texto' }, h('strong', null, numero), h('span', null, texto), detalle ? h('small', null, detalle) : null),
    );
  }

  function Bloque({ titulo, icon, enlace, textoEnlace, children }) {
    return h(
      'section',
      { className: 'inicio-bloque' },
      h('header', null, h('h2', null, icono(icon), titulo), enlace ? h('a', { href: enlace }, textoEnlace || 'Ver todo') : null),
      children,
    );
  }

  function Inicio() {
    const [datos, setDatos] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
      if (!window.panelGitHub?.llave()) return setError('Para ver el resumen hay que entrar al panel con GitHub (no funciona en modo local).');
      cargar().then(setDatos).catch((e) => setError('No se ha podido leer la web: ' + e.message));
    }, []);

    const hoy = fecha();
    const saludo = new Date().getHours() < 14 ? 'Buenos días' : new Date().getHours() < 21 ? 'Buenas tardes' : 'Buenas noches';
    const fechaHoy = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }).format(new Date());

    const accesos = h(
      'div',
      { className: 'inicio-accesos' },
      h('a', { className: 'inicio-acceso inicio-acceso--principal', href: '#/collections/productos/new' }, icono('add'), 'Nuevo mueble'),
      h('a', { className: 'inicio-acceso', href: '#/collections/productos' }, icono('chair'), 'Todos los muebles'),
      h('a', { className: 'inicio-acceso', href: '#/pages/cambio-rapido' }, icono('bolt'), 'Cambio rápido'),
      h('a', { className: 'inicio-acceso', href: '#/collections/ajustes' }, icono('storefront'), 'La tienda'),
      h('a', { className: 'inicio-acceso', href: new URL('../', location.href).href, target: '_blank', rel: 'noopener' }, icono('open_in_new'), 'Ver la web'),
    );

    let contenido = null;
    if (datos) {
      const { muebles, pendientes, tienda, publicados, historias, commits } = datos;
      const visibles = muebles.filter((m) => m.publicado);
      const borradores = muebles.filter((m) => !m.publicado);
      const vendidos = visibles.filter((m) => m.disponibilidad === 'vendido');
      const reservados = visibles.filter((m) => m.disponibilidad === 'reservado');
      const enVenta = visibles.filter((m) => m.disponibilidad !== 'vendido');
      const ofertas = enVenta.filter((m) => m.precioAnterior && m.precio && m.precioAnterior > m.precio && (!m.ofertaHasta || m.ofertaHasta >= hoy));
      const caducan = ofertas.filter((m) => m.ofertaHasta && m.ofertaHasta <= fecha(7));
      const pocas = enVenta.filter((m) => m.unidades !== undefined && m.unidades > 0 && m.unidades <= 3);
      const ejemplos = muebles.filter((m) => m.carpeta.startsWith('ejemplo-')).length;

      const conFaltas = pendientes ? pendientes.muebles.filter((m) => m.faltas.some((f) => f.tipo !== 'idioma')).length : null;
      const sinTraducir = pendientes ? pendientes.muebles.filter((m) => m.faltas.some((f) => f.tipo === 'idioma')).length : null;
      const datosTienda = pendientes ? pendientes.ajustes.reduce((n, a) => n + a.marcas.filter((m) => !m.idioma).length, 0) : null;

      const ultimos = [...muebles].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).slice(0, 5);
      const enCola = enVenta.filter((m) => m.instagram && !publicados[m.carpeta]);
      const ultimosIg = Object.entries(publicados)
        .sort((a, b) => String(b[1]?.fecha).localeCompare(String(a[1]?.fecha)))
        .slice(0, 3)
        .map(([carpeta, d]) => ({ carpeta, ...d, nombre: muebles.find((m) => m.carpeta === carpeta)?.nombre || carpeta, historia: Boolean(historias[carpeta]) }));

      const aviso = tienda.aviso || {};
      const avisoActivo = aviso.activo && aviso.texto && !(aviso.hasta && String(aviso.hasta).slice(0, 10) < hoy);
      const especiales = (tienda.horarioEspecial || [])
        .map((e) => ({ ...e, desde: String(e.desde || '').slice(0, 10), hasta: String(e.hasta || e.desde || '').slice(0, 10) }))
        .filter((e) => e.desde && e.hasta >= hoy)
        .sort((a, b) => a.desde.localeCompare(b.desde))
        .slice(0, 4);

      contenido = h(
        Fragment,
        null,
        h(
          'div',
          { className: 'inicio-cifras' },
          h(Cifra, { icon: 'storefront', numero: enVenta.length, texto: 'en la web a la venta', detalle: ejemplos ? `${ejemplos} son de ejemplo` : null, tono: 'ok', enlace: '#/collections/productos' }),
          h(Cifra, { icon: 'edit_note', numero: borradores.length, texto: borradores.length === 1 ? 'borrador' : 'borradores', detalle: 'No salen en la web', enlace: '#/collections/productos' }),
          h(Cifra, { icon: 'sell', numero: ofertas.length, texto: ofertas.length === 1 ? 'en oferta' : 'en oferta', detalle: caducan.length ? `${caducan.length} ${caducan.length === 1 ? 'acaba' : 'acaban'} esta semana` : null, tono: caducan.length ? 'aviso' : 'marca', enlace: '#/pages/cambio-rapido' }),
          h(Cifra, { icon: 'bookmark', numero: reservados.length, texto: reservados.length === 1 ? 'reservado' : 'reservados', tono: 'info', enlace: '#/pages/cambio-rapido' }),
          h(Cifra, { icon: 'inventory_2', numero: pocas.length, texto: 'con pocas unidades', detalle: '3 o menos', tono: pocas.length ? 'aviso' : 'normal', enlace: '#/pages/cambio-rapido' }),
          h(Cifra, { icon: 'check_circle', numero: vendidos.length, texto: vendidos.length === 1 ? 'vendido' : 'vendidos', detalle: 'Siguen en la web como «Vendido»', tono: 'apagado', enlace: '#/pages/cambio-rapido' }),
        ),
        h(
          'div',
          { className: 'inicio-rejilla' },
          h(
            Bloque,
            { titulo: 'Por completar', icon: 'checklist', enlace: '#/pages/pendientes', textoEnlace: 'Abrir Pendientes' },
            pendientes
              ? h(
                  'ul',
                  { className: 'inicio-lista' },
                  h('li', null, h('strong', { className: conFaltas ? 'rojo' : 'verde' }, conFaltas), ` ${conFaltas === 1 ? 'mueble' : 'muebles'} sin foto, descripción, precio o medidas`),
                  h('li', null, h('strong', { className: sinTraducir ? 'ambar' : 'verde' }, sinTraducir), ` ${sinTraducir === 1 ? 'mueble' : 'muebles'} sin traducir del todo`),
                  h('li', null, h('strong', { className: datosTienda ? 'rojo' : 'verde' }, datosTienda), ` ${datosTienda === 1 ? 'dato' : 'datos'} de la tienda por rellenar (teléfono, NIF…)`),
                )
              : h('p', { className: 'inicio-vacio' }, 'No se ha podido revisar.'),
          ),
          h(
            Bloque,
            { titulo: 'Últimos muebles', icon: 'chair', enlace: '#/collections/productos' },
            ultimos.length
              ? h(
                  'ul',
                  { className: 'inicio-lista' },
                  ultimos.map((m) =>
                    h(
                      'li',
                      { key: m.carpeta },
                      h('a', { href: `#/collections/productos/entries/${m.carpeta}/index` }, m.nombre),
                      h('small', null, [m.publicado ? ESTADOS[m.disponibilidad] || m.disponibilidad : 'Borrador', fechaBonita(m.fecha)].filter(Boolean).join(' · ')),
                    ),
                  ),
                )
              : h('p', { className: 'inicio-vacio' }, 'Todavía no hay muebles.'),
          ),
          h(
            Bloque,
            { titulo: 'Instagram', icon: 'photo_camera' },
            h(
              'ul',
              { className: 'inicio-lista' },
              h('li', null, h('strong', null, Object.keys(publicados).length), ' publicados'),
              enCola.length
                ? h('li', null, h('strong', { className: 'ambar' }, enCola.length), ' en cola: ', enCola.map((m) => m.nombre).join(', '), h('small', null, 'Se publican solos unos minutos después de guardar (3 cada vez).'))
                : h('li', null, 'Nada en cola.'),
              ...ultimosIg.map((p) =>
                h(
                  'li',
                  { key: p.carpeta },
                  p.enlace ? h('a', { href: p.enlace, target: '_blank', rel: 'noopener' }, p.nombre) : p.nombre,
                  h('small', null, [fechaBonita(p.fecha), p.historia ? 'con historia' : ''].filter(Boolean).join(' · ')),
                ),
              ),
            ),
          ),
          h(
            Bloque,
            { titulo: 'Portada y horario', icon: 'event', enlace: '#/collections/ajustes/entries/tienda', textoEnlace: 'Cambiar' },
            h(
              'ul',
              { className: 'inicio-lista' },
              h('li', null, avisoActivo ? h(Fragment, null, h('strong', null, 'Aviso: '), aviso.texto, aviso.hasta ? h('small', null, `Hasta el ${fechaBonita(aviso.hasta)}`) : null) : 'Sin aviso en la portada.'),
              especiales.length
                ? especiales.map((e, i) =>
                    h(
                      'li',
                      { key: i },
                      h('strong', null, e.desde === e.hasta ? fechaBonita(e.desde) : `${fechaBonita(e.desde)} – ${fechaBonita(e.hasta)}`),
                      ` ${e.motivo || ''}`,
                      h('small', null, e.cerrado !== false || !(e.franjas || []).length ? 'Cerrado' : e.franjas.map((f) => `${f.abre}–${f.cierra}`).join(' y ')),
                    ),
                  )
                : h('li', null, 'No hay festivos ni vacaciones apuntados.', h('small', null, 'Se ponen en La tienda › Datos de la tienda › Horario especial.')),
            ),
          ),
          h(
            Bloque,
            { titulo: 'Últimos cambios', icon: 'history' },
            commits.length
              ? h(
                  'ul',
                  { className: 'inicio-lista' },
                  commits.filter((c) => !/^Merge (remote-tracking )?branch/.test(c.commit?.message || '')).slice(0, 6).map((c) =>
                    h(
                      'li',
                      { key: c.sha },
                      h('span', null, String(c.commit?.message || '').split('\n')[0].replace(/^Merge pull request #(\d+).*/, 'Mejoras de la web (nº $1)').replace(/^(Create|Update|Delete) /, (m) => ({ 'Create ': 'Nuevo: ', 'Update ': 'Cambio: ', 'Delete ': 'Borrado: ' })[m])),
                      h('small', null, [haceCuanto(c.commit?.author?.date), c.author?.login === 'github-actions[bot]' || /\[bot\]/.test(c.commit?.author?.name || '') ? 'automático' : c.commit?.author?.name].filter(Boolean).join(' · ')),
                    ),
                  ),
                  h('li', { className: 'inicio-nota' }, h('small', null, 'Los cambios tardan unos 3 minutos en verse en la web.')),
                )
              : h('p', { className: 'inicio-vacio' }, 'No se han podido leer.'),
          ),
        ),
      );
    }

    return h(
      'div',
      { className: 'rapido inicio' },
      h('h1', null, `${saludo} 👋`),
      h('p', { className: 'rapido__intro' }, `Hoy es ${fechaHoy}. Esto es lo que hay en la web ahora mismo.`),
      accesos,
      error ? h('p', { className: 'rapido__error' }, error) : null,
      !datos && !error ? h('p', { className: 'inicio-cargando' }, 'Leyendo la web…') : null,
      contenido,
    );
  }

  CMS.registerCustomPage({ id: 'inicio', label: 'Inicio', icon: 'home', component: Inicio });
})();
