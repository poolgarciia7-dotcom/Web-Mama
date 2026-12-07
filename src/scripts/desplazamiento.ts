/** Cabecera que se encoge al bajar y botón flotante para volver arriba. */
export function iniciarDesplazamiento(): void {
  const cabecera = document.querySelector<HTMLElement>('.cabecera');
  const arriba = document.querySelector<HTMLButtonElement>('[data-arriba]');
  let pendiente = false;
  const actualizar = () => {
    pendiente = false;
    const y = scrollY;
    cabecera?.classList.toggle('cabecera--compacta', y > 40);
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
