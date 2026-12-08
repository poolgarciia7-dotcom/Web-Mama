import { guardar, leer } from './almacen';

/** Muebles elegidos para comparar (hasta 3), guardados en este dispositivo. */
const CLAVE = 'comparar';
export const MAXIMO = 3;

export function leerComparar(): string[] {
  try {
    const v = JSON.parse(leer(CLAVE) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, MAXIMO) : [];
  } catch {
    return [];
  }
}

export function guardarComparar(ids: string[]): void {
  guardar(CLAVE, JSON.stringify(ids));
  document.dispatchEvent(new CustomEvent('comparar', { detail: ids }));
}

function pintar(ids: string[]) {
  const set = new Set(ids);
  document.querySelectorAll<HTMLButtonElement>('[data-comparar]').forEach((b) => {
    const activo = set.has(b.dataset.comparar!);
    b.setAttribute('aria-pressed', String(activo));
    b.title = activo ? b.dataset.quitar! : b.dataset.anadir!;
  });
  // Contador de la pestaña "Comparar" de la cabecera
  document.querySelectorAll<HTMLElement>('.pestanas [data-comparar-num]').forEach((n) => {
    n.textContent = String(ids.length);
    n.hidden = ids.length === 0;
  });
  const barra = document.querySelector<HTMLElement>('[data-barra-comparar]');
  if (barra) {
    barra.hidden = ids.length === 0 || document.body.dataset.pagina === 'comparar';
    barra.querySelectorAll('[data-comparar-num]').forEach((n) => (n.textContent = String(ids.length)));
  }
}

let avisoTimer = 0;
function avisar(texto: string) {
  const aviso = document.querySelector<HTMLElement>('[data-comparar-aviso]');
  if (!aviso) return;
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(avisoTimer);
  avisoTimer = window.setTimeout(() => (aviso.hidden = true), 3500);
}

/** Botones "Comparar" y barra flotante. */
export function iniciarComparar(): void {
  pintar(leerComparar());
  document.addEventListener('click', (e) => {
    const el = e.target as Element;
    if (el.closest('[data-comparar-vaciar]')) {
      guardarComparar([]);
      return;
    }
    const b = el.closest<HTMLButtonElement>('[data-comparar]');
    if (!b) return;
    e.preventDefault();
    const id = b.dataset.comparar!;
    const ids = leerComparar();
    if (ids.includes(id)) guardarComparar(ids.filter((x) => x !== id));
    else if (ids.length >= MAXIMO) avisar(b.dataset.maximo!);
    else guardarComparar([...ids, id]);
  });
  document.addEventListener('comparar', (e) => pintar((e as CustomEvent<string[]>).detail));
  addEventListener('storage', (e) => e.key === CLAVE && pintar(leerComparar()));
}
