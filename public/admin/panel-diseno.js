// Aspecto del panel (tema oscuro, tarjetas, bloques del formulario de muebles).
// Solo añade marcas y algunos elementos de adorno al panel de Sveltia: no toca los datos.
// Si una actualización de Sveltia cambia su HTML, el panel sigue funcionando igual,
// solo pierde parte de este aspecto.
(() => {
  // ── Si el navegador guardó una hoja de estilos antigua, se pide la nueva ──
  const VERSION_CSS = '38';
  const comprobarCss = () => {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--panel-version').trim();
    if (v === VERSION_CSS || document.querySelector('link[data-panel-nuevo]')) return;
    const enlace = document.createElement('link');
    enlace.rel = 'stylesheet';
    enlace.href = `panel.css?v=${VERSION_CSS}-${Date.now()}`;
    enlace.dataset.panelNuevo = '';
    // La antigua se quita cuando llega la nueva (si no, sus reglas viejas se mezclan)
    enlace.addEventListener('load', () => {
      document.querySelectorAll('link[rel="stylesheet"][href*="panel.css"]:not([data-panel-nuevo])').forEach((l) => l.remove());
    });
    document.head.append(enlace);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', comprobarCss);
  else comprobarCss();

  // ── Tema oscuro por defecto (se cambia con el botón sol/luna de arriba) ──
  try {
    const clave = 'sveltia-cms.prefs';
    const prefs = JSON.parse(localStorage.getItem(clave) || '{}');
    if (!prefs.theme) localStorage.setItem(clave, JSON.stringify({ ...prefs, theme: 'dark' }));
  } catch {}

  // ── Formulario de muebles: bloques con título y campos en columnas ──
  const PASOS = [
    { titulo: 'Lo básico', icono: 'chair', campos: ['nombre', 'categoria', 'estancias', 'fotos'] },
    { titulo: 'Precio y disponibilidad', icono: 'sell', campos: ['precio', 'precioAnterior', 'ofertaHasta', 'disponibilidad', 'expuesto', 'ultimasUnidades', 'unidades'] },
    { titulo: 'Detalles del mueble', icono: 'straighten', campos: ['medidas', 'material', 'colores', 'plazoEntrega', 'configurable', 'configuracion'] },
    { titulo: 'Descripción', icono: 'edit_note', campos: ['notasIA', 'body'] },
    { titulo: 'Dónde se ve', icono: 'visibility', campos: ['publicado', 'destacado', 'fecha'] },
    { titulo: 'Instagram', icono: 'photo_camera', campos: ['instagram', 'textoInstagram'] },
  ];
  const ANCHO = {
    precio: 'tercio', precioAnterior: 'tercio', ofertaHasta: 'tercio',
    expuesto: 'tercio', ultimasUnidades: 'tercio', unidades: 'tercio',
    medidas: 'medio', material: 'medio',
    plazoEntrega: 'tercio', configurable: 'tercio', configuracion: 'tercio',
    publicado: 'medio', destacado: 'medio',
  };

  const colocarPasos = () => {
    if (document.documentElement.dataset.coleccion !== 'productos') return;
    const cont = document.querySelector('#first-pane-body > .content');
    if (!cont) return;
    cont.classList.add('form-pasos');
    const filas = [];
    PASOS.forEach((paso, i) => {
      const campos = paso.campos
        .map((c) => cont.querySelector(`:scope > section.field[data-key-path="${c}"]`))
        .filter(Boolean);
      let titulo = cont.querySelector(`:scope > .paso-titulo[data-paso="${i}"]`);
      if (!campos.length) { titulo?.remove(); return; }
      campos.forEach((c, j) => {
        c.dataset.paso = String(i);
        c.dataset.ancho = ANCHO[c.dataset.keyPath] || 'entero';
        c.toggleAttribute('data-paso-ultimo', j === campos.length - 1);
      });
      if (!titulo) {
        titulo = document.createElement('div');
        titulo.className = 'paso-titulo';
        titulo.dataset.paso = String(i);
        titulo.setAttribute('role', 'heading');
        titulo.setAttribute('aria-level', '3');
        titulo.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">${paso.icono}</span><span>${i + 1} · ${paso.titulo}</span>`;
      }
      if (titulo.nextElementSibling !== campos[0]) cont.insertBefore(titulo, campos[0]);
      filas.push(campos);
    });
    // Esquinas redondeadas abajo en la última fila de cada bloque
    requestAnimationFrame(() => filas.forEach((campos) => {
      const ultimo = campos[campos.length - 1];
      const fila = campos.filter((c) => c.offsetTop === ultimo.offsetTop);
      campos.forEach((c) => {
        c.removeAttribute('data-esquina');
        c.toggleAttribute('data-fila-primera', c.offsetTop === campos[0].offsetTop);
        c.toggleAttribute('data-fila-final', fila.includes(c));
      });
      if (!fila.length) return;
      fila[0].dataset.esquina = 'izq';
      const der = fila[fila.length - 1];
      der.dataset.esquina = der === fila[0] ? 'ambas' : 'der';
    }));
  };

  // ── Lista de productos: nombre, sección, precio y estado en columnas ──
  const CLASE_ESTADO = {
    'Disponible en tienda': 'ok', 'Entrega inmediata': 'ok', 'Bajo pedido': 'info',
    Reservado: 'warn', Vendido: 'off',
  };
  const precioBonito = (p) => {
    const n = Number(String(p).replace(',', '.'));
    return p === '' || Number.isNaN(n) ? 'Consultar' : `${n.toLocaleString('es-ES', { maximumFractionDigits: 2 })} €`;
  };
  const texto = (etiqueta, t) => { const e = document.createElement(etiqueta); e.textContent = t; return e; };
  const pintarLista = () => {
    document.querySelectorAll('#entry-list [role="row"] .grid-cell.title bdi').forEach((bdi) => {
      const fuente = bdi.textContent;
      if (!fuente.includes('¦')) return;
      const celda = bdi.closest('.grid-cell');
      let tarjeta = celda.querySelector('.fila-producto');
      if (tarjeta?.dataset.fuente === fuente) return;
      const [nombre, seccion, material, precio, estado, publicado] = fuente.split('¦').map((s) => s.trim());
      tarjeta?.remove();
      tarjeta = document.createElement('div');
      tarjeta.className = 'fila-producto';
      tarjeta.dataset.fuente = fuente;
      const principal = document.createElement('div');
      principal.className = 'fila-producto__nombre';
      principal.append(texto('strong', nombre), texto('small', [seccion, material].filter(Boolean).join(' · ')));
      const pill = texto('span', publicado === 'false' ? 'Borrador' : estado || '—');
      pill.className = `fila-producto__estado estado--${publicado === 'false' ? 'borrador' : CLASE_ESTADO[estado] || 'off'}`;
      tarjeta.append(principal, texto('span', seccion), texto('span', precioBonito(precio)), pill);
      tarjeta.children[1].className = 'fila-producto__seccion';
      tarjeta.children[2].className = 'fila-producto__precio';
      celda.classList.add('con-tarjeta');
      celda.querySelectorAll(':scope > .label').forEach((l) => { l.style.display = 'none'; });
      celda.append(tarjeta);
    });
  };

  // ── La tienda: cada archivo como tarjeta con icono y explicación ──
  const ARCHIVOS = {
    'Datos de la tienda': ['storefront', 'Contacto, horario, fotos y opiniones'],
    Servicios: ['local_shipping', 'Entrega, montaje…'],
    'Cómo comprar': ['shopping_bag', 'Pasos y preguntas frecuentes'],
    'Estancias (inspiración)': ['weekend', 'Salón, dormitorio…'],
    'Muestrario de acabados': ['palette', 'Maderas, tejidos y colores'],
    'Secciones del catálogo': ['category', 'Tipos de mueble'],
  };
  const pintarArchivos = () => {
    document.querySelectorAll('[role="grid"][aria-label="Archivos"] [role="row"] .grid-cell.title').forEach((celda) => {
      const nombre = celda.querySelector('.truncated-text')?.textContent.trim();
      const datos = ARCHIVOS[nombre];
      if (!datos || celda.querySelector('.tarjeta-archivo')) return;
      celda.closest('[role="grid"]').classList.add('rejilla-archivos');
      const t = document.createElement('div');
      t.className = 'tarjeta-archivo';
      t.innerHTML = '<span class="tarjeta-archivo__icono"><span class="material-symbols-outlined" aria-hidden="true"></span></span><span class="tarjeta-archivo__texto"><strong></strong><small></small></span><span class="material-symbols-outlined tarjeta-archivo__flecha" aria-hidden="true">chevron_right</span>';
      t.querySelector('.tarjeta-archivo__icono span').textContent = datos[0];
      t.querySelector('strong').textContent = nombre;
      t.querySelector('small').textContent = datos[1];
      celda.classList.add('con-tarjeta');
      celda.querySelectorAll(':scope > .label').forEach((l) => { l.style.display = 'none'; });
      celda.append(t);
    });
  };

  // ── Botón sol/luna en la barra de arriba para cambiar entre oscuro y claro ──
  // Sveltia pinta el tema según html[data-theme] y lo guarda en sus preferencias;
  // el botón hace lo mismo que Ajustes › Apariencia, sin tener que entrar allí.
  const temaActual = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  const pintarBotonTema = (boton) => {
    const claro = temaActual() === 'light';
    const texto = claro ? 'Modo oscuro' : 'Modo claro';
    const icono = claro ? 'dark_mode' : 'light_mode';
    if (boton.title === texto) return; // sin cambios (evita repintar en bucle)
    boton.querySelector('.icon').textContent = icono;
    boton.setAttribute('aria-label', texto);
    boton.title = texto;
  };
  const cambiarTema = () => {
    const nuevo = temaActual() === 'light' ? 'dark' : 'light';
    Object.assign(document.documentElement.dataset, { theme: nuevo, autoTheming: 'false' });
    try {
      const clave = 'sveltia-cms.prefs';
      const prefs = JSON.parse(localStorage.getItem(clave) || '{}');
      localStorage.setItem(clave, JSON.stringify({ ...prefs, theme: nuevo }));
    } catch {}
  };
  const ponerBotonTema = () => {
    // La barra tiene dos grupos de botones: el botón va en el de la derecha, antes del menú de la cuenta
    const grupos = document.querySelectorAll('[role="toolbar"][aria-label="Global"] .buttons');
    const barra = grupos[grupos.length - 1];
    if (!barra || grupos.length < 2) return;
    let boton = document.querySelector('.boton-tema');
    if (boton && boton.parentElement !== barra) { boton.remove(); boton = null; }
    if (!boton) {
      const menus = barra.querySelectorAll('button.menu-button');
      const cuenta = menus[menus.length - 1]?.closest('.buttons > *') || null;
      boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'sui button ghost medium iconic boton-tema';
      boton.innerHTML = '<span class="sui icon material-symbols-outlined" aria-hidden="true"></span>';
      boton.addEventListener('click', () => { cambiarTema(); pintarBotonTema(boton); });
      barra.insertBefore(boton, cuenta);
    }
    pintarBotonTema(boton);
  };
  new MutationObserver(() => document.querySelectorAll('.boton-tema').forEach(pintarBotonTema))
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  let pendiente = false;
  const repasar = () => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      try { colocarPasos(); pintarLista(); pintarArchivos(); ponerBotonTema(); } catch (e) { console.warn('panel-diseno', e); }
    });
  };
  new MutationObserver(repasar).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  window.addEventListener('resize', repasar);
  window.addEventListener('hashchange', repasar);
})();
