/* Página "Inicio" del panel (#/pages/inicio): la primera pantalla al entrar.
   Botones grandes a lo más usado, cuántos muebles hay a la venta, los últimos muebles y
   lo que falta por completar. Si hay un aviso puesto o festivos cerca, también lo enseña.
   Es corta a propósito (la usa la madre de Pol). Solo lee, no cambia nada.
   Usa window.panelGitHub (estado-rapido.js) y window.panelPendientes (pendientes.js),
   así que tiene que abrirse con los dos cargados. Estilos: panel.css (.inicio-*). */
(() => {
  const { createElement: h, useEffect, useState, Fragment } = CMS.React;
  const ESTADOS = { disponible: 'Disponible', 'entrega-inmediata': 'Entrega inmediata', 'bajo-pedido': 'Bajo pedido', reservado: 'Reservado', vendido: 'Vendido' };

  // Fecha de hoy en Madrid, AAAA-MM-DD
  const fecha = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
  const fechaBonita = (f) => (f ? new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${f.slice(0, 10)}T12:00:00Z`)) : '');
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
    const [muebles, pendientes, aviso, horario] = await Promise.all([
      window.panelGitHub.cargarTodos(),
      window.panelPendientes ? window.panelPendientes.cargar().catch(() => null) : null,
      leerJson('src/data/aviso.json'),
      leerJson('src/data/horario.json'),
    ]);
    return { muebles, pendientes, aviso, horario };
  }

  function Acceso({ icon, titulo, detalle, enlace, principal, fuera }) {
    return h(
      'a',
      { className: `inicio-acceso${principal ? ' inicio-acceso--principal' : ''}`, href: enlace, ...(fuera ? { target: '_blank', rel: 'noopener' } : {}) },
      icono(icon),
      h('span', null, h('strong', null, titulo), h('small', null, detalle)),
    );
  }

  function Bloque({ titulo, icon, enlace, textoEnlace, children }) {
    return h(
      'section',
      { className: 'inicio-bloque' },
      h('header', null, h('h2', null, icono(icon), titulo), enlace ? h('a', { href: enlace }, textoEnlace) : null),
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

    let contenido = null;
    if (datos) {
      const { muebles, pendientes, aviso, horario } = datos;
      const enVenta = muebles.filter((m) => m.publicado && m.disponibilidad !== 'vendido').length;
      const borradores = muebles.filter((m) => !m.publicado).length;
      const ultimos = [...muebles].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).slice(0, 4);

      const conFaltas = pendientes ? pendientes.muebles.filter((m) => m.faltas.some((f) => f.tipo !== 'idioma')).length : null;
      const datosTienda = pendientes ? pendientes.ajustes.reduce((n, a) => n + a.marcas.filter((m) => !m.idioma).length, 0) : null;

      const avisoActivo = aviso.activo && aviso.texto && !(aviso.hasta && String(aviso.hasta).slice(0, 10) < hoy);
      const especiales = (horario.horarioEspecial || [])
        .map((e) => ({ ...e, desde: String(e.desde || '').slice(0, 10), hasta: String(e.hasta || e.desde || '').slice(0, 10) }))
        .filter((e) => e.desde && e.hasta >= hoy)
        .sort((a, b) => a.desde.localeCompare(b.desde))
        .slice(0, 3);

      contenido = h(
        Fragment,
        null,
        h(
          'p',
          { className: 'inicio-resumen' },
          'Hay ',
          h('strong', null, `${enVenta} ${enVenta === 1 ? 'mueble' : 'muebles'} a la venta`),
          ' en la web',
          borradores ? ` y ${borradores} sin publicar.` : '.',
        ),
        h(
          'div',
          { className: 'inicio-rejilla' },
          h(
            Bloque,
            { titulo: 'Últimos muebles', icon: 'chair', enlace: '#/collections/productos', textoEnlace: 'Ver todos' },
            ultimos.length
              ? h(
                  'ul',
                  { className: 'inicio-lista' },
                  ultimos.map((m) =>
                    h(
                      'li',
                      { key: m.carpeta },
                      h('a', { href: `#/collections/productos/entries/${m.carpeta}/index` }, m.nombre),
                      h('small', null, m.publicado ? ESTADOS[m.disponibilidad] || m.disponibilidad : 'Borrador'),
                    ),
                  ),
                )
              : h('p', { className: 'inicio-vacio' }, 'Todavía no hay muebles.'),
          ),
          h(
            Bloque,
            { titulo: 'Por completar', icon: 'checklist', enlace: '#/pages/pendientes', textoEnlace: 'Ver qué falta' },
            pendientes
              ? h(
                  'ul',
                  { className: 'inicio-lista' },
                  h('li', null, h('strong', { className: conFaltas ? 'rojo' : 'verde' }, conFaltas), ` ${conFaltas === 1 ? 'mueble' : 'muebles'} con algo sin rellenar`),
                  h('li', null, h('strong', { className: datosTienda ? 'rojo' : 'verde' }, datosTienda), ` ${datosTienda === 1 ? 'dato' : 'datos'} de la tienda`),
                )
              : h('p', { className: 'inicio-vacio' }, 'No se ha podido revisar.'),
          ),
          avisoActivo
            ? h(
                Bloque,
                { titulo: 'Aviso puesto en la portada', icon: 'campaign', enlace: '#/collections/ajustes/entries/aviso', textoEnlace: 'Cambiar' },
                h('ul', { className: 'inicio-lista' }, h('li', null, aviso.texto, aviso.hasta ? h('small', null, `Hasta el ${fechaBonita(String(aviso.hasta))}`) : null)),
              )
            : null,
          especiales.length
            ? h(
                Bloque,
                { titulo: 'Próximos festivos', icon: 'event', enlace: '#/collections/ajustes/entries/horario', textoEnlace: 'Cambiar' },
                h(
                  'ul',
                  { className: 'inicio-lista' },
                  especiales.map((e, i) =>
                    h(
                      'li',
                      { key: i },
                      h('strong', null, e.desde === e.hasta ? fechaBonita(e.desde) : `${fechaBonita(e.desde)} – ${fechaBonita(e.hasta)}`),
                      ` ${e.motivo || ''}`,
                      h('small', null, e.cerrado !== false || !(e.franjas || []).length ? 'Cerrado' : e.franjas.map((f) => `${f.abre}–${f.cierra}`).join(' y ')),
                    ),
                  ),
                ),
              )
            : null,
        ),
      );
    }

    return h(
      'div',
      { className: 'rapido inicio' },
      h('h1', null, `${saludo} 👋`),
      h('p', { className: 'rapido__intro' }, '¿Qué quieres hacer?'),
      h(
        'div',
        { className: 'inicio-accesos' },
        h(Acceso, { principal: true, icon: 'add', titulo: 'Añadir un mueble', detalle: 'Fotos, precio y listo', enlace: '#/collections/productos/new' }),
        h(Acceso, { icon: 'bolt', titulo: 'Vendido, reservado u oferta', detalle: 'Cambio rápido', enlace: '#/pages/cambio-rapido' }),
        h(Acceso, { icon: 'schedule', titulo: 'Horario y festivos', detalle: 'Cambiar horas o vacaciones', enlace: '#/collections/ajustes/entries/horario' }),
        h(Acceso, { icon: 'open_in_new', titulo: 'Ver la web', detalle: 'Como la ven los clientes', enlace: new URL('../', location.href).href, fuera: true }),
      ),
      error ? h('p', { className: 'rapido__error' }, error) : null,
      !datos && !error ? h('p', { className: 'inicio-cargando' }, 'Leyendo la web…') : null,
      contenido,
    );
  }

  CMS.registerCustomPage({ id: 'inicio', label: 'Inicio', icon: 'home', component: Inicio });
})();
