// ─────────────────────────────────────────────────────────────
// Datos de la tienda. Todo lo marcado con [PENDIENTE] es un
// marcador de posición: cámbialo por los datos reales.
// ─────────────────────────────────────────────────────────────

export const tienda = {
  nombre: 'Mobles Cerezales',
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
  // Búsqueda para el mapa de Google (dirección completa o nombre del negocio)
  mapaBusqueda: 'Mobles Cerezales', // [PENDIENTE] comprobar que el mapa marca la tienda correcta
  horario: [
    // [PENDIENTE]
    { dias: 'Lunes a viernes', horas: '10:00 – 14:00 y 17:00 – 20:30' },
    { dias: 'Sábado', horas: '10:00 – 14:00' },
    { dias: 'Domingo', horas: 'Cerrado' },
  ],
  redes: {
    // [PENDIENTE] URL completa de cada red, o '' para ocultarla
    instagram: 'https://www.instagram.com/',
    facebook: 'https://www.facebook.com/',
  },
  moneda: 'EUR',
};

// Secciones del catálogo, en el orden en que salen en la web.
// - id: lo que se pone en el campo "categoria" de cada producto (sin espacios ni tildes)
// - nombre: lo que se ve en la web
// - descripcion: frase opcional bajo el título de la sección
// Una sección sin productos se muestra como "Próximamente".
// [PENDIENTE] nombres definitivos de las secciones
export const categorias = [
  { id: 'salon', nombre: 'Salón', descripcion: 'Sofás, mesas de centro y muebles de TV.' },
  { id: 'comedor', nombre: 'Comedor', descripcion: 'Mesas, sillas y aparadores.' },
  { id: 'dormitorio', nombre: 'Dormitorio', descripcion: 'Camas, cómodas y mesitas de noche.' },
  { id: 'auxiliar', nombre: 'Auxiliares', descripcion: 'Recibidores, estanterías y pequeño mueble.' },
] as const;

export type CategoriaId = (typeof categorias)[number]['id'];

export const disponibilidades = {
  disponible: { nombre: 'Disponible', clase: 'ok' },
  'bajo-pedido': { nombre: 'Bajo pedido', clase: 'info' },
  reservado: { nombre: 'Reservado', clase: 'warn' },
  vendido: { nombre: 'Vendido', clase: 'off' },
} as const;

export type Disponibilidad = keyof typeof disponibilidades;
