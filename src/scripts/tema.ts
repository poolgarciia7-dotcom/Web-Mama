/** Botón sol/luna de la cabecera: cambia entre modo claro y oscuro y lo recuerda en este dispositivo.
 *  Sin elección, la web sigue el ajuste del móvil u ordenador. El tema se aplica en <html data-tema>
 *  (un script en el <head> de Base.astro lo pone antes de pintar). */
const oscuroSistema = () => matchMedia('(prefers-color-scheme: dark)').matches;
const temaActual = () => document.documentElement.dataset.tema ?? (oscuroSistema() ? 'oscuro' : 'claro');

function pintar() {
  const oscuro = temaActual() === 'oscuro';
  document.querySelectorAll<HTMLButtonElement>('[data-tema-boton]').forEach((b) => {
    b.setAttribute('aria-pressed', String(oscuro));
    const texto = oscuro ? b.dataset.aClaro! : b.dataset.aOscuro!;
    b.setAttribute('aria-label', texto);
    b.title = texto;
  });
}

export function iniciarTema() {
  document.querySelectorAll<HTMLButtonElement>('[data-tema-boton]').forEach((b) =>
    b.addEventListener('click', () => {
      const nuevo = temaActual() === 'oscuro' ? 'claro' : 'oscuro';
      document.documentElement.dataset.tema = nuevo;
      try {
        localStorage.setItem('tema', nuevo);
      } catch {}
      pintar();
    }),
  );
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', pintar);
  pintar();
}
