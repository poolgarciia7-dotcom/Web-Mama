/* Campo "precio" del panel (widget: precio en config.yml): se puede escribir como en la
   tienda («1.290», «1290», «1.290,50») y se guarda el número. En un campo de número normal,
   «1.290» se guardaba como 1,29 €. También exporta window.panelPrecio, que usa Cambio rápido. */
(() => {
  const { createElement: h, Component } = CMS.React;

  /** Texto escrito → número. null = vacío; NaN = no se entiende o no es mayor que 0 */
  function aNumero(texto) {
    const s = String(texto ?? '').replace(/[\s\u00a0€]/g, '');
    if (!s) return null;
    let n = NaN;
    if (/^\d{1,3}([.,]\d{3})+$/.test(s)) n = Number(s.replace(/[.,]/g, '')); // 1.290 · 1,290
    else if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s)) n = Number(s.replace(/\./g, '').replace(',', '.')); // 1.290,50
    else if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(s)) n = Number(s.replace(/,/g, '')); // 1,290.50
    else if (/^\d+([.,]\d{1,2})?$/.test(s)) n = Number(s.replace(',', '.')); // 1290 · 1290,5
    return n > 0 ? n : NaN;
  }
  /** 1290 → «1.290»; 49.5 → «49,50» */
  const aTexto = (n) =>
    typeof n === 'number' && !Number.isNaN(n)
      ? new Intl.NumberFormat('es-ES', { useGrouping: 'always', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n)
      : String(n ?? '');
  const AVISO = 'Escribe un precio mayor que 0, por ejemplo 1.290. Vacío = «Consultar precio».';

  // Lo que no se entiende se deja tal cual en el campo (como texto) para que no se pueda guardar
  class CampoPrecio extends Component {
    constructor(props) {
      super(props);
      this.state = { texto: aTexto(props.value) };
      this.escribiendo = false;
    }
    componentDidUpdate(antes) {
      // El valor ha cambiado desde fuera (restaurar un borrador, deshacer…). Mientras se
      // escribe no se toca: los valores vuelven con retraso y pisaban lo recién tecleado.
      if (this.props.value !== antes.value && !this.escribiendo) this.setState({ texto: aTexto(this.props.value) });
    }
    isValid(valor) {
      const n = aNumero(typeof valor === 'number' ? aTexto(valor) : valor);
      return Number.isNaN(n) ? { error: { message: AVISO } } : true;
    }
    escribir(texto) {
      const n = aNumero(texto);
      this.setState({ texto });
      this.props.onChange(Number.isNaN(n) ? texto : n);
    }
    render() {
      const { forID, classNameWrapper } = this.props;
      const { texto } = this.state;
      const n = aNumero(texto);
      return h(
        'div',
        { className: 'campo-precio' },
        h('input', {
          id: forID,
          className: classNameWrapper,
          type: 'text',
          inputMode: 'decimal',
          autoComplete: 'off',
          value: texto,
          onChange: (e) => this.escribir(e.target.value),
          onFocus: () => (this.escribiendo = true),
          onBlur: () => {
            this.escribiendo = false;
            if (n) this.setState({ texto: aTexto(n) }); // se ve enseguida qué ha entendido
          },
        }),
        h('span', { 'aria-hidden': 'true' }, '€'),
      );
    }
  }

  window.panelPrecio = { aNumero, aTexto };
  CMS.registerFieldType('precio', CampoPrecio);
})();
