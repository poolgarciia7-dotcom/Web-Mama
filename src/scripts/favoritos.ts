import { guardar, leer } from './almacen';

const CLAVE = 'favoritos';

export function leerFavoritos(): string[] {
  try {
    const v = JSON.parse(leer(CLAVE) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function guardarFavoritos(ids: string[]): void {
  guardar(CLAVE, JSON.stringify(ids));
  document.dispatchEvent(new CustomEvent('favoritos', { detail: ids }));
}

function pintar(ids: string[]) {
  const set = new Set(ids);
  document.querySelectorAll<HTMLButtonElement>('[data-fav]').forEach((b) => {
    const activo = set.has(b.dataset.fav!);
    b.setAttribute('aria-pressed', String(activo));
    b.setAttribute('aria-label', activo ? b.dataset.quitar! : b.dataset.anadir!);
    b.title = b.getAttribute('aria-label')!;
  });
  document.querySelectorAll<HTMLElement>('[data-fav-contador]').forEach((c) => {
    c.textContent = String(ids.length);
    c.hidden = ids.length === 0;
  });
}

/** Corazones de favoritos y contador de la cabecera. */
export function iniciarFavoritos(): void {
  pintar(leerFavoritos());
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-fav]');
    if (!b) return;
    e.preventDefault();
    const id = b.dataset.fav!;
    const ids = leerFavoritos();
    guardarFavoritos(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  });
  document.addEventListener('favoritos', (e) => pintar((e as CustomEvent<string[]>).detail));
}
