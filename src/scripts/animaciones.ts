/** Aparición suave de bloques al hacer scroll (desactivada si se prefiere menos movimiento). */
export function iniciarAnimaciones(): void {
  const elementos = document.querySelectorAll<HTMLElement>('[data-aparecer]');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observador = new IntersectionObserver(
    (entradas) => {
      for (const en of entradas) {
        if (en.isIntersecting) {
          en.target.classList.add('visible');
          observador.unobserve(en.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  elementos.forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return; // lo que ya se ve no se anima
    el.classList.add('oculto');
    observador.observe(el);
  });
}
