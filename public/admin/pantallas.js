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
})();
