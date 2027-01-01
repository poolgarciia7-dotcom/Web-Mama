/* Editor de muebles: la columna izquierda sirve para escribir (Español, Catalán, Inglés)
   y la derecha enseña siempre la vista previa, en el idioma elegido a la izquierda.
   Sveltia deja cambiar las dos columnas libremente; aquí se fija ese reparto:
   - si la derecha deja de ser la vista previa, vuelve a ella;
   - si la izquierda se pone en vista previa, vuelve a Español;
   - se ocultan las pestañas de la derecha y la pestaña "Vista previa" de la izquierda
     (las clases que usa panel.css). Solo en Productos, que es donde hay vista previa. */
(() => {
  const PREVIA = 'Vista previa';
  const botones = (panel) => [...panel.querySelectorAll('[role=radiogroup] [role=radio]')];
  const texto = (b) => b.textContent.trim();

  function ajustar() {
    if (document.documentElement.dataset.coleccion !== 'productos') return;
    const izq = document.querySelector('#first-pane-header')?.closest('[data-mode]');
    const der = document.querySelector('#second-pane-header')?.closest('[data-mode]');
    if (!izq) return;
    // Pantalla estrecha (móvil): una sola columna, se deja como está
    if (!der) {
      document.documentElement.classList.remove('editor-fijo');
      return;
    }
    document.documentElement.classList.add('editor-fijo');
    // Columnas al revés (vista previa a la izquierda): se intercambian
    if (izq.dataset.mode === 'preview' && der.dataset.mode !== 'preview') {
      document.querySelector('.swap-button')?.click();
      return;
    }
    if (der.dataset.mode !== 'preview') {
      botones(der).find((b) => texto(b) === PREVIA)?.click();
      return; // se vuelve a llamar con el cambio
    }
    if (izq.dataset.mode === 'preview') {
      const es = botones(izq).find((b) => texto(b) === 'Español') || botones(izq).find((b) => texto(b) !== PREVIA);
      es?.click();
      return;
    }
    botones(izq).forEach((b) => b.classList.toggle('pestana-previa', texto(b) === PREVIA));
  }

  let pendiente = false;
  new MutationObserver(() => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      ajustar();
    });
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-mode', 'data-locale', 'aria-checked', 'data-coleccion'] });

  /* Si la vista previa se queda en blanco (una pieza no ha llegado a cargar, sobre todo en el móvil),
     se dice y se ofrece recargar, en vez de dejar un hueco vacío. Se quita solo si al final aparece. */
  const ESPERA = 8000;
  let fallo = ''; // lo último que ha fallado, para poder verlo en una captura del móvil
  const apuntar = (e) => {
    if (!e) return;
    const lugar = String(e.stack || '').match(/[\w.-]+\.js[^\s/]*:\d+:\d+/)?.[0]; // archivo:línea:columna
    fallo = [e.message || e, e.cause?.message, lugar].filter(Boolean).join(' · ').slice(0, 240);
  };
  addEventListener('error', (e) => apuntar(e.error || e.message));
  addEventListener('unhandledrejection', (e) => apuntar(e.reason));
  const error = console.error;
  console.error = (...datos) => {
    apuntar(datos.find((d) => d instanceof Error) || String(datos[0]));
    error.apply(console, datos);
  };
  const vistos = new WeakMap(); // vista previa → desde cuándo está vacía
  setInterval(() => {
    const marco = document.querySelector('iframe.preview');
    const aviso = document.querySelector('.previa-vacia');
    if (!marco) return aviso?.remove();
    if (marco.contentDocument?.body?.childElementCount) {
      vistos.delete(marco);
      return aviso?.remove();
    }
    if (!vistos.has(marco)) vistos.set(marco, Date.now());
    if (aviso || Date.now() - vistos.get(marco) < ESPERA) return;
    const caja = document.createElement('div');
    caja.className = 'previa-vacia';
    caja.setAttribute('role', 'alert');
    const texto = document.createElement('p');
    texto.textContent = 'La vista previa no se ha cargado.';
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.textContent = 'Recargar el panel';
    boton.onclick = () => location.reload();
    const detalle = document.createElement('small');
    detalle.textContent = fallo;
    caja.append(texto, boton, detalle);
    marco.before(caja);
  }, 1000);
})();
