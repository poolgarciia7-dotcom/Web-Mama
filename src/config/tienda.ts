// ─────────────────────────────────────────────────────────────
// Los datos de la tienda se editan desde el panel /admin (o a mano
// en src/data/*.json). Este archivo solo los lee y les da forma.
// ─────────────────────────────────────────────────────────────
import datosTienda from '../data/tienda.json';
import datosServicios from '../data/servicios.json';
import datosSecciones from '../data/secciones.json';

export type Texto = { es: string; ca: string };
export type CodigoDia = 'Mo' | 'Tu' | 'We' | 'Th' | 'Fr' | 'Sa' | 'Su';
export type Franja = { abre: string; cierra: string };

export const tienda = {
  ...datosTienda,
  horario: (datosTienda.horario ?? []) as { dias: CodigoDia[]; franjas: Franja[] }[],
  fotos: (datosTienda.fotos ?? []) as string[],
  direccion: { ...datosTienda.direccion, pais: 'ES' },
  moneda: 'EUR',
};

export type IconoServicio = 'transporte' | 'montaje' | 'medida' | 'financiacion';
export const servicios = (datosServicios.servicios ?? []) as { icono: IconoServicio; titulo: Texto; texto: Texto }[];

// Secciones del catálogo, en el orden en que salen en la web.
export const categorias = (datosSecciones.secciones ?? []) as { id: string; nombre: Texto; descripcion?: Texto }[];

export const disponibilidades = {
  disponible: { es: 'Disponible', ca: 'Disponible', clase: 'ok' },
  'bajo-pedido': { es: 'Bajo pedido', ca: 'Per encàrrec', clase: 'info' },
  reservado: { es: 'Reservado', ca: 'Reservat', clase: 'warn' },
  vendido: { es: 'Vendido', ca: 'Venut', clase: 'off' },
} as const;

export type Disponibilidad = keyof typeof disponibilidades;

// Un producto se marca "Nuevo" automáticamente durante estos días desde su "fecha".
export const diasNovedad = 45;

const nombresDias: Record<CodigoDia, Texto> = {
  Mo: { es: 'Lunes', ca: 'Dilluns' },
  Tu: { es: 'Martes', ca: 'Dimarts' },
  We: { es: 'Miércoles', ca: 'Dimecres' },
  Th: { es: 'Jueves', ca: 'Dijous' },
  Fr: { es: 'Viernes', ca: 'Divendres' },
  Sa: { es: 'Sábado', ca: 'Dissabte' },
  Su: { es: 'Domingo', ca: 'Diumenge' },
};
const ordenDias: CodigoDia[] = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** "Lunes a viernes", "Sábado", "Lunes, miércoles y viernes"… a partir de los días marcados. */
export function textoDias(dias: CodigoDia[], lang: 'es' | 'ca'): string {
  const idx = [...new Set(dias)].map((d) => ordenDias.indexOf(d)).filter((i) => i >= 0).sort((a, b) => a - b);
  if (!idx.length) return '';
  const nombre = (i: number, primero: boolean) => {
    const n = nombresDias[ordenDias[i]][lang];
    return primero ? n : n.toLowerCase();
  };
  const consecutivos = idx.every((v, k) => k === 0 || v === idx[k - 1] + 1);
  if (idx.length > 2 && consecutivos) return `${nombre(idx[0], true)} ${lang === 'ca' ? 'a' : 'a'} ${nombre(idx.at(-1)!, false)}`;
  const nombres = idx.map((i, k) => nombre(i, k === 0));
  return nombres.length === 1 ? nombres[0] : `${nombres.slice(0, -1).join(', ')} ${lang === 'ca' ? 'i' : 'y'} ${nombres.at(-1)}`;
}
