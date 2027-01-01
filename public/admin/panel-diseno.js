// Aspecto del panel (tema oscuro, tarjetas, bloques del formulario de muebles).
// Solo añade marcas y algunos elementos de adorno al panel de Sveltia: no toca los datos.
// Si una actualización de Sveltia cambia su HTML, el panel sigue funcionando igual,
// solo pierde parte de este aspecto.
(() => {
  // ── Si el navegador guardó una hoja de estilos antigua, se pide la nueva ──
  const VERSION_CSS = '51';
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
  // Los bloques con extra: true quedan detrás del botón «Más opciones». Mismo orden que en config.yml.
  const PASOS = [
    { titulo: 'El mueble', icono: 'chair', campos: ['nombre', 'categoria', 'estancias', 'fotos'] },
    { titulo: 'Precio y medidas', icono: 'sell', campos: ['precio', 'medidas', 'disponibilidad'] },
    { titulo: 'Descripción', icono: 'edit_note', campos: ['body', 'notasIA'] },
    { titulo: 'Publicar', icono: 'visibility', campos: ['publicado'] },
    { titulo: 'Instagram', icono: 'photo_camera', campos: ['instagram', 'reel', 'textoInstagram'] },
    { titulo: 'Oferta y exposición', icono: 'percent', campos: ['precioAnterior', 'ofertaHasta', 'expuesto'], extra: true },
    { titulo: 'Materiales y entrega', icono: 'straighten', campos: ['material', 'plazoEntrega', 'colores', 'configurable', 'configuracion'], extra: true },
    { titulo: 'Dónde sale', icono: 'weekend', campos: ['destacado', 'fecha'], extra: true },
  ];
  const ANCHO = {
    precio: 'medio', medidas: 'medio',
    precioAnterior: 'medio', ofertaHasta: 'medio',
    material: 'medio', plazoEntrega: 'medio', configurable: 'medio', configuracion: 'medio',
    destacado: 'medio', fecha: 'medio',
  };

  // Botón que despliega lo menos usado («Más opciones» en la ficha, «Avanzado» en La tienda).
  // Lo desplegado lo decide panel.css con la clase «extras-abiertos» del contenedor.
  const crearDesplegable = (cont, titulo, detalle) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'desplegable';
    b.innerHTML = '<span class="desplegable__texto"><strong></strong><small></small></span><span class="material-symbols-outlined" aria-hidden="true">expand_more</span>';
    b.querySelector('strong').textContent = titulo;
    b.querySelector('small').textContent = detalle;
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => abrirDesplegable(cont, b, !cont.classList.contains('extras-abiertos')));
    return b;
  };
  const abrirDesplegable = (cont, b, abierto) => {
    cont.classList.toggle('extras-abiertos', abierto);
    b.setAttribute('aria-expanded', String(abierto));
    repasar();
  };

  const colocarPasos = () => {
    if (document.documentElement.dataset.coleccion !== 'productos') return;
    const cont = document.querySelector('#first-pane-body > .content');
    if (!cont) return;
    cont.classList.add('form-pasos');
    // Al pasar de un mueble a otro, la ficha vuelve a salir corta
    let mas = cont.querySelector(':scope > .desplegable');
    if (!mas) mas = crearDesplegable(cont, 'Más opciones', 'Oferta, materiales, colores…');
    if (cont.dataset.ficha !== location.hash) {
      cont.dataset.ficha = location.hash;
      abrirDesplegable(cont, mas, false);
    }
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
        c.toggleAttribute('data-extra', Boolean(paso.extra));
      });
      if (!titulo) {
        titulo = document.createElement('div');
        titulo.className = 'paso-titulo';
        titulo.dataset.paso = String(i);
        titulo.toggleAttribute('data-extra', Boolean(paso.extra));
        titulo.setAttribute('role', 'heading');
        titulo.setAttribute('aria-level', '3');
        titulo.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">${paso.icono}</span><span>${paso.extra ? '' : `${i + 1} · `}${paso.titulo}</span>`;
      }
      if (titulo.nextElementSibling !== campos[0]) cont.insertBefore(titulo, campos[0]);
      if (paso.extra && !PASOS[i - 1].extra && titulo.previousElementSibling !== mas) cont.insertBefore(mas, titulo);
      filas.push(campos);
    });
    // Si al guardar hay un error en un campo escondido, se despliega para que se vea
    if (!cont.classList.contains('extras-abiertos') && cont.querySelector('section.field[data-extra] [aria-invalid="true"]')) abrirDesplegable(cont, mas, true);
    // Esquinas redondeadas abajo en la última fila de cada bloque
    requestAnimationFrame(() => filas.forEach((campos) => {
      const ultimo = campos[campos.length - 1];
      const fila = campos.filter((c) => c.offsetTop === ultimo.offsetTop);
      campos.forEach((c, j) => {
        c.removeAttribute('data-esquina');
        c.toggleAttribute('data-fila-primera', c.offsetTop === campos[0].offsetTop);
        c.toggleAttribute('data-fila-final', fila.includes(c));
        // Bordes de fuera: solo el primero y el último de cada fila
        c.toggleAttribute('data-lado-izq', campos[j - 1]?.offsetTop !== c.offsetTop);
        c.toggleAttribute('data-lado-der', campos[j + 1]?.offsetTop !== c.offsetTop);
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
    return p === '' || Number.isNaN(n) ? 'Consultar' : `${n.toLocaleString('es-ES', { useGrouping: 'always', maximumFractionDigits: 2 })} €`;
  };
  const texto = (etiqueta, t) => { const e = document.createElement(etiqueta); e.textContent = t; return e; };
  // La miniatura de la lista la prepara Sveltia en el navegador, y en el iPhone a veces no lo consigue
  // (Safari no le deja guardarla) y no avisa. Si a los 3 s no está, se pone la foto tal cual está en GitHub.
  const ponerRespaldo = (fila, slug, foto) => {
    const celda = fila?.querySelector('.grid-cell.image');
    if (!celda) return;
    celda.querySelector('.foto-respaldo')?.remove();
    if (!slug || !foto) return;
    setTimeout(() => {
      if (!celda.isConnected || celda.querySelector('img')) return;
      const { REPO, RAMA, CARPETA } = window.panelGitHub;
      const img = document.createElement('img');
      img.className = 'foto-respaldo';
      img.alt = '';
      img.loading = 'lazy';
      img.onerror = () => img.remove(); // recién subida o sin conexión: hueco vacío, como antes
      img.src = `https://raw.githubusercontent.com/${REPO}/${RAMA}/${CARPETA}/${slug.replace(/\/index$/, '')}/${encodeURIComponent(foto.replace(/^\.\//, ''))}`;
      celda.append(img);
    }, 3000);
  };

  const pintarLista = () => {
    // Resultados del buscador: el nombre y la sección, no todos los datos del resumen separados por «¦»
    document.querySelectorAll('[role="row"] .grid-cell.title bdi').forEach((bdi) => {
      const fuente = bdi.textContent;
      if (!fuente.includes('¦') || bdi.closest('#entry-list') || bdi.dataset.fuente === fuente) return;
      bdi.dataset.fuente = fuente;
      const datos = fuente.split('¦').map((t) => t.trim());
      if (bdi.nextElementSibling?.className !== 'resultado-mueble') bdi.after(Object.assign(document.createElement('span'), { className: 'resultado-mueble' }));
      bdi.nextElementSibling.textContent = [datos[0], datos[1]].filter(Boolean).join(' · ');
      bdi.style.display = 'none';
      ponerRespaldo(bdi.closest('[role="row"]'), datos[6], datos[7]);
    });
    document.querySelectorAll('#entry-list [role="row"] .grid-cell.title bdi').forEach((bdi) => {
      const fuente = bdi.textContent;
      if (!fuente.includes('¦')) return;
      const celda = bdi.closest('.grid-cell');
      let tarjeta = celda.querySelector('.fila-producto');
      if (tarjeta?.dataset.fuente === fuente) return;
      const [nombre, seccion, material, precio, estado, publicado, slug, foto] = fuente.split('¦').map((s) => s.trim());
      tarjeta?.remove();
      tarjeta = document.createElement('div');
      tarjeta.className = 'fila-producto';
      tarjeta.dataset.fuente = fuente;
      const principal = document.createElement('div');
      principal.className = 'fila-producto__nombre';
      // En pantallas estrechas la columna de la sección no cabe y sale aquí, delante del material
      const detalle = texto('small', material);
      if (seccion) detalle.prepend(Object.assign(texto('span', material ? `${seccion} · ` : seccion), { className: 'fila-producto__seccion-corta' }));
      principal.append(texto('strong', nombre), detalle);
      const pill = texto('span', publicado === 'false' ? 'Borrador' : estado || '—');
      pill.className = `fila-producto__estado estado--${publicado === 'false' ? 'borrador' : CLASE_ESTADO[estado] || 'off'}`;
      tarjeta.append(principal, texto('span', seccion), texto('span', precioBonito(precio)), pill);
      tarjeta.children[1].className = 'fila-producto__seccion';
      tarjeta.children[2].className = 'fila-producto__precio';
      celda.classList.add('con-tarjeta');
      celda.querySelectorAll(':scope > .label').forEach((l) => { l.style.display = 'none'; });
      celda.append(tarjeta);
      ponerRespaldo(celda.closest('[role="row"]'), slug, foto);
    });
  };

  // ── La tienda: cada archivo como tarjeta con icono y explicación ──
  // Los que llevan true al final salen detrás del botón «Avanzado»
  const ARCHIVOS = {
    'Horario y festivos': ['schedule', 'Horas, festivos y vacaciones'],
    'Aviso en la portada': ['campaign', 'Rebajas, cerrado por vacaciones…'],
    'Teléfono y correo': ['call', 'Teléfono, WhatsApp y correo'],
    'Fotos de la tienda': ['photo_library', 'Las que salen en la portada'],
    'Textos, mapa y datos legales': ['storefront', 'Dirección, redes, opiniones, vídeo…', true],
    Servicios: ['local_shipping', 'Entrega, montaje…', true],
    'Cómo comprar': ['shopping_bag', 'Pasos y preguntas frecuentes', true],
    'Estancias (inspiración)': ['weekend', 'Salón, dormitorio…', true],
    'Muestrario de acabados': ['palette', 'Maderas, tejidos y colores', true],
    'Secciones del catálogo': ['category', 'Tipos de mueble', true],
  };
  const crearTarjeta = (etiqueta, nombre, [icono, detalle]) => {
    const t = document.createElement(etiqueta);
    t.className = 'tarjeta-archivo';
    t.innerHTML = '<span class="tarjeta-archivo__icono"><span class="material-symbols-outlined" aria-hidden="true"></span></span><span class="tarjeta-archivo__texto"><strong></strong><small></small></span><span class="material-symbols-outlined tarjeta-archivo__flecha" aria-hidden="true">chevron_right</span>';
    t.querySelector('.tarjeta-archivo__icono span').textContent = icono;
    t.querySelector('strong').textContent = nombre;
    t.querySelector('small').textContent = detalle;
    return t;
  };
  const pintarArchivos = () => {
    const rejilla = document.querySelector('[role="grid"][aria-label="Archivos"]');
    if (!rejilla) return;
    rejilla.querySelectorAll('[role="row"] .grid-cell.title').forEach((celda) => {
      const nombre = celda.querySelector('.truncated-text')?.textContent.trim();
      const datos = ARCHIVOS[nombre];
      if (!datos || celda.querySelector('.tarjeta-archivo')) return;
      rejilla.classList.add('rejilla-archivos');
      celda.closest('[role="row"]').toggleAttribute('data-extra', Boolean(datos[2]));
      celda.classList.add('con-tarjeta');
      celda.querySelectorAll(':scope > .label').forEach((l) => { l.style.display = 'none'; });
      celda.append(crearTarjeta('div', nombre, datos));
    });
    const primera = rejilla.querySelector('[role="row"][data-extra]');
    if (!primera || rejilla.querySelector('.desplegable')) return;
    primera.before(crearDesplegable(rejilla, 'Avanzado', 'Lo que casi nunca hay que tocar'));
    // La biblioteca de fotos de Sveltia ya no tiene icono arriba: se entra desde aquí
    const fotos = crearTarjeta('a', 'Todas las fotos subidas', ['perm_media', 'Ver, borrar o descargar']);
    fotos.href = '#/assets/-/all';
    fotos.classList.add('tarjeta-suelta');
    fotos.setAttribute('data-extra', '');
    primera.parentElement.append(fotos);
  };

  // ── Menú con nombres: sustituye a los iconos de Sveltia en la barra de arriba (abajo en el móvil) ──
  const MENU = [
    ['Inicio', 'home', '#/pages/inicio', /^#\/pages\/(inicio|pendientes)/],
    ['Muebles', 'chair', '#/collections/productos', /^#\/collections\/productos/],
    ['Cambio rápido', 'bolt', '#/pages/cambio-rapido', /^#\/pages\/cambio-rapido/],
    ['La tienda', 'storefront', '#/collections/ajustes', /^#\/(collections\/ajustes|assets)/],
    ['Cuenta', 'menu', '#/menu', /^#\/menu/], // solo en el móvil: en pantallas grandes la cuenta está arriba a la derecha
  ];
  const ponerMenu = () => {
    document.querySelectorAll('[role="toolbar"][aria-label="Global"]').forEach((barra) => {
      const iconos = barra.querySelector('[role="radiogroup"]');
      const sitio = iconos?.parentElement;
      if (!sitio) return;
      let menu = barra.querySelector('.menu-panel');
      if (!menu) {
        menu = document.createElement('nav');
        menu.className = 'menu-panel';
        menu.setAttribute('aria-label', 'Menú del panel');
        MENU.forEach(([nombre, icono, destino]) => {
          const a = document.createElement('a');
          a.href = destino;
          if (destino === '#/menu') a.className = 'solo-movil';
          a.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true"></span><span></span>';
          a.children[0].textContent = icono;
          a.children[1].textContent = nombre;
          menu.append(a);
        });
        sitio.before(menu);
        sitio.classList.add('iconos-sveltia');
      }
      MENU.forEach(([, , , aqui], i) => {
        const a = menu.children[i];
        const activo = aqui.test(location.hash);
        if (activo !== a.hasAttribute('aria-current')) activo ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
      });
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
      try { colocarPasos(); pintarLista(); pintarArchivos(); ponerMenu(); ponerBotonTema(); } catch (e) { console.warn('panel-diseno', e); }
    });
  };
  new MutationObserver(repasar).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  window.addEventListener('resize', repasar);
  window.addEventListener('hashchange', repasar);
})();
