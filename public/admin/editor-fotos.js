/* Campo "foto" del panel: como el campo de imagen normal, pero con botones para
   girar y recortar la foto antes de guardarla. La foto editada se sube como una
   foto nueva (WebP, 2000 px como máximo) junto con el producto al pulsar Guardar.
   Se usa en config.yml con `widget: foto`. Estilos en panel.css (.foto-*). */
(() => {
  const { createElement: h, useEffect, useRef, useState } = CMS.React;
  const LADO_MAX = 2000;
  const PROPORCIONES = [
    { id: 'libre', texto: 'Libre', valor: 0 },
    { id: '4:3', texto: 'Horizontal 4:3', valor: 4 / 3 },
    { id: '3:2', texto: '3:2', valor: 3 / 2 },
    { id: '1:1', texto: 'Cuadrada', valor: 1 },
    { id: '3:4', texto: 'Vertical 3:4', valor: 3 / 4 },
  ];

  /** Dirección para mostrar la foto guardada en el campo */
  function urlDe(valor, getAsset) {
    if (!valor) return '';
    if (/^(blob:|data:|https?:)/.test(valor)) return valor;
    try {
      const a = getAsset?.(valor);
      if (a) return a.url || String(a);
    } catch {}
    return '';
  }

  async function cargarImagen(src) {
    const r = await fetch(src);
    if (!r.ok) throw new Error('No se pudo leer la foto');
    return createImageBitmap(await r.blob());
  }

  /** Lienzo con la foto girada `giro` grados (0, 90, 180, 270) */
  function girada(img, giro) {
    const c = document.createElement('canvas');
    const lado = giro % 180 !== 0;
    c.width = lado ? img.height : img.width;
    c.height = lado ? img.width : img.height;
    const x = c.getContext('2d');
    x.translate(c.width / 2, c.height / 2);
    x.rotate((giro * Math.PI) / 180);
    x.drawImage(img, -img.width / 2, -img.height / 2);
    return c;
  }

  /** Recorta (fracciones 0–1), reduce a LADO_MAX y devuelve un Blob WebP (o JPEG) */
  async function exportar(lienzo, rec) {
    const sx = Math.round(rec.x * lienzo.width), sy = Math.round(rec.y * lienzo.height);
    const sw = Math.max(1, Math.round(rec.w * lienzo.width)), sh = Math.max(1, Math.round(rec.h * lienzo.height));
    const escala = Math.min(1, LADO_MAX / Math.max(sw, sh));
    const c = document.createElement('canvas');
    c.width = Math.round(sw * escala);
    c.height = Math.round(sh * escala);
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(lienzo, sx, sy, sw, sh, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.85));
    if (blob && blob.type === 'image/webp') return blob;
    return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
  }

  const nombreNuevo = (valor, blob) => {
    const base = String(valor || 'foto').split('/').pop().replace(/\.[a-z0-9]+$/i, '').replace(/-editada(-\d+)?$/, '') || 'foto';
    return `${base}-editada.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
  };

  const encajar = (rec, prop, ancho, alto) => {
    // Ajusta el recuadro a la proporción elegida, centrado en el actual
    if (!prop) return rec;
    const cx = rec.x + rec.w / 2, cy = rec.y + rec.h / 2;
    let w = rec.w, hh = (rec.w * ancho) / prop / alto;
    if (hh > 1) { hh = 1; w = (prop * alto) / ancho; }
    if (w > 1) { w = 1; hh = ancho / prop / alto; }
    const x = Math.min(Math.max(cx - w / 2, 0), 1 - w), y = Math.min(Math.max(cy - hh / 2, 0), 1 - hh);
    return { x, y, w, h: hh };
  };

  /* ───────── Ventana de recorte ───────── */
  function Editor({ src, alGuardar, alCerrar }) {
    const [img, setImg] = useState(null);
    const [error, setError] = useState('');
    const [giro, setGiro] = useState(0);
    const [prop, setProp] = useState('libre');
    const [rec, setRec] = useState({ x: 0, y: 0, w: 1, h: 1 });
    const [ocupado, setOcupado] = useState(false);
    const [vista, setVista] = useState('');
    const lienzo = useRef(null);
    const marco = useRef(null);

    useEffect(() => {
      cargarImagen(src).then(setImg).catch(() => setError('No se ha podido abrir esta foto para editarla.'));
    }, [src]);

    useEffect(() => {
      if (!img) return;
      lienzo.current = girada(img, giro);
      setVista(lienzo.current.toDataURL('image/jpeg', 0.8));
      setRec(encajar({ x: 0, y: 0, w: 1, h: 1 }, PROPORCIONES.find((p) => p.id === prop).valor, lienzo.current.width, lienzo.current.height));
    }, [img, giro]);

    const cambiarProp = (id) => {
      setProp(id);
      const c = lienzo.current;
      if (c) setRec((r) => encajar(id === 'libre' ? r : { x: 0, y: 0, w: 1, h: 1 }, PROPORCIONES.find((p) => p.id === id).valor, c.width, c.height));
    };

    // Arrastrar el recuadro (mover) o una esquina (cambiar tamaño)
    const arrastrar = (modo) => (e) => {
      e.preventDefault();
      e.stopPropagation();
      const caja = marco.current.getBoundingClientRect();
      const inicio = { px: e.clientX, py: e.clientY, r: rec };
      const p = PROPORCIONES.find((q) => q.id === prop).valor;
      const c = lienzo.current;
      const mover = (ev) => {
        const dx = (ev.clientX - inicio.px) / caja.width, dy = (ev.clientY - inicio.py) / caja.height;
        let { x, y, w, h: hh } = inicio.r;
        if (modo === 'mover') {
          x = Math.min(Math.max(x + dx, 0), 1 - w);
          y = Math.min(Math.max(y + dy, 0), 1 - hh);
        } else {
          const izq = modo.includes('o'), arr = modo.includes('n');
          let nx = izq ? x + dx : x, ny = arr ? y + dy : y;
          let nw = izq ? w - dx : w + dx, nh = arr ? hh - dy : hh + dy;
          const min = 0.08;
          if (p) nh = (nw * c.width) / p / c.height;
          nw = Math.max(min, nw); nh = Math.max(min, nh);
          if (izq) nx = x + w - nw; if (arr) ny = y + hh - nh;
          if (nx < 0 || ny < 0 || nx + nw > 1 || ny + nh > 1) return; // no se sale de la foto
          x = nx; y = ny; w = nw; hh = nh;
        }
        setRec({ x, y, w, h: hh });
      };
      const soltar = () => {
        removeEventListener('pointermove', mover);
        removeEventListener('pointerup', soltar);
        removeEventListener('pointercancel', soltar);
      };
      addEventListener('pointermove', mover);
      addEventListener('pointerup', soltar);
      addEventListener('pointercancel', soltar); // en pantallas táctiles el gesto puede cortarse
    };

    const guardar = async () => {
      setOcupado(true);
      try {
        await alGuardar(await exportar(lienzo.current, rec));
      } catch (e) {
        setError('No se ha podido guardar la foto: ' + (e?.message || e));
        setOcupado(false);
      }
    };

    const pct = (n) => `${(n * 100).toFixed(3)}%`;
    return h(
      'div',
      { className: 'foto-editor', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Recortar y girar la foto' },
      h(
        'div',
        { className: 'foto-editor__caja' },
        h('h2', null, 'Recortar y girar'),
        error
          ? h('p', { className: 'foto-editor__error' }, error)
          : !vista
            ? h('p', null, 'Abriendo la foto…')
            : h(
                'div',
                { className: 'foto-editor__marco', ref: marco },
                h('img', { src: vista, alt: '', draggable: false }),
                h(
                  'div',
                  {
                    className: 'foto-editor__recorte',
                    style: { left: pct(rec.x), top: pct(rec.y), width: pct(rec.w), height: pct(rec.h) },
                    onPointerDown: arrastrar('mover'),
                  },
                  ['no', 'ne', 'so', 'se'].map((esq) => h('span', { key: esq, className: `foto-editor__asa foto-editor__asa--${esq}`, onPointerDown: arrastrar(esq) })),
                ),
              ),
        h(
          'div',
          { className: 'foto-editor__herramientas' },
          h('button', { type: 'button', onClick: () => setGiro((g) => (g + 270) % 360) }, '↺ Girar a la izquierda'),
          h('button', { type: 'button', onClick: () => setGiro((g) => (g + 90) % 360) }, '↻ Girar a la derecha'),
        ),
        h(
          'div',
          { className: 'foto-editor__proporciones', role: 'radiogroup', 'aria-label': 'Forma del recorte' },
          PROPORCIONES.map((p) =>
            h('button', { key: p.id, type: 'button', role: 'radio', 'aria-checked': prop === p.id, onClick: () => cambiarProp(p.id) }, p.texto),
          ),
        ),
        h('p', { className: 'foto-editor__ayuda' }, 'Arrastra el recuadro para moverlo y sus esquinas para cambiar el tamaño. En el catálogo las fotos se ven en horizontal 4:3.'),
        h(
          'div',
          { className: 'foto-editor__botones' },
          h('button', { type: 'button', onClick: alCerrar, disabled: ocupado }, 'Cancelar'),
          h('button', { type: 'button', className: 'principal', onClick: guardar, disabled: ocupado || !vista }, ocupado ? 'Guardando…' : 'Usar esta foto'),
        ),
      ),
    );
  }

  /* ───────── Campo ───────── */
  function CampoFoto(props) {
    const { value, onChange, getAsset, addFile, pickFile, forID } = props;
    const [editando, setEditando] = useState(false);
    const [ocupado, setOcupado] = useState('');
    const [error, setError] = useState('');
    const src = urlDe(value, getAsset);

    const elegir = async () => {
      setError('');
      const r = await pickFile({ kind: 'image' });
      if (r && !Array.isArray(r)) onChange(r.value);
    };
    const sustituir = async (blob) => {
      const nueva = await addFile(blob, { name: nombreNuevo(value, blob) });
      onChange(nueva);
    };
    const girarRapido = async () => {
      setOcupado('Girando…');
      setError('');
      try {
        const lienzo = girada(await cargarImagen(src), 90);
        await sustituir(await exportar(lienzo, { x: 0, y: 0, w: 1, h: 1 }));
      } catch (e) {
        setError('No se ha podido girar la foto.');
      }
      setOcupado('');
    };

    return h(
      'div',
      { className: 'foto-campo', id: forID },
      h(
        'div',
        { className: 'foto-campo__vista' },
        src ? h('img', { src, alt: '' }) : h('span', null, value ? 'Cargando…' : 'Sin foto'),
        ocupado ? h('span', { className: 'foto-campo__ocupado' }, ocupado) : null,
      ),
      h(
        'div',
        { className: 'foto-campo__botones' },
        h('button', { type: 'button', className: 'principal', onClick: elegir }, value ? 'Cambiar foto' : 'Elegir o subir foto'),
        src ? h('button', { type: 'button', onClick: () => setEditando(true) }, '✂ Recortar') : null,
        src ? h('button', { type: 'button', onClick: girarRapido, disabled: !!ocupado }, '↻ Girar') : null,
        value ? h('button', { type: 'button', className: 'quitar', onClick: () => onChange('') }, 'Quitar') : null,
      ),
      error ? h('p', { className: 'foto-campo__error' }, error) : null,
      editando
        ? h(Editor, {
            src,
            alCerrar: () => setEditando(false),
            alGuardar: async (blob) => {
              await sustituir(blob);
              setEditando(false);
            },
          })
        : null,
    );
  }

  function VistaFoto({ value, getAsset }) {
    const src = urlDe(value, getAsset);
    return src ? h('img', { src, alt: '', style: { maxWidth: '100%' } }) : null;
  }

  CMS.registerFieldType('foto', CampoFoto, VistaFoto);
})();
