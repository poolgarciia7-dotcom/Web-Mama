/* Página "Cambio rápido" del panel (#/pages/cambio-rapido): una lista con todos
   los muebles para marcar Vendido / Reservado / Disponible, poner o quitar una
   oferta y publicar u ocultar con un clic, sin abrir cada ficha.
   Lee y guarda los productos directamente en GitHub con la misma llave con la que
   se ha entrado al panel. Solo toca estas líneas del principio de index.md:
   disponibilidad, precio, precioAnterior, ofertaHasta y publicado. Estilos en panel.css (.rapido-*). */
(() => {
  const { createElement: h, useEffect, useState, useMemo } = CMS.React;
  const REPO = 'poolgarciia7-dotcom/Web-Mama'; // igual que backend.repo en config.yml
  const RAMA = 'main';
  const CARPETA = 'src/content/productos';
  const API = 'https://api.github.com';

  const ESTADOS = [
    { valor: 'disponible', texto: 'Disponible en tienda' },
    { valor: 'entrega-inmediata', texto: 'Entrega inmediata' },
    { valor: 'bajo-pedido', texto: 'Bajo pedido' },
    { valor: 'reservado', texto: 'Reservado' },
    { valor: 'vendido', texto: 'Vendido' },
  ];

  /* ── Acceso a GitHub ── */
  function llave() {
    try {
      return JSON.parse(localStorage.getItem('sveltia-cms.user') || '{}').token || '';
    } catch {
      return '';
    }
  }
  // Las lecturas se guardan 30 s: así Inicio, Pendientes y Cambio rápido no piden lo mismo dos veces seguidas
  const cache = new Map();
  async function gh(ruta, opciones = {}) {
    const lectura = !opciones.method || opciones.method === 'GET';
    if (!lectura) cache.clear();
    else if (!opciones.fresco && cache.has(ruta) && Date.now() - cache.get(ruta).t < 30000) return cache.get(ruta).p;
    const p = ghSinCache(ruta, opciones);
    if (lectura) {
      cache.set(ruta, { t: Date.now(), p });
      p.catch(() => cache.delete(ruta));
    }
    return p;
  }
  async function ghSinCache(ruta, opciones = {}) {
    const { fresco, ...resto } = opciones;
    let r;
    try {
      r = await fetch(API + ruta, {
        cache: 'no-store', // el navegador guardaba las respuestas un minuto y salían datos viejos
        ...resto,
        headers: { Authorization: `Bearer ${llave()}`, Accept: 'application/vnd.github+json', ...(opciones.headers || {}) },
      });
    } catch {
      throw new Error('No hay conexión a internet. Prueba otra vez en un momento.');
    }
    if (!r.ok) {
      const e = new Error(MENSAJES[r.status] || (r.status >= 500 ? 'GitHub no responde ahora mismo. Prueba otra vez en unos minutos.' : `Algo ha fallado (error ${r.status}). Prueba otra vez.`));
      e.status = r.status;
      throw e;
    }
    return r.json();
  }
  const MENSAJES = {
    401: 'La sesión ha caducado. Cierra sesión y vuelve a entrar.',
    403: 'GitHub no deja hacerlo ahora. Espera unos minutos y, si sigue igual, vuelve a entrar.',
    404: 'Ya no está: puede que alguien lo haya borrado. Recarga la página.',
    409: 'Alguien ha cambiado este mueble a la vez. Recarga la página.',
    429: 'Demasiados cambios seguidos. Espera unos minutos.',
  };
  /** Texto de un archivo de la web, tal como está ahora mismo */
  const leerArchivo = async (ruta) => deBase64((await gh(`/repos/${REPO}/contents/${ruta}?ref=${RAMA}`, { fresco: true })).content);
  const deBase64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, '')), (c) => c.charCodeAt(0)));
  const aBase64 = (texto) => {
    const bytes = new TextEncoder().encode(texto);
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin);
  };

  /* ── Leer y cambiar el frontmatter (solo claves de primer nivel) ── */
  function partes(texto) {
    const m = texto.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    return m ? { cabeza: m[1], resto: texto.slice(m[0].length) } : null;
  }
  function leer(cabeza, clave) {
    const m = cabeza.match(new RegExp(`^${clave}:[ \\t]*(.*)$`, 'm'));
    if (!m) return undefined;
    return m[1].trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  function escribir(cabeza, clave, valor) {
    const re = new RegExp(`^${clave}:.*$`, 'm');
    if (valor === undefined || valor === null || valor === '') return cabeza.replace(new RegExp(`^${clave}:.*\\r?\\n?`, 'm'), '');
    const linea = `${clave}: ${valor}`;
    if (re.test(cabeza)) return cabeza.replace(re, linea);
    // Clave nueva: antes de los bloques de traducción (ca:, en:) si los hay
    const t = cabeza.search(/^(lang|ca|en):/m);
    return t >= 0 ? cabeza.slice(0, t) + linea + '\n' + cabeza.slice(t) : cabeza + '\n' + linea;
  }
  const numero = (v) => (v === undefined || v === '' || v === 'null' || Number.isNaN(Number(v)) ? undefined : Number(v));
  const euros = (n) => (n === undefined ? 'Consultar' : new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always', maximumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n));

  function aProducto(carpeta, archivo) {
    const texto = deBase64(archivo.content);
    const p = partes(texto);
    if (!p) return null;
    const c = p.cabeza;
    return {
      carpeta,
      ruta: archivo.path,
      sha: archivo.sha,
      texto,
      nombre: leer(c, 'nombre') || carpeta,
      categoria: leer(c, 'categoria') || '',
      disponibilidad: leer(c, 'disponibilidad') || 'disponible',
      precio: numero(leer(c, 'precio')),
      precioAnterior: numero(leer(c, 'precioAnterior')),
      ofertaHasta: (leer(c, 'ofertaHasta') || '').slice(0, 10),
      publicado: leer(c, 'publicado') !== 'false',
      fecha: leer(c, 'fecha') || '',
      unidades: numero(leer(c, 'unidades')),
      instagram: leer(c, 'instagram') === 'true',
      foto: c.match(/^fotos:[ \t]*\r?\n[ \t]*-[ \t]*(.+)$/m)?.[1].trim().replace(/^(['"])(.*)\1$/, '$2') || '',
    };
  }

  async function cargarTodos() {
    const lista = await gh(`/repos/${REPO}/contents/${CARPETA}?ref=${RAMA}`);
    const carpetas = lista.filter((x) => x.type === 'dir').map((x) => x.name);
    const res = [];
    // De 6 en 6 para no saturar
    for (let i = 0; i < carpetas.length; i += 6) {
      const tanda = await Promise.all(
        carpetas.slice(i, i + 6).map((c) =>
          gh(`/repos/${REPO}/contents/${CARPETA}/${c}/index.md?ref=${RAMA}`)
            .then((a) => aProducto(c, a))
            .catch(() => null),
        ),
      );
      res.push(...tanda.filter(Boolean));
    }
    return res.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  }

  async function guardar(prod, cambios, mensaje) {
    const p = partes(prod.texto);
    let cabeza = p.cabeza;
    for (const [k, v] of Object.entries(cambios)) cabeza = escribir(cabeza, k, v);
    const texto = `---\n${cabeza.replace(/\n+$/, '')}\n---${p.resto}`;
    const r = await gh(`/repos/${REPO}/contents/${prod.ruta}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: `${mensaje} "${prod.carpeta}" (cambio rápido desde el panel)`, content: aBase64(texto), sha: prod.sha, branch: RAMA }),
    });
    return aProducto(prod.carpeta, { ...r.content, content: aBase64(texto) });
  }

  /* ── Nombre de las secciones y miniaturas (las de la web, que pesan poco) ── */
  async function cargarExtras() {
    const [secciones, fotos] = await Promise.all([
      leerArchivo('src/data/secciones.json').then((t) => Object.fromEntries((JSON.parse(t).secciones || []).map((s) => [s.id, s.nombre]))).catch(() => ({})),
      fetch(new URL('../buscar.json', location.href)).then((r) => r.json()).then((l) => Object.fromEntries(l.map((p) => [p.i, p.f]))).catch(() => ({})),
    ]);
    return { secciones, fotos };
  }
  // Los borradores y los recién añadidos aún no están en la web: su foto sale de GitHub
  const fotoGitHub = (p) => (p.foto ? `https://raw.githubusercontent.com/${REPO}/${RAMA}/${CARPETA}/${p.carpeta}/${encodeURIComponent(p.foto.replace(/^\.\//, ''))}` : '');
  const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());

  function Miniatura({ prod, foto }) {
    const [src, setSrc] = useState(foto || fotoGitHub(prod));
    useEffect(() => setSrc(foto || fotoGitHub(prod)), [foto, prod.foto]);
    return h('span', { className: 'rapido-fila__foto' }, src ? h('img', { src, alt: '', loading: 'lazy', onError: () => setSrc(src === fotoGitHub(prod) ? '' : fotoGitHub(prod)) }) : h('span', { className: 'material-symbols-outlined', 'aria-hidden': 'true' }, 'chair'));
  }

  /* ── Página ── */
  function Fila({ prod, seccion, foto, alCambiar }) {
    const [ofertando, setOfertando] = useState(false);
    const [nuevoPrecio, setNuevoPrecio] = useState('');
    const [hasta, setHasta] = useState('');
    const [estado, setEstado] = useState('');
    const enOferta = prod.precioAnterior !== undefined && prod.precio !== undefined && prod.precioAnterior > prod.precio;

    const aplicar = async (cambios, mensaje) => {
      setEstado('Guardando…');
      try {
        await alCambiar(prod, cambios, mensaje);
        setEstado('✓ Guardado');
        setTimeout(() => setEstado(''), 2500);
      } catch (e) {
        setEstado('✗ ' + e.message);
      }
    };

    const ponerOferta = (e) => {
      e.preventDefault();
      const n = window.panelPrecio.aNumero(nuevoPrecio);
      if (!n) return setEstado('✗ Escribe el precio nuevo, por ejemplo 1.290');
      if (hasta && hasta < hoy()) return setEstado('✗ Esa fecha ya ha pasado');
      const anterior = enOferta ? prod.precioAnterior : prod.precio;
      if (anterior !== undefined && n >= anterior) return setEstado('✗ El precio de oferta tiene que ser más bajo');
      setOfertando(false);
      aplicar({ precio: n, precioAnterior: anterior, ofertaHasta: hasta || null }, 'Poner oferta en');
    };

    return h(
      'li',
      { className: 'rapido-fila' + (prod.publicado ? '' : ' rapido-fila--borrador') },
      h(Miniatura, { prod, foto }),
      h(
        'div',
        { className: 'rapido-fila__nombre' },
        h('a', { href: `#/collections/productos/entries/${prod.carpeta}/index` }, prod.nombre),
        h('small', null, [seccion || prod.categoria, prod.publicado ? null : 'Borrador'].filter(Boolean).join(' · ')),
      ),
      h(
        'div',
        { className: 'rapido-fila__precio' },
        enOferta ? h('s', null, euros(prod.precioAnterior)) : null,
        h('strong', { className: enOferta ? 'oferta' : '' }, euros(prod.precio)),
        enOferta && prod.ofertaHasta ? h('small', null, `hasta el ${prod.ofertaHasta.split('-').reverse().join('/')}`) : null,
      ),
      h(
        'div',
        { className: 'rapido-estados', role: 'radiogroup', 'aria-label': `Estado de ${prod.nombre}` },
        ESTADOS.map((s) =>
          h(
            'button',
            {
              key: s.valor,
              type: 'button',
              role: 'radio',
              'aria-checked': prod.disponibilidad === s.valor,
              className: `rapido-estado rapido-estado--${s.valor}`,
              onClick: () => prod.disponibilidad !== s.valor && aplicar({ disponibilidad: s.valor }, `Marcar como ${s.texto.toLowerCase()}`),
            },
            s.texto,
          ),
        ),
      ),
      h(
        'div',
        { className: 'rapido-fila__acciones' },
        ofertando
          ? h(
              'form',
              { className: 'rapido-oferta', noValidate: true, onSubmit: ponerOferta },
              h('input', { type: 'text', inputMode: 'decimal', autoComplete: 'off', placeholder: 'Nuevo precio', value: nuevoPrecio, autoFocus: true, onChange: (e) => setNuevoPrecio(e.target.value), 'aria-label': 'Precio de oferta en euros' }),
              h('label', { className: 'rapido-oferta__hasta' }, 'Hasta', h('input', { type: 'date', min: hoy(), value: hasta, onChange: (e) => setHasta(e.target.value), title: 'Opcional: último día de la oferta. Al día siguiente se quita sola.' })),
              h('button', { type: 'submit', className: 'principal' }, 'Aplicar'),
              h('button', { type: 'button', 'aria-label': 'Cancelar la oferta', onClick: () => { setOfertando(false); setEstado(''); } }, '✕'),
            )
          : enOferta
            ? h('button', { type: 'button', onClick: () => aplicar({ precio: prod.precioAnterior, precioAnterior: null, ofertaHasta: null }, 'Quitar oferta de') }, 'Quitar oferta')
            : h('button', { type: 'button', onClick: () => { setNuevoPrecio(''); setHasta(''); setEstado(''); setOfertando(true); }, disabled: prod.precio === undefined, title: prod.precio === undefined ? 'Pon antes un precio en la ficha' : '' }, '% Oferta'),
        h(
          'button',
          { type: 'button', onClick: () => aplicar({ publicado: prod.publicado ? 'false' : 'true' }, prod.publicado ? 'Pasar a borrador' : 'Publicar') },
          prod.publicado ? 'Ocultar' : 'Publicar',
        ),
      ),
      h('span', { className: 'rapido-fila__aviso', 'aria-live': 'polite' }, estado),
    );
  }

  function CambioRapido() {
    const [productos, setProductos] = useState(null);
    const [error, setError] = useState('');
    const [busca, setBusca] = useState('');
    const [filtro, setFiltro] = useState('todos');
    const [cambiado, setCambiado] = useState(false);
    const [extras, setExtras] = useState({ secciones: {}, fotos: {} });

    useEffect(() => {
      if (!llave()) return setError('Para usar el cambio rápido hay que entrar al panel con GitHub (no funciona en modo local).');
      cargarExtras().then(setExtras);
      cargarTodos().then(setProductos).catch((e) => setError('No se han podido cargar los muebles. ' + e.message));
    }, []);

    // Al salir de esta página, el panel se recarga para leer los cambios hechos aquí.
    useEffect(() => () => cambiado && setTimeout(() => location.reload(), 50), [cambiado]);

    const alCambiar = async (prod, cambios, mensaje) => {
      const nuevo = await guardar(prod, cambios, mensaje);
      setProductos((l) => l.map((p) => (p.carpeta === prod.carpeta ? nuevo : p)));
      setCambiado(true);
    };

    const visibles = useMemo(() => {
      if (!productos) return [];
      const q = busca.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      return productos.filter((p) => {
        if (filtro === 'borradores' && p.publicado) return false;
        if (filtro !== 'todos' && filtro !== 'borradores' && p.disponibilidad !== filtro) return false;
        return !q || `${p.nombre} ${extras.secciones[p.categoria] || p.categoria}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q);
      });
    }, [productos, busca, filtro, extras]);

    return h(
      'div',
      { className: 'rapido' },
      h('p', { className: 'rapido__intro' }, 'Se guarda al momento y sale en la web en 2 o 3 minutos.'),
      error ? h('p', { className: 'rapido__error' }, error) : null,
      !productos && !error ? h('p', null, 'Cargando los muebles…') : null,
      productos
        ? h(
            CMS.React.Fragment,
            null,
            h(
              'div',
              { className: 'rapido__barra' },
              h('input', { type: 'search', placeholder: 'Buscar por nombre o sección', value: busca, onChange: (e) => setBusca(e.target.value), 'aria-label': 'Buscar' }),
              h(
                'select',
                { value: filtro, onChange: (e) => setFiltro(e.target.value), 'aria-label': 'Mostrar' },
                h('option', { value: 'todos' }, `Todos (${productos.length})`),
                ESTADOS.map((s) => h('option', { key: s.valor, value: s.valor }, s.texto)),
                h('option', { value: 'borradores' }, 'Borradores'),
              ),
            ),
            visibles.length
              ? h('ul', { className: 'rapido__lista' }, visibles.map((p) => h(Fila, { key: p.carpeta, prod: p, seccion: extras.secciones[p.categoria], foto: extras.fotos[p.carpeta], alCambiar })))
              : h('p', null, 'No hay muebles que coincidan.'),
          )
        : null,
    );
  }

  // Lo comparten otras partes del panel (inicio.js, pendientes.js, protecciones.js)
  window.panelGitHub = { REPO, RAMA, CARPETA, llave, gh, deBase64, partes, leer, escribir, leerArchivo, cargarTodos };

  CMS.registerCustomPage({ id: 'cambio-rapido', label: 'Cambio rápido', icon: 'bolt', component: CambioRapido });
})();
