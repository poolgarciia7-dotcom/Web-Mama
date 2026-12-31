/** Cabecera que se encoge al bajar y botón flotante para volver arriba. */
export function iniciarDesplazamiento(): void {
  const cabecera = document.querySelector<HTMLElement>('.cabecera');
  const arriba = document.querySelector<HTMLButtonElement>('[data-arriba]');
  let pendiente = false;
  let medir = () => {};
  // Altura real de la cabecera (cambia al encogerse y en móvil ocupa dos filas):
  // la barra pegajosa del catálogo se coloca justo debajo.
  if (cabecera) {
    // Lo que encoge se devuelve como margen: si la página cambiara de alto, el navegador la movería sola.
    let entera = 0;
    medir = () => {
      const alto = cabecera.offsetHeight;
      if (!cabecera.classList.contains('cabecera--compacta')) entera = Math.max(entera, alto);
      cabecera.style.marginBottom = entera > alto ? `${entera - alto}px` : '';
      document.documentElement.style.setProperty('--alto-cabecera', alto + 'px');
    };
    // Al girar el iPad o cambiar el ancho, la cabecera entera tiene otro alto
    let ancho = innerWidth;
    addEventListener('resize', () => {
      if (innerWidth === ancho) return;
      ancho = innerWidth;
      entera = 0;
      medir();
    });
    new ResizeObserver(() => medir()).observe(cabecera);
    medir();
  }
  const actualizar = () => {
    pendiente = false;
    const y = scrollY;
    // Encoge pasados 60 px y no vuelve a crecer hasta llegar casi arriba del todo
    if (y > 60) cabecera?.classList.add('cabecera--compacta');
    else if (y < 10) cabecera?.classList.remove('cabecera--compacta');
    medir();
    arriba?.classList.toggle('arriba--visible', y > innerHeight * 1.2);
  };
  addEventListener('scroll', () => {
    if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); }
  }, { passive: true });
  actualizar();
  arriba?.addEventListener('click', () => {
    const suave = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: suave ? 'smooth' : 'auto' });
    document.querySelector<HTMLElement>('.logo')?.focus({ preventScroll: true });
  });
}
