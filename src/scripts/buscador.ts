// Buscador de la cabecera: sugerencias al escribir, con un índice que se descarga al abrirlo.
interface Entrada { n: string; s: string; p: string; u: string; f: string; b: string }

const normalizar = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const MAXIMO = 6;

export function iniciarBuscador() {
  const caja = document.querySelector<HTMLElement>('[data-busca]');
  if (!caja) return;
  const boton = caja.querySelector<HTMLButtonElement>('.busca__abrir')!;
  const panel = caja.querySelector<HTMLElement>('.busca__panel')!;
  const form = caja.querySelector<HTMLFormElement>('form')!;
  const input = caja.querySelector<HTMLInputElement>('input')!;
  const lista = caja.querySelector<HTMLUListElement>('.busca__lista')!;
  const todos = caja.querySelector<HTMLAnchorElement>('.busca__todos')!;
  let indice: (Entrada & { bn: string })[] | null = null;
  let cargando: Promise<void> | null = null;
  let activo = -1;

  const cargar = () =>
    (cargando ??= fetch(caja.dataset.busca!)
      .then((r) => r.json())
      .then((datos: Entrada[]) => {
        indice = datos.map((d) => ({ ...d, bn: normalizar(d.b) }));
      })
      .catch(() => {
        cargando = null;
      }));

  const abrir = (si: boolean) => {
    panel.hidden = !si;
    boton.setAttribute('aria-expanded', String(si));
    if (si) {
      cargar();
      input.focus();
    }
  };

  const marcar = (i: number) => {
    const items = lista.querySelectorAll<HTMLElement>('[role=option]');
    activo = items.length ? (i + items.length) % items.length : -1;
    items.forEach((el, j) => el.setAttribute('aria-selected', String(j === activo)));
    input.setAttribute('aria-activedescendant', activo >= 0 ? `busca-op-${activo}` : '');
  };

  const pintar = async () => {
    const q = input.value.trim();
    const palabras = normalizar(q).split(/\s+/).filter(Boolean);
    lista.replaceChildren();
    activo = -1;
    todos.hidden = !q;
    todos.href = `${caja.dataset.catalogo}?q=${encodeURIComponent(q)}`;
    if (!palabras.length) {
      input.setAttribute('aria-expanded', 'false');
      return;
    }
    await cargar();
    if (input.value.trim() !== q || !indice) return;
    const encontrados = indice.filter((d) => palabras.every((p) => d.bn.includes(p)));
    for (const [i, d] of encontrados.slice(0, MAXIMO).entries()) {
      const li = document.createElement('li');
      li.id = `busca-op-${i}`;
      li.setAttribute('role', 'option');
      const a = document.createElement('a');
      a.href = d.u;
      a.tabIndex = -1;
      if (d.f) {
        const img = document.createElement('img');
        img.src = d.f;
        img.alt = '';
        img.width = img.height = 48;
        a.append(img);
      }
      const texto = document.createElement('span');
      const nombre = document.createElement('strong');
      nombre.textContent = d.n;
      const extra = document.createElement('small');
      extra.textContent = `${d.s} · ${d.p}`;
      texto.append(nombre, extra);
      a.append(texto);
      li.append(a);
      lista.append(li);
    }
    if (!encontrados.length) {
      const li = document.createElement('li');
      li.className = 'busca__nada';
      li.textContent = caja.dataset.nada ?? '';
      lista.append(li);
    }
    input.setAttribute('aria-expanded', String(encontrados.length > 0));
  };

  boton.addEventListener('click', () => abrir(panel.hasAttribute('hidden')));
  input.addEventListener('input', pintar);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      marcar(activo + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Enter' && activo >= 0) {
      e.preventDefault();
      lista.querySelectorAll<HTMLAnchorElement>('[role=option] a')[activo]?.click();
    } else if (e.key === 'Escape') {
      abrir(false);
      boton.focus();
    }
  });
  form.addEventListener('submit', (e) => {
    if (!input.value.trim()) e.preventDefault();
  });
  document.addEventListener('click', (e) => {
    if (!panel.hasAttribute('hidden') && !caja.contains(e.target as Node)) abrir(false);
  });
  // Atajo: "/" abre el buscador
  document.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(t.tagName) && !t.isContentEditable) {
      e.preventDefault();
      abrir(true);
    }
  });
}
