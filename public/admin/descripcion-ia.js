/* Campo "descripcion-ia" del panel: un botón que pide a Google Gemini una propuesta
   de descripción para el mueble a partir de lo ya rellenado (nombre, sección,
   material, medidas, colores) y de unas notas opcionales. La propuesta solo se
   muestra: hay que revisarla y pegarla en "Descripción" (botón Copiar).
   Usa la misma llave de Gemini que el botón Traducir del panel (la que se pone en
   Ajustes del panel › Traducción), o una que se pegue aquí, guardada solo en este
   navegador. El valor del campo son las notas para la IA (la web no las usa).
   Se usa en config.yml con `widget: descripcion-ia`. Estilos en panel.css (.ia-*). */
(() => {
  const { createElement: h, useState, useEffect } = CMS.React;
  const MODELOS = ['gemini-flash-lite-latest', 'gemini-flash-latest'];
  const LLAVE_PROPIA = 'mobles-gemini';

  // Se busca cada vez (no solo al abrir el mueble): primero la de Traducir del panel
  // (Ajustes › Traducción › Google Gemini), si no cualquier llave de Google guardada en
  // los ajustes del panel, y por último la pegada en este campo.
  function llaveGemini() {
    try {
      const prefs = JSON.parse(localStorage.getItem('sveltia-cms.prefs') || '{}');
      const llaves = prefs.apiKeys || {};
      const deGoogle = Object.values(llaves).find((v) => typeof v === 'string' && /^AIza/.test(v.trim()));
      return (llaves['google-ai'] || deGoogle || localStorage.getItem(LLAVE_PROPIA) || '').trim();
    } catch {
      return '';
    }
  }

  // Lee un dato del mueble (vale para objetos normales o los de Immutable que usa el panel)
  function dato(entry, clave) {
    if (!entry) return undefined;
    const v = typeof entry.getIn === 'function' ? entry.getIn(['data', clave]) : entry.data?.[clave];
    return v && typeof v.toJS === 'function' ? v.toJS() : v;
  }

  function instrucciones(entry, notas) {
    const colores = (dato(entry, 'colores') || []).map((c) => (typeof c === 'string' ? c : c?.nombre)).filter(Boolean);
    const datos = [
      ['Mueble', dato(entry, 'nombre')],
      ['Sección', dato(entry, 'categoria')],
      ['Material', dato(entry, 'material')],
      ['Medidas (ancho × fondo × alto)', dato(entry, 'medidas')],
      ['Colores o acabados', colores.join(', ')],
      ['Plazo de entrega', dato(entry, 'disponibilidad') === 'bajo-pedido' ? dato(entry, 'plazoEntrega') : ''],
      ['Notas de la tienda', notas],
    ].filter(([, v]) => v);
    return [
      'Eres quien escribe las fichas de una tienda de muebles familiar (Mobles Cerezales).',
      'Escribe en castellano la descripción de este mueble para su ficha en la web:',
      '- Dos párrafos cortos (entre 50 y 90 palabras en total), tono cercano y elegante, de tú.',
      '- Cuenta qué lo hace especial y en qué rincón de la casa queda bien.',
      '- Usa SOLO los datos de abajo: no inventes medidas, materiales, garantías ni características que no estén.',
      '- No pongas el precio, ni título, ni emojis, ni comillas. Puedes usar **negrita** en una o dos palabras.',
      '',
      ...datos.map(([k, v]) => `${k}: ${v}`),
    ].join('\n');
  }

  async function pedir(llave, texto) {
    let ultimoError;
    for (const modelo of MODELOS) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': llave },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: texto }] }], generationConfig: { temperature: 0.8 } }),
      });
      if (r.ok) {
        const j = await r.json();
        const salida = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
        if (salida) return salida;
        ultimoError = 'Gemini no ha devuelto texto. Prueba otra vez.';
        continue;
      }
      if (r.status === 400 || r.status === 401 || r.status === 403) throw new Error('La llave de Gemini no vale. Revisa que esté bien copiada.');
      if (r.status === 429) throw new Error('Has hecho muchas peticiones seguidas. Espera un minuto y vuelve a probar.');
      ultimoError = `Gemini respondió ${r.status}.`;
    }
    throw new Error(ultimoError || 'No se ha podido generar el texto.');
  }

  function CampoIA({ value, onChange, entry, forID }) {
    const [propuesta, setPropuesta] = useState('');
    const [estado, setEstado] = useState('');
    const [ocupado, setOcupado] = useState(false);
    const [abierto, setAbierto] = useState(false);
    const [, setRepaso] = useState(0);
    const llave = llaveGemini();
    // Si se pone la llave en Ajustes del panel (o en otra pestaña), el botón aparece solo
    useEffect(() => {
      const repasar = () => setRepaso((n) => n + 1);
      window.addEventListener('storage', repasar);
      window.addEventListener('focus', repasar);
      document.addEventListener('visibilitychange', repasar);
      const t = setInterval(repasar, 3000);
      return () => {
        window.removeEventListener('storage', repasar);
        window.removeEventListener('focus', repasar);
        document.removeEventListener('visibilitychange', repasar);
        clearInterval(t);
      };
    }, []);
    const [nuevaLlave, setNuevaLlave] = useState('');

    const generar = async () => {
      if (!dato(entry, 'nombre')) return setEstado('Escribe primero el nombre del mueble.');
      setOcupado(true);
      setEstado('Escribiendo una propuesta…');
      try {
        setPropuesta(await pedir(llave, instrucciones(entry, value || '')));
        setEstado('');
      } catch (e) {
        setEstado('✗ ' + (e.message || 'No se ha podido conectar con Gemini.'));
      } finally {
        setOcupado(false);
      }
    };

    const copiar = async () => {
      try {
        await navigator.clipboard.writeText(propuesta);
        setEstado('✓ Copiado. Pégalo en «Descripción».');
      } catch {
        setEstado('No se ha podido copiar solo: selecciona el texto y cópialo a mano.');
      }
    };

    const guardarLlave = (e) => {
      e.preventDefault();
      const k = nuevaLlave.trim();
      if (!k) return;
      try { localStorage.setItem(LLAVE_PROPIA, k); } catch {}
      setNuevaLlave('');
      setRepaso((n) => n + 1);
    };

    // Cerrado solo se ve el botón: la ficha queda más corta para quien no lo use
    if (!abierto) return h('div', { className: 'ia' }, h('button', { type: 'button', className: 'ia__abrir', onClick: () => setAbierto(true) }, '✨ Ayúdame a escribirla'));

    return h(
      'div',
      { className: 'ia' },
      h('textarea', {
        id: forID,
        className: 'ia__notas',
        rows: 2,
        value: value || '',
        placeholder: 'Detalles para la IA. Ejemplo: hecho a mano, cierre suave',
        onChange: (e) => onChange(e.target.value),
      }),
      llave
        ? h(
            'div',
            { className: 'ia__botones' },
            h('button', { type: 'button', className: 'principal', onClick: generar, disabled: ocupado }, propuesta ? '↻ Otra propuesta' : '✨ Proponer descripción'),
            propuesta ? h('button', { type: 'button', onClick: copiar }, 'Copiar') : null,
          )
        : h(
            'form',
            { className: 'ia__llave', onSubmit: guardarLlave },
            h('span', null, 'Falta la llave de Google Gemini en este navegador. Sácala gratis en ', h('a', { href: 'https://aistudio.google.com/api-keys', target: '_blank', rel: 'noopener' }, 'aistudio.google.com'), ' y pégala aquí:'),
            h('input', { type: 'password', value: nuevaLlave, onChange: (e) => setNuevaLlave(e.target.value), placeholder: 'AIza…', 'aria-label': 'Llave de Gemini', autoComplete: 'off' }),
            h('button', { type: 'submit' }, 'Guardar llave'),
          ),
      estado ? h('p', { className: 'ia__estado', 'aria-live': 'polite' }, estado) : null,
      propuesta
        ? h(
            'div',
            { className: 'ia__propuesta' },
            h('p', { className: 'ia__aviso' }, 'Propuesta (revísala, la IA se puede equivocar):'),
            h('textarea', { rows: 7, value: propuesta, onChange: (e) => setPropuesta(e.target.value), 'aria-label': 'Propuesta de descripción' }),
          )
        : null,
    );
  }

  const VistaIA = () => null;
  CMS.registerFieldType('descripcion-ia', CampoIA, VistaIA);
})();
