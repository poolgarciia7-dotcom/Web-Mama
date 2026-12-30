/* Campos de fotos del panel: `widget: foto` (una) y `widget: fotos` (varias a la vez, con orden).
   Abren directamente las fotos del dispositivo y dejan girar y recortar antes de guardar.
   La foto editada se sube como una foto nueva (WebP, 2000 px como máximo) junto con lo demás
   al pulsar Guardar. Estilos en panel.css (.foto-* y .fotos-campo*). */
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

  /* «Mejorar foto»: aclara las fotos oscuras y les da algo de contraste. Solo cambia
     la luz de cada punto y conserva su tono; en las sombras el color sube menos que la luz,
     para que un mueble negro no salga azulado. No inventa ni borra nada. */
  function curvaMejora(datos) {
    const histo = new Uint32Array(256);
    let total = 0;
    for (let i = 0; i < datos.length; i += 4) {
      if (datos[i + 3] < 128) continue;
      histo[Math.round(0.2126 * datos[i] + 0.7152 * datos[i + 1] + 0.0722 * datos[i + 2])]++;
      total++;
    }
    if (!total) return null;
    const percentil = (p) => {
      let suma = 0;
      for (let v = 0; v < 256; v++) if ((suma += histo[v]) >= total * p) return v;
      return 255;
    };
    // Negro y blanco de verdad, sin pasarse para no quemar las luces ni tapar las sombras
    const negro = Math.min(percentil(0.005), 30);
    const blanco = Math.max(percentil(0.995), 170);
    const medio = Math.min(Math.max((percentil(0.5) - negro) / (blanco - negro), 0.02), 0.98);
    // Solo aclara: lleva el tono medio hacia 0,46, con un tope
    const gamma = medio < 0.46 ? Math.max(0.55, 1 + (Math.log(0.46) / Math.log(medio) - 1) * 0.75) : 1;
    return Uint8ClampedArray.from({ length: 256 }, (_, v) => 255 * Math.min(Math.max((v - negro) / (blanco - negro), 0), 1) ** gamma);
  }

  function mejorar(lienzo) {
    const x = lienzo.getContext('2d');
    // La curva se calcula con una copia pequeña: da lo mismo y va mucho más rápido en el iPad
    const mini = document.createElement('canvas');
    const e = Math.min(1, 400 / Math.max(lienzo.width, lienzo.height));
    mini.width = Math.max(1, Math.round(lienzo.width * e));
    mini.height = Math.max(1, Math.round(lienzo.height * e));
    const m = mini.getContext('2d');
    m.drawImage(lienzo, 0, 0, mini.width, mini.height);
    const curva = curvaMejora(m.getImageData(0, 0, mini.width, mini.height).data);
    if (!curva) return lienzo;
    const img = x.getImageData(0, 0, lienzo.width, lienzo.height);
    const d = img.data;
    // Cuánto sube el color para cada luz: como la luz, con un tope
    const color = Float32Array.from(curva, (v, luz) => Math.min(v / Math.max(luz, 1), 1.5));
    for (let i = 0; i < d.length; i += 4) {
      const luz = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      const n = Math.round(luz);
      d[i] = curva[n] + (d[i] - luz) * color[n];
      d[i + 1] = curva[n] + (d[i + 1] - luz) * color[n];
      d[i + 2] = curva[n] + (d[i + 2] - luz) * color[n];
    }
    x.putImageData(img, 0, 0);
    return lienzo;
  }

  const nombres = new Map(); // nombre de cada foto recién subida (hasta guardar, su dirección no lo dice)
  const nombreNuevo = (valor, blob) => {
    const base = String(nombres.get(valor) || valor || 'foto').split('/').pop().replace(/\.[a-z0-9]+$/i, '').replace(/-editada(-\d+)?$/, '') || 'foto';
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
    const [mejora, setMejora] = useState(false);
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
      if (mejora) mejorar(lienzo.current);
      setVista(lienzo.current.toDataURL('image/jpeg', 0.8));
    }, [img, giro, mejora]);

    useEffect(() => {
      if (!img) return;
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
      { className: 'foto-editor', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Editar la foto' },
      h(
        'div',
        { className: 'foto-editor__caja' },
        h('h2', null, 'Editar la foto'),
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
          h('button', { type: 'button', 'aria-pressed': mejora, disabled: !vista, onClick: () => setMejora((m) => !m) }, mejora ? '✓ Foto mejorada' : '✨ Mejorar foto'),
        ),
        h(
          'div',
          { className: 'foto-editor__proporciones', role: 'radiogroup', 'aria-label': 'Forma del recorte' },
          PROPORCIONES.map((p) =>
            h('button', { key: p.id, type: 'button', role: 'radio', 'aria-checked': prop === p.id, onClick: () => cambiarProp(p.id) }, p.texto),
          ),
        ),
        h('p', { className: 'foto-editor__ayuda' }, 'En el catálogo las fotos se ven en horizontal 4:3.'),
        h(
          'div',
          { className: 'foto-editor__botones' },
          h('button', { type: 'button', onClick: alCerrar, disabled: ocupado }, 'Cancelar'),
          h('button', { type: 'button', className: 'principal', onClick: guardar, disabled: ocupado || !vista }, ocupado ? 'Guardando…' : 'Usar esta foto'),
        ),
      ),
    );
  }

  /* ───────── Piezas comunes ───────── */
  // Abre directamente las fotos del dispositivo. Sin HEIC en la lista, el iPad las pasa solo a JPG.
  function BotonSubir({ varias, className, disabled, alElegir, children }) {
    const entrada = useRef(null);
    return h(
      CMS.React.Fragment,
      null,
      h('input', {
        ref: entrada,
        type: 'file',
        accept: 'image/jpeg,image/png,image/webp',
        multiple: Boolean(varias),
        hidden: true,
        onChange: (e) => {
          const archivos = [...e.target.files];
          e.target.value = ''; // para poder volver a elegir la misma
          if (archivos.length) alElegir(archivos);
        },
      }),
      h('button', { type: 'button', className, disabled, onClick: () => entrada.current.click() }, children),
    );
  }

  /** Añade una foto a lo que se está editando. Si no es una foto que la web pueda enseñar, falla. */
  async function anadirFoto(addFile, archivo, name = archivo.name) {
    if (!/^image\/(jpeg|png|webp)$/.test(archivo.type)) throw new Error('formato');
    (await createImageBitmap(archivo)).close(); // comprueba que se puede abrir
    const valor = await addFile(archivo, { name });
    nombres.set(valor, name);
    return valor;
  }

  const FALLO_SUBIR = 'No se ha podido añadir. Tiene que ser una foto (JPG, PNG o WebP) de menos de 30 MB.';
  const girarFoto = async (src) => exportar(girada(await cargarImagen(src), 90), { x: 0, y: 0, w: 1, h: 1 });
  const simbolo = (nombre) => h('span', { className: 'material-symbols-outlined', 'aria-hidden': 'true' }, nombre);

  /* ───────── Campo de una foto (widget: foto) ───────── */
  function CampoFoto(props) {
    const { value, onChange, getAsset, addFile, pickFile, forID } = props;
    const [editando, setEditando] = useState(false);
    const [ocupado, setOcupado] = useState('');
    const [error, setError] = useState('');
    const src = urlDe(value, getAsset);

    const intentar = async (texto, mensaje, tarea) => {
      setOcupado(texto);
      setError('');
      try {
        await tarea();
      } catch {
        setError(mensaje);
      }
      setOcupado('');
    };
    const subir = ([archivo]) => intentar('Añadiendo…', FALLO_SUBIR, async () => onChange(await anadirFoto(addFile, archivo)));
    const elegir = async () => {
      setError('');
      const r = await pickFile({ kind: 'image', allowURL: false });
      if (r && !Array.isArray(r)) onChange(r.value);
    };
    const sustituir = async (blob) => onChange(await anadirFoto(addFile, blob, nombreNuevo(value, blob)));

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
        h(BotonSubir, { className: 'principal', disabled: Boolean(ocupado), alElegir: subir }, value ? 'Cambiar foto' : 'Subir foto'),
        h('button', { type: 'button', onClick: elegir }, 'Usar una ya subida'),
        src ? h('button', { type: 'button', onClick: () => setEditando(true) }, '✂ Editar') : null,
        src ? h('button', { type: 'button', disabled: Boolean(ocupado), onClick: () => intentar('Girando…', 'No se ha podido girar la foto.', async () => sustituir(await girarFoto(src))) }, '↻ Girar') : null,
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

  /* ───────── Campo de varias fotos (widget: fotos) ─────────
     Guarda la lista de nombres, igual que antes. La primera es la portada.
     Con `biblioteca: true` en config.yml también deja elegir entre las ya subidas. */
  function CampoFotos(props) {
    const { value, field, onChange, getAsset, addFile, pickFile, forID } = props;
    const lista = (value?.toJS?.() ?? (Array.isArray(value) ? value : [])).filter((v) => typeof v === 'string' && v);
    const actual = useRef(lista); // lo último, aunque se suban fotos mientras se mueve otra
    actual.current = lista;
    const [editando, setEditando] = useState('');
    const [ocupado, setOcupado] = useState('');
    const [girando, setGirando] = useState('');
    const [error, setError] = useState('');
    const conBiblioteca = Boolean(field?.get?.('biblioteca'));

    const poner = (nueva) => {
      actual.current = nueva;
      onChange(nueva);
    };
    const subir = async (archivos) => {
      setError('');
      const malas = [];
      for (const [i, archivo] of archivos.entries()) {
        setOcupado(archivos.length > 1 ? `Añadiendo ${i + 1} de ${archivos.length}…` : 'Añadiendo…');
        try {
          const foto = await anadirFoto(addFile, archivo);
          if (!actual.current.includes(foto)) poner([...actual.current, foto]); // la misma dos veces, no
        } catch {
          malas.push(archivo.name);
        }
      }
      setOcupado('');
      if (malas.length) setError(`${malas.join(', ')}: ${FALLO_SUBIR}`);
    };
    const elegir = async () => {
      setError('');
      const r = await pickFile({ kind: 'image', multiple: true, allowURL: false });
      if (r) poner([...actual.current, ...[].concat(r).map((x) => x.value).filter((v) => !actual.current.includes(v))]);
    };
    const mover = (foto, destino) => {
      const nueva = actual.current.filter((f) => f !== foto);
      nueva.splice(destino, 0, foto);
      poner(nueva);
    };
    const sustituir = async (foto, blob) => {
      const nueva = await anadirFoto(addFile, blob, nombreNuevo(foto, blob));
      poner(actual.current.map((f) => (f === foto ? nueva : f)));
    };
    const girar = async (foto) => {
      setGirando(foto);
      setError('');
      try {
        await sustituir(foto, await girarFoto(urlDe(foto, getAsset)));
      } catch {
        setError('No se ha podido girar la foto.');
      }
      setGirando('');
    };

    return h(
      'div',
      { className: 'fotos-campo', id: forID },
      lista.length
        ? h(
            'ol',
            { className: 'fotos-campo__lista' },
            lista.map((foto, i) => {
              const src = urlDe(foto, getAsset);
              return h(
                'li',
                { key: foto },
                h(
                  'div',
                  { className: 'fotos-campo__vista' },
                  src ? h('img', { src, alt: `Foto ${i + 1}` }) : h('span', null, 'No se encuentra'),
                  i === 0
                    ? h('span', { className: 'fotos-campo__portada' }, 'Portada')
                    : h('button', { type: 'button', className: 'fotos-campo__portada', onClick: () => mover(foto, 0) }, 'Hacer portada'),
                  girando === foto ? h('span', { className: 'foto-campo__ocupado' }, 'Girando…') : null,
                ),
                h(
                  'div',
                  { className: 'fotos-campo__botones' },
                  h('button', { type: 'button', disabled: i === 0, 'aria-label': `Mover antes la foto ${i + 1}`, title: 'Mover antes', onClick: () => mover(foto, i - 1) }, simbolo('chevron_left')),
                  h('button', { type: 'button', disabled: i === lista.length - 1, 'aria-label': `Mover después la foto ${i + 1}`, title: 'Mover después', onClick: () => mover(foto, i + 1) }, simbolo('chevron_right')),
                  h('button', { type: 'button', disabled: !src, 'aria-label': `Editar la foto ${i + 1}: recortar o mejorar`, title: 'Recortar o mejorar', onClick: () => setEditando(foto) }, simbolo('tune')),
                  h('button', { type: 'button', disabled: !src || Boolean(girando), 'aria-label': `Girar la foto ${i + 1}`, title: 'Girar', onClick: () => girar(foto) }, simbolo('rotate_right')),
                  h('button', { type: 'button', 'aria-label': `Quitar la foto ${i + 1}`, title: 'Quitar', onClick: () => poner(actual.current.filter((f) => f !== foto)) }, simbolo('delete')),
                ),
              );
            }),
          )
        : null,
      h(
        'div',
        { className: 'fotos-campo__anadir' },
        h(BotonSubir, { varias: true, className: 'principal', disabled: Boolean(ocupado), alElegir: subir }, simbolo('add_photo_alternate'), ocupado || 'Añadir fotos'),
        conBiblioteca ? h('button', { type: 'button', onClick: elegir }, 'Usar una ya subida') : null,
      ),
      error ? h('p', { className: 'foto-campo__error', role: 'alert' }, error) : null,
      editando
        ? h(Editor, {
            src: urlDe(editando, getAsset),
            alCerrar: () => setEditando(''),
            alGuardar: async (blob) => {
              await sustituir(editando, blob);
              setEditando('');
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
  CMS.registerFieldType('fotos', CampoFotos);
})();
