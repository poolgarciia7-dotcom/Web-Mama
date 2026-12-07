// ─────────────────────────────────────────────────────────────
// Datos de la tienda. Todo lo marcado con [PENDIENTE] es un
// marcador de posición: cámbialo por los datos reales.
// ─────────────────────────────────────────────────────────────

export const tienda = {
  nombre: 'Muebles [PENDIENTE]', // [PENDIENTE] nombre real de la tienda
  eslogan: 'Muebles con historia para tu hogar', // [PENDIENTE]
  descripcion:
    'Tienda de muebles familiar. Seleccionamos piezas de calidad para cada rincón de la casa.', // [PENDIENTE]
  telefono: '+34 600 000 000', // [PENDIENTE]
  whatsapp: '34600000000', // [PENDIENTE] solo dígitos, con prefijo de país (sin +)
  email: 'hola@ejemplo.com', // [PENDIENTE]
  direccion: {
    calle: 'Calle Ejemplo, 1', // [PENDIENTE]
    ciudad: 'Ciudad', // [PENDIENTE]
    codigoPostal: '00000', // [PENDIENTE]
    provincia: 'Provincia', // [PENDIENTE]
  },
  // [PENDIENTE] búsqueda para el mapa de Google (dirección completa o nombre del negocio)
  mapaBusqueda: 'Puerta del Sol, Madrid',
  horario: [
    // [PENDIENTE]
    { dias: 'Lunes a viernes', horas: '10:00 – 14:00 y 17:00 – 20:30' },
    { dias: 'Sábado', horas: '10:00 – 14:00' },
    { dias: 'Domingo', horas: 'Cerrado' },
  ],
  redes: {
    instagram: '', // [PENDIENTE] URL completa, o vacío para ocultarlo
    facebook: '', // [PENDIENTE]
  },
  moneda: 'EUR',
};

// Categorías del catálogo. El "id" es el que se usa en la ficha de cada
// producto (campo "categoria"). Puedes añadir, quitar o renombrar.
export const categorias = [
  { id: 'salon', nombre: 'Salón' },
  { id: 'comedor', nombre: 'Comedor' },
  { id: 'dormitorio', nombre: 'Dormitorio' },
  { id: 'recibidor', nombre: 'Recibidor' },
  { id: 'auxiliar', nombre: 'Auxiliares' },
  { id: 'exterior', nombre: 'Exterior' },
  { id: 'decoracion', nombre: 'Decoración' },
] as const;

export type CategoriaId = (typeof categorias)[number]['id'];

export const disponibilidades = {
  disponible: { nombre: 'Disponible', clase: 'ok' },
  'bajo-pedido': { nombre: 'Bajo pedido', clase: 'info' },
  reservado: { nombre: 'Reservado', clase: 'warn' },
  vendido: { nombre: 'Vendido', clase: 'off' },
} as const;

export type Disponibilidad = keyof typeof disponibilidades;
