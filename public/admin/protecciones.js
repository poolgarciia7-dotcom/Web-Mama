/* Protecciones del panel: lo que evita que un dato mal puesto estropee la web.
   1. Antes de guardar (evento preSave de Sveltia): no deja quitar una sección con muebles,
      ni festivos u horas que acaban antes de empezar, y vacía las traducciones viejas del aviso.
   2. Esconde del menú de los tres puntos lo que no hace falta y es fácil tocar sin querer.
   3. «Duplicar» copia también las fotos (el de Sveltia no), quita la marca de Instagram y
      deja la copia como borrador.
   La tecla Esc no cierra la ficha por la preferencia closeWithEscape, que se pone en index.html.
   Usa window.panelGitHub (estado-rapido.js). */
(() => {
  /* ── 1. Antes de guardar ── */
  const leerJson = async (ruta) => {
    const { leerArchivo } = window.panelGitHub;
    return JSON.parse(await leerArchivo(ruta));
  };
  const dia = (v) => String(v ?? '').slice(0, 10);
  const alReves = (franjas) => (franjas || []).find((f) => f?.abre && f?.cierra && f.cierra <= f.abre);

  async function revisarSecciones(datos) {
    const ids = (datos.secciones || []).map((s) => s?.id).filter(Boolean);
    if (!ids.length) throw new Error('Tiene que quedar al menos una sección.');
    const repetida = ids.find((id, i) => ids.indexOf(id) !== i);
    if (repetida) throw new Error(`Hay dos secciones con el código «${repetida}».`);
    const antes = (await leerJson('src/data/secciones.json')).secciones || [];
    const quitadas = antes.filter((s) => !ids.includes(s.id));
    if (!quitadas.length) return;
    const muebles = await window.panelGitHub.cargarTodos();
    for (const s of quitadas) {
      const n = muebles.filter((m) => m.categoria === s.id).length;
      if (n) throw new Error(`No se puede quitar «${s.nombre}» ni cambiar su código: tiene ${n} ${n === 1 ? 'mueble' : 'muebles'}. Pásalos antes a otra sección.`);
    }
  }

  function revisarHorario(datos) {
    for (const d of datos.horarioEspecial || []) {
      if (d?.hasta && dia(d.hasta) < dia(d.desde)) throw new Error(`«${d.motivo || 'Un festivo'}» acaba antes de empezar. Revisa las fechas.`);
      const f = alReves(d?.franjas);
      if (f) throw new Error(`«${d.motivo || 'Un festivo'}»: cierra (${f.cierra}) antes de abrir (${f.abre}).`);
    }
    for (const g of datos.horario || []) {
      const f = alReves(g?.franjas);
      if (f) throw new Error(`Horario de siempre: cierra (${f.cierra}) antes de abrir (${f.abre}).`);
    }
  }

  // Aviso nuevo en castellano con las traducciones del anterior: se vacían, y así
  // en catalán e inglés sale el aviso nuevo en castellano hasta que se traduzca.
  async function revisarAviso(entrada) {
    let antes;
    try {
      antes = await leerJson('src/data/aviso.json');
    } catch {
      return undefined;
    }
    if ((entrada.getIn(['data', 'texto']) || '') === (antes.texto || '')) return undefined;
    let nueva = entrada;
    for (const l of ['ca', 'en']) {
      const ruta = ['i18n', l, 'data', 'texto'];
      const t = entrada.getIn(ruta);
      if (t && t === antes[l]?.texto) nueva = nueva.setIn(ruta, '');
    }
    return nueva === entrada ? undefined : nueva;
  }

  CMS.registerEventListener({
    name: 'preSave',
    handler: async ({ entry }) => {
      const ruta = String(entry.get('path') || '');
      const datos = entry.get('data').toJS();
      if (ruta.endsWith('data/secciones.json')) await revisarSecciones(datos);
      if (ruta.endsWith('data/horario.json')) revisarHorario(datos);
      if (ruta.endsWith('data/aviso.json')) return revisarAviso(entry);
      return undefined;
    },
  });

  /* ── 2. Menú de los tres puntos ── */
  const SOBRAN = ['Borrar todo', 'Editar el slug', 'Restaurar los valores predeterminados'];
  const limpiarMenu = () => {
    document.querySelectorAll('[role="menuitem"]:not([data-sobra])').forEach((m) => {
      const sobra = SOBRAN.some((t) => m.textContent.trim().endsWith(t));
      if (sobra) m.dataset.sobra = 'si';
    });
  };

  /* ── 3. Duplicar con fotos ── */
  const slugDe = (nombre) => nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());

  // Quita una clave con todo lo que cuelga de ella (textos de varias líneas incluidos)
  const quitar = (cabeza, clave, sangria = '') => {
    const lineas = cabeza.split('\n');
    const i = lineas.findIndex((l) => l.startsWith(`${sangria}${clave}:`));
    if (i < 0) return cabeza;
    let j = i + 1;
    while (j < lineas.length && (lineas[j].startsWith(`${sangria} `) || !lineas[j].trim())) j++;
    lineas.splice(i, j - i);
    return lineas.join('\n');
  };
  function textoCopia(texto, nombre) {
    const { partes, escribir } = window.panelGitHub;
    const p = partes(texto);
    let c = p.cabeza.replace(/\r\n/g, '\n').split('\n').filter((l) => !l.startsWith('#')).join('\n');
    // Las traducciones del nombre y el texto propio de Instagram son del mueble de antes
    c = c.replace(/^(ca|en):\n(?:[ \t]+.*(?:\n|$))*/gm, (b) => quitar(b, 'nombre', '  '));
    c = quitar(quitar(c, 'textoInstagram'), 'nombre');
    c = `nombre: ${JSON.stringify(nombre)}\n${c}`;
    for (const [k, v] of Object.entries({ publicado: 'false', instagram: 'false', reel: 'false', fecha: hoy() })) c = escribir(c, k, v);
    return `---\n${c.replace(/\n+$/, '')}\n---${p.resto}`;
  }

  async function duplicar(carpeta, nombre) {
    const { gh, leerArchivo, REPO, RAMA, CARPETA } = window.panelGitHub;
    const enviar = (ruta, method, cuerpo) => gh(`/repos/${REPO}/git/${ruta}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
    const [archivos, texto, carpetas] = await Promise.all([
      gh(`/repos/${REPO}/contents/${CARPETA}/${carpeta}?ref=${RAMA}`),
      leerArchivo(`${CARPETA}/${carpeta}/index.md`),
      gh(`/repos/${REPO}/contents/${CARPETA}?ref=${RAMA}`),
    ]);
    const usadas = new Set(carpetas.map((c) => c.name));
    const base = slugDe(nombre) || 'mueble';
    let nueva = base;
    for (let i = 1; usadas.has(nueva); i++) nueva = `${base}-${i}`;
    // Un solo cambio con todo. Las fotos no se vuelven a subir: se apunta a las que ya hay
    const tree = archivos
      .filter((a) => a.type === 'file' && a.name !== 'index.md')
      .map((a) => ({ path: `${CARPETA}/${nueva}/${a.name}`, mode: '100644', type: 'blob', sha: a.sha }));
    tree.push({ path: `${CARPETA}/${nueva}/index.md`, mode: '100644', type: 'blob', content: textoCopia(texto, nombre) });
    // Si alguien guarda justo a la vez, se repite sobre lo último
    for (let intento = 0; ; intento++) {
      const { object } = await gh(`/repos/${REPO}/git/ref/heads/${RAMA}`, { fresco: true });
      const { tree: raiz } = await gh(`/repos/${REPO}/git/commits/${object.sha}`);
      const arbol = await enviar('trees', 'POST', { base_tree: raiz.sha, tree });
      const cambio = await enviar('commits', 'POST', { message: `Duplicar productos "${carpeta}" como "${nueva}" (desde el panel)`, tree: arbol.sha, parents: [object.sha] });
      try {
        await enviar(`refs/heads/${RAMA}`, 'PATCH', { sha: cambio.sha });
        return nueva;
      } catch (e) {
        if (intento >= 2 || ![409, 422].includes(e.status)) throw e;
      }
    }
  }

  function preguntar(carpeta) {
    const sinGuardar = [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Guardar' && !b.disabled);
    const d = document.createElement('dialog');
    d.className = 'panel-dialogo';
    d.innerHTML = `<form>
      <h2>Duplicar mueble</h2>
      <p>Se copia todo, también las fotos. Queda como borrador.</p>
      ${sinGuardar ? '<p class="panel-dialogo__aviso">Lo que no has guardado en este mueble no se copiará.</p>' : ''}
      <label>Nombre del mueble nuevo<input type="text" required autocomplete="off"></label>
      <p class="panel-dialogo__error" role="alert" hidden></p>
      <div><button type="button">Cancelar</button><button type="submit" class="principal">Duplicar</button></div>
    </form>`;
    const [cancelar, aceptar] = d.querySelectorAll('button');
    const error = d.querySelector('[role=alert]');
    let ocupado = false;
    cancelar.addEventListener('click', () => d.close());
    d.addEventListener('cancel', (e) => ocupado && e.preventDefault());
    d.addEventListener('close', () => d.remove());
    d.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const nombre = d.querySelector('input').value.trim();
      if (!nombre || ocupado) return;
      ocupado = cancelar.disabled = aceptar.disabled = true;
      aceptar.textContent = 'Duplicando…';
      error.hidden = true;
      try {
        const nueva = await duplicar(carpeta, nombre);
        // Se recarga para que el panel lea el mueble nuevo
        location.hash = `#/collections/productos/entries/${nueva}/index`;
        location.reload();
      } catch (err) {
        ocupado = cancelar.disabled = aceptar.disabled = false;
        aceptar.textContent = 'Duplicar';
        error.textContent = `No se ha podido duplicar. ${err.message}`;
        error.hidden = false;
      }
    });
    document.body.append(d);
    d.showModal();
  }

  // El botón es el de siempre; solo cambia lo que hace
  addEventListener('click', (e) => {
    const boton = e.target.closest?.('[role="menuitem"]');
    const carpeta = location.hash.match(/^#\/collections\/productos\/entries\/([^/]+)\/index/)?.[1];
    if (!boton || !carpeta || !/Duplicar$/.test(boton.textContent.trim()) || !window.panelGitHub?.llave()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    document.querySelector('button[aria-label="Mostrar las opciones del editor"][aria-expanded="true"]')?.click(); // cierra el menú
    preguntar(decodeURIComponent(carpeta));
  }, true);

  /* ── Al borrar fotos desde la biblioteca, se avisa de lo que pasa ── */
  const avisarBorrado = () => {
    if (!location.hash.startsWith('#/assets')) return;
    document.querySelectorAll('[role="alertdialog"], [role="dialog"], dialog[open]').forEach((d) => {
      if (d.querySelector('.aviso-borrar') || !/[Ee]liminar/.test(d.textContent)) return;
      const sitio = d.querySelector('.body, main, [class*="body"]') || d;
      const p = document.createElement('p');
      p.className = 'aviso-borrar';
      p.textContent = 'Si la web usa esta foto, dejará de salir.';
      sitio.append(p);
    });
  };

  // Sveltia dice «Inténtalo de nuevo más tarde» también cuando lo que hay que hacer es corregir algo
  const explicarError = () => {
    document.querySelectorAll('[role="alertdialog"] .error').forEach((e) => {
      const frase = [...e.parentElement.childNodes].find((n) => n.nodeType === 3 && n.data.includes('Inténtalo de nuevo más tarde'));
      if (frase) frase.data = 'No se ha guardado.';
    });
  };

  let pendiente = false;
  new MutationObserver(() => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      limpiarMenu();
      avisarBorrado();
      explicarError();
    });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
