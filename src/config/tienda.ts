// ─────────────────────────────────────────────────────────────
// Datos de la tienda. Todo lo marcado con [PENDIENTE] es un
// marcador de posición: cámbialo por los datos reales.
// Los textos que se ven en la web van en castellano (es) y catalán (ca).
// ─────────────────────────────────────────────────────────────

export type Texto = { es: string; ca: string };

export const tienda = {
  nombre: 'Mobles Cerezales',
  eslogan: { es: 'Muebles con historia para tu hogar', ca: 'Mobles amb història per a la teva llar' }, // [PENDIENTE]
  descripcion: {
    es: 'Tienda de muebles familiar. Seleccionamos piezas de calidad para cada rincón de la casa.',
    ca: 'Botiga de mobles familiar. Seleccionem peces de qualitat per a cada racó de casa.',
  }, // [PENDIENTE]
  // [PENDIENTE] Una o dos frases sobre la historia de la familia y la tienda
  historia: {
    es: 'Somos una tienda familiar. Aquí irá la historia de Mobles Cerezales: desde cuándo existe, quién la fundó y qué la hace especial.',
    ca: 'Som una botiga familiar. Aquí anirà la història de Mobles Cerezales: des de quan existeix, qui la va fundar i què la fa especial.',
  },
  anioFundacion: '', // [PENDIENTE] p. ej. '1985' (se muestra "Desde 1985"); vacío para ocultarlo
  telefono: '+34 600 000 000', // [PENDIENTE]
  whatsapp: '34600000000', // [PENDIENTE] solo dígitos, con prefijo de país (sin +)
  email: 'hola@ejemplo.com', // [PENDIENTE]
  direccion: {
    calle: 'Calle Ejemplo, 1', // [PENDIENTE]
    ciudad: 'Ciudad', // [PENDIENTE] también se usa en los títulos para el SEO local
    codigoPostal: '00000', // [PENDIENTE]
    provincia: 'Provincia', // [PENDIENTE]
    pais: 'ES',
  },
  // [PENDIENTE] coordenadas de la tienda (clic derecho en Google Maps → copiar). Ayudan al SEO local.
  coordenadas: { lat: 0, lng: 0 },
  // Búsqueda para el mapa de Google (dirección completa o nombre del negocio)
  mapaBusqueda: 'Mobles Cerezales', // [PENDIENTE] comprobar que el mapa marca la tienda correcta
  // [PENDIENTE] enlace a la ficha de Google Business (Google Maps → Compartir → copiar enlace)
  fichaGoogle: '',
  // [PENDIENTE] enlace para ver/escribir opiniones en Google
  opinionesGoogle: '',
  horario: [
    // [PENDIENTE] "abre"/"cierra" en formato 24 h (para Google); "texto" es lo que se ve
    { dias: { es: 'Lunes a viernes', ca: 'Dilluns a divendres' }, codigo: ['Mo', 'Tu', 'We', 'Th', 'Fr'], franjas: [['10:00', '14:00'], ['17:00', '20:30']] },
    { dias: { es: 'Sábado', ca: 'Dissabte' }, codigo: ['Sa'], franjas: [['10:00', '14:00']] },
    { dias: { es: 'Domingo', ca: 'Diumenge' }, codigo: ['Su'], franjas: [] },
  ],
  redes: {
    // [PENDIENTE] URL completa de cada red, o '' para ocultarla
    instagram: 'https://www.instagram.com/',
    facebook: 'https://www.facebook.com/',
  },
  // Datos del titular para el aviso legal (obligatorio en España)
  legal: {
    titular: '[PENDIENTE] Nombre y apellidos o razón social',
    nif: '[PENDIENTE] NIF / CIF',
    registro: '', // [PENDIENTE] solo si es sociedad: datos del Registro Mercantil
  },
  moneda: 'EUR',
};

// Servicios de la tienda. [PENDIENTE] confirmar cuáles ofrecéis y sus condiciones.
// icono: transporte | montaje | medida | financiacion
export const servicios = [
  {
    icono: 'transporte',
    titulo: { es: 'Transporte a domicilio', ca: 'Transport a domicili' },
    texto: { es: 'Te lo llevamos a casa. Pregúntanos por la zona de reparto.', ca: "T'ho portem a casa. Pregunta'ns per la zona de repartiment." },
  },
  {
    icono: 'montaje',
    titulo: { es: 'Montaje', ca: 'Muntatge' },
    texto: { es: 'Montamos los muebles y retiramos el embalaje.', ca: "Muntem els mobles i retirem l'embalatge." },
  },
  {
    icono: 'medida',
    titulo: { es: 'Muebles a medida', ca: 'Mobles a mida' },
    texto: { es: 'Adaptamos medidas, acabados y colores a tu espacio.', ca: 'Adaptem mides, acabats i colors al teu espai.' },
  },
  {
    icono: 'financiacion',
    titulo: { es: 'Financiación', ca: 'Finançament' },
    texto: { es: 'Paga tus muebles a plazos. Consulta condiciones.', ca: 'Paga els teus mobles a terminis. Consulta condicions.' },
  },
] as const;

// Secciones del catálogo, en el orden en que salen en la web.
// - id: lo que se pone en el campo "categoria" de cada producto (sin espacios ni tildes)
// - nombre / descripcion: lo que se ve en la web, en castellano y catalán
// Una sección sin productos se muestra como "Próximamente".
// [PENDIENTE] nombres definitivos de las secciones
export const categorias = [
  {
    id: 'salon',
    nombre: { es: 'Salón', ca: 'Saló' },
    descripcion: { es: 'Sofás, mesas de centro y muebles de TV.', ca: 'Sofàs, taules de centre i mobles de TV.' },
  },
  {
    id: 'comedor',
    nombre: { es: 'Comedor', ca: 'Menjador' },
    descripcion: { es: 'Mesas, sillas y aparadores.', ca: 'Taules, cadires i bufets.' },
  },
  {
    id: 'dormitorio',
    nombre: { es: 'Dormitorio', ca: 'Dormitori' },
    descripcion: { es: 'Camas, cómodas y mesitas de noche.', ca: 'Llits, calaixeres i tauletes de nit.' },
  },
  {
    id: 'auxiliar',
    nombre: { es: 'Auxiliares', ca: 'Auxiliars' },
    descripcion: { es: 'Recibidores, estanterías y pequeño mueble.', ca: 'Rebedors, prestatgeries i moble petit.' },
  },
] as const;

export type CategoriaId = (typeof categorias)[number]['id'];

export const disponibilidades = {
  disponible: { es: 'Disponible', ca: 'Disponible', clase: 'ok' },
  'bajo-pedido': { es: 'Bajo pedido', ca: 'Per encàrrec', clase: 'info' },
  reservado: { es: 'Reservado', ca: 'Reservat', clase: 'warn' },
  vendido: { es: 'Vendido', ca: 'Venut', clase: 'off' },
} as const;

export type Disponibilidad = keyof typeof disponibilidades;

// Un producto se marca "Nuevo" automáticamente durante estos días desde su "fecha".
export const diasNovedad = 45;
