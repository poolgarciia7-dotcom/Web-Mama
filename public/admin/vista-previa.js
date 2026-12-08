/* Vista previa de un producto en el panel: imita la tarjeta del catálogo y la
   ficha del producto de la web, y se actualiza mientras se escribe.
   Es una aproximación: la web real se genera con src/pages/[...lang]/catalogo/[slug].astro. */
(() => {
  const { createElement: h, useEffect, useState } = CMS.React;
  const DIAS_NOVEDAD = 45; // igual que diasNovedad en src/config/tienda.ts
  const ESTADOS = {
    disponible: { texto: 'Disponible en tienda', clase: 'ok' },
    'entrega-inmediata': { texto: 'Entrega inmediata', clase: 'ok' },
    'bajo-pedido': { texto: 'Bajo pedido', clase: 'info' },
    reservado: { texto: 'Reservado', clase: 'warn' },
    vendido: { texto: 'Vendido', clase: 'off' },
  };

  const numero = (v) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? undefined : Number(v));
  const precioTexto = (n) =>
    n === undefined
      ? 'Consultar precio'
      : new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);

  /** Mismas reglas que etiquetasProducto() en src/lib/util.ts */
  function etiquetas(d) {
    const estado = d.disponibilidad || 'disponible';
    if (estado === 'vendido') return [{ texto: 'Vendido', clase: 'off' }];
    const res = [];
    if (d.precioAnterior !== undefined && d.precio !== undefined && d.precioAnterior > d.precio) res.push({ texto: 'Oferta', clase: 'oferta' });
    if (d.ultimasUnidades) res.push({ texto: 'Últimas unidades', clase: 'warn' });
    const fecha = d.fecha ? new Date(d.fecha) : undefined;
    if (fecha && !Number.isNaN(fecha.getTime()) && Date.now() - fecha.getTime() < DIAS_NOVEDAD * 86400000) res.push({ texto: 'Nuevo', clase: 'nuevo' });
    if (estado === 'bajo-pedido' || estado === 'reservado' || estado === 'entrega-inmediata') res.push(ESTADOS[estado]);
    if (d.expuesto) res.push({ texto: 'En exposición', clase: 'expo' });
    return res;
  }

  const Etiquetas = ({ lista }) =>
    lista.length ? h('ul', { className: 'etiquetas' }, lista.map((e) => h('li', { key: e.texto, className: `etiqueta etiqueta--${e.clase}` }, e.texto))) : null;

  const Precio = ({ d }) =>
    h(
      'p',
      { className: 'precio' },
      d.precioAnterior !== undefined && d.precio !== undefined && d.precioAnterior > d.precio
        ? h('del', null, precioTexto(d.precioAnterior))
        : null,
      h('span', { className: d.precio === undefined ? 'consultar' : '' }, precioTexto(d.precio)),
    );

  function Producto({ entry, getAsset, widgetFor, getCollection }) {
    // En catalán o inglés solo vienen los campos traducidos; el resto (fotos, precio,
    // sección...) se toma del castellano para que la vista previa salga completa.
    const vacio = (v) => v === undefined || v === null || v === '' || (v && v.size === 0);
    const dato = (k) => {
      const v = entry.getIn(['data', k]);
      return vacio(v) ? entry.getIn(['i18n', 'es', 'data', k]) : v;
    };
    const lista = (k) => {
      const v = dato(k);
      return v && v.toJS ? v.toJS().filter(Boolean) : [];
    };
    const d = {
      nombre: dato('nombre') || '',
      categoria: dato('categoria') || '',
      precio: numero(dato('precio')),
      precioAnterior: numero(dato('precioAnterior')),
      disponibilidad: dato('disponibilidad') || 'disponible',
      ultimasUnidades: !!dato('ultimasUnidades'),
      expuesto: !!dato('expuesto'),
      publicado: dato('publicado') !== false,
      destacado: !!dato('destacado'),
      fecha: dato('fecha'),
      medidas: dato('medidas'),
      material: dato('material'),
      plazoEntrega: dato('plazoEntrega'),
      colores: lista('colores').map((c) => (typeof c === 'string' ? { nombre: c } : c)).filter((c) => c.nombre),
      unidades: numero(dato('unidades')),
      fotos: lista('fotos').map((f) => {
        const a = getAsset(String(f));
        return a ? a.toString() : '';
      }),
    };

    // Nombre bonito de la sección (de La tienda › Secciones del catálogo)
    const [secciones, setSecciones] = useState({});
    useEffect(() => {
      let vivo = true;
      getCollection('ajustes', 'secciones')
        .then((e) => {
          const l = e.getIn(['data', 'secciones']);
          const mapa = {};
          (l && l.toJS ? l.toJS() : []).forEach((s) => (mapa[s.id] = (typeof s.nombre === 'string' ? s.nombre : s.nombre?.es) || s.id));
          if (vivo) setSecciones(mapa);
        })
        .catch(() => {});
      return () => (vivo = false);
    }, []);
    const seccion = secciones[d.categoria] || d.categoria || 'Sin sección';

    const [fotoActiva, setFotoActiva] = useState(0);
    const principal = d.fotos[fotoActiva] || d.fotos[0];
    const marcas = etiquetas(d);
    const estado = ESTADOS[d.disponibilidad] || ESTADOS.disponible;
    const nombre = d.nombre || 'Nombre del mueble';
    const hueco = (texto) => h('div', { className: 'sin-foto' }, h('span', null, '📷'), texto);

    const avisos = [];
    if (!d.publicado) avisos.push(h('p', { key: 'oculto', className: 'aviso aviso--oculto' }, '📝 Borrador: este mueble no se ve en la web mientras "Publicado en la web" esté apagado.'));
    if (!d.fotos.length) avisos.push(h('p', { key: 'foto', className: 'aviso' }, 'Consejo: añade al menos una foto. La primera es la que sale en el catálogo.'));
    if (d.destacado) avisos.push(h('p', { key: 'dest', className: 'aviso aviso--ok' }, '⭐ Sale en la pestaña Novedades, en "Nuestra selección".'));

    const detalles = [
      ['Medidas', d.medidas],
      ['Material', d.material],
      ['Colores', d.colores.map((c) => c.nombre).join(', ')],
      ['Plazo de entrega', d.plazoEntrega],
    ].filter(([, v]) => v);

    return h(
      'div',
      { className: 'vista' + (d.publicado ? '' : ' vista--oculta') },
      avisos,

      h('p', { className: 'rotulo' }, 'Así sale en el catálogo'),
      h(
        'article',
        { className: 'tarjeta' },
        h('div', { className: 'tarjeta__foto' }, principal ? h('img', { src: d.fotos[0], alt: '' }) : hueco('Sin foto'), h(Etiquetas, { lista: marcas })),
        h('div', { className: 'tarjeta__texto' }, h('p', { className: 'seccion-mini' }, seccion), h('h3', null, nombre), h(Precio, { d })),
      ),

      h('p', { className: 'rotulo' }, 'Así sale la ficha del producto'),
      h(
        'article',
        { className: 'ficha' },
        h('p', { className: 'migas' }, 'Catálogo › ', h('span', null, seccion)),
        h(
          'div',
          { className: 'galeria' },
          principal ? h('img', { className: 'galeria__grande', src: principal, alt: '' }) : hueco('Aquí irá la foto de portada'),
          d.fotos.length > 1
            ? h(
                'div',
                { className: 'galeria__miniaturas' },
                d.fotos.map((src, i) =>
                  h('button', { key: i, type: 'button', className: i === fotoActiva ? 'activa' : '', onClick: () => setFotoActiva(i) }, h('img', { src, alt: '' })),
                ),
              )
            : null,
        ),
        h(Etiquetas, { lista: marcas }),
        h('h1', null, nombre),
        h(Precio, { d }),
        h('p', { className: `estado estado--${estado.clase}` }, h('span', { className: 'punto' }), estado.texto),
        d.unidades !== undefined && d.unidades > 0 && d.unidades <= 3 && d.disponibilidad !== 'vendido'
          ? h('p', { className: 'quedan' }, d.unidades === 1 ? '¡Solo queda una!' : `¡Solo quedan ${d.unidades}!`)
          : null,
        d.colores.some((c) => c.color)
          ? h(
              'div',
              { className: 'muestras' },
              d.colores.map((c, i) => h('span', { key: i, className: 'muestra', title: c.nombre, style: { background: c.color || '#ddd' } })),
            )
          : null,
        detalles.length ? h('dl', { className: 'detalles' }, detalles.map(([k, v]) => [h('dt', { key: k + 't' }, k), h('dd', { key: k + 'd' }, v)])) : null,
        h('div', { className: 'descripcion' }, widgetFor('body')),
        h('span', { className: 'boton-whatsapp' }, 'Preguntar por WhatsApp'),
      ),
    );
  }

  CMS.registerPreviewTemplate('productos', Producto);
  CMS.registerPreviewStyle('vista-previa.css');
})();
