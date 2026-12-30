// ─────────────────────────────────────────────────────────────
// Los datos de la tienda se editan desde el panel /admin (o a mano
// en src/data/*.json). Este archivo solo los lee y les da forma.
// ─────────────────────────────────────────────────────────────
import datosGenerales from '../data/tienda.json';
import datosContacto from '../data/contacto.json';
import datosHorario from '../data/horario.json';
import datosAviso from '../data/aviso.json';
import datosFotos from '../data/fotos-tienda.json';
import datosServicios from '../data/servicios.json';
import datosSecciones from '../data/secciones.json';
import datosComprar from '../data/comprar.json';
import datosEstancias from '../data/estancias.json';
import datosAcabados from '../data/acabados.json';

// Idiomas de la web. El castellano es el principal; catalán e inglés son traducciones.
export type Idioma = 'es' | 'ca' | 'en';
export type Texto = { es: string; ca?: string; en?: string };
export type CodigoDia = 'Mo' | 'Tu' | 'We' | 'Th' | 'Fr' | 'Sa' | 'Su';
export type Franja = { abre: string; cierra: string };

// En los JSON (formato del panel), el castellano va en la raíz y las
// traducciones dentro de "ca" y "en". Aquí se juntan en objetos { es, ca, en }.
type Traducciones<T> = { ca?: Partial<T>; en?: Partial<T> };
const tr = <T,>(datos: Traducciones<T>, lang: 'ca' | 'en') => (datos[lang] ?? {}) as Partial<T>;
function texto<T>(es: string | undefined, datos: Traducciones<T>, clave: keyof T, i?: number): Texto {
  const valor = (lang: 'ca' | 'en') => {
    const t = tr(datos, lang)[clave] as unknown;
    const v = i === undefined ? t : (Array.isArray(t) ? t[i] : undefined);
    return typeof v === 'string' ? v : undefined;
  };
  return { es: es ?? '', ca: valor('ca'), en: valor('en') };
}
function listaTraducida<T extends object>(lista: T[], datos: Traducciones<Record<string, T[]>>, nombreLista: string, claves: (keyof T)[]) {
  return lista.map((item, i) => {
    const res = { ...item } as Record<string, unknown>;
    for (const c of claves) {
      const de = (lang: 'ca' | 'en') => {
        const l = tr(datos, lang)[nombreLista];
        const v = Array.isArray(l) ? (l[i] as Record<string, unknown> | undefined)?.[c as string] : undefined;
        return typeof v === 'string' ? v : undefined;
      };
      res[c as string] = { es: (item[c] as string) ?? '', ca: de('ca'), en: de('en') } satisfies Texto;
    }
    return res;
  });
}

// true si el día "hasta" (AAAA-MM-DD, incluido) ya pasó en Madrid.
function avisoCaducado(hasta?: string): boolean {
  const dia = (hasta || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(dia) && dia < new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
}

// Lo del día a día (contacto, horario, aviso y fotos) va en archivos aparte para que en el
// panel cada cosa tenga su formulario corto; tienda.json guarda lo que casi nunca cambia.
const datosTienda = {
  ...datosGenerales,
  telefono: datosContacto.telefono,
  // Solo números y con el 34 delante, que es lo que piden los enlaces de WhatsApp
  whatsapp: String(datosContacto.whatsapp ?? '').replace(/\D/g, '').replace(/^(?=[6789]\d{8}$)/, '34'),
  email: datosContacto.email,
  horario: datosHorario.horario,
  fotos: datosFotos.fotos,
};
const av = datosAviso as { activo?: boolean; texto?: string; hasta?: string; enlace?: string; estilo?: string } & Traducciones<{ texto: string }>;

const dt = datosTienda as typeof datosTienda & Traducciones<typeof datosTienda>;

export type DiaEspecial = { desde: string; hasta: string; cerrado: boolean; franjas: Franja[]; motivo: Texto };
function horarioEspecial(): DiaEspecial[] {
  const lista = ((datosHorario as { horarioEspecial?: unknown }).horarioEspecial ?? []) as { desde?: string; hasta?: string; cerrado?: boolean; franjas?: Franja[] | null; motivo?: string }[];
  const motivo = (lang: 'ca' | 'en', i: number) => {
    const l = ((datosHorario as any)[lang]?.horarioEspecial ?? []) as { motivo?: string }[];
    return typeof l[i]?.motivo === 'string' ? l[i].motivo : undefined;
  };
  return lista
    .map((d, i) => {
      const desde = String(d?.desde ?? '').slice(0, 10);
      const hasta = String(d?.hasta || desde).slice(0, 10);
      const franjas = (d?.franjas ?? []).filter((f) => f?.abre && f?.cierra);
      return { desde, hasta: hasta < desde ? desde : hasta, cerrado: Boolean(d?.cerrado) || franjas.length === 0, franjas, motivo: { es: d?.motivo ?? '', ca: motivo('ca', i), en: motivo('en', i) } };
    })
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.desde) && !avisoCaducado(d.hasta))
    .sort((a, b) => a.desde.localeCompare(b.desde));
}
export const tienda = {
  ...datosTienda,
  eslogan: texto(dt.eslogan, dt, 'eslogan'),
  descripcion: texto(dt.descripcion, dt, 'descripcion'),
  historia: texto(dt.historia, dt, 'historia'),
  // Aviso de la portada (rebajas, festivos, vacaciones…)
  aviso: {
    // Se apaga solo pasado el día "hasta" (la web se reconstruye cada noche).
    activo: Boolean(av.activo && av.texto) && !avisoCaducado(av.hasta),
    hasta: (av.hasta || '').slice(0, 10),
    texto: texto(av.texto, av, 'texto'),
    enlace: av.enlace || '',
    estilo: (av.estilo || 'info') as 'info' | 'oferta' | 'cerrado',
  },
  // Foto de "antes y después" (opcional)
  antesDespues: {
    antes: dt.antesDespues?.antes || '',
    despues: dt.antesDespues?.despues || '',
    titulo: { es: dt.antesDespues?.titulo ?? '', ca: (dt.ca as any)?.antesDespues?.titulo, en: (dt.en as any)?.antesDespues?.titulo } as Texto,
  },
  // Opiniones reales copiadas de Google por la tienda (nunca inventadas). Se muestran tal cual.
  resenas: (((dt as { resenas?: unknown }).resenas ?? []) as { autor?: string; texto?: string; estrellas?: number }[])
    .filter((r) => r?.autor && r?.texto)
    .map((r) => ({ autor: r.autor!.trim(), texto: r.texto!.trim(), estrellas: Math.min(5, Math.max(1, Number(r.estrellas) || 5)) })),
  // Fotos de fondo de los banners de la portada (historia y contacto), independientes de la galería
  fondos: {
    historia: ((dt as { fondos?: { historia?: string } }).fondos?.historia || '') as string,
    contacto: ((dt as { fondos?: { contacto?: string } }).fondos?.contacto || '') as string,
    catalogo: ((dt as { fondos?: { catalogo?: string } }).fondos?.catalogo || '') as string,
    novedades: ((dt as { fondos?: { novedades?: string } }).fondos?.novedades || '') as string,
    comparar: ((dt as { fondos?: { comparar?: string } }).fondos?.comparar || '') as string,
  },
  videoPortada: dt.videoPortada || '',
  estadisticas: { cloudflareToken: dt.estadisticas?.cloudflareToken || '' },
  horario: (datosTienda.horario ?? []) as { dias: CodigoDia[]; franjas: Franja[] }[],
  // Días con horario distinto (festivos, vacaciones, Navidad…). Los ya pasados se quitan
  // al construir la web (se reconstruye cada noche) y también en el navegador.
  horarioEspecial: horarioEspecial(),
  // Cómo llegar: transporte público y aparcamiento (vacío = no sale)
  llegar: {
    transporte: { es: dt.llegar?.transporte ?? '', ca: (dt.ca as any)?.llegar?.transporte, en: (dt.en as any)?.llegar?.transporte } as Texto,
    aparcamiento: { es: dt.llegar?.aparcamiento ?? '', ca: (dt.ca as any)?.llegar?.aparcamiento, en: (dt.en as any)?.llegar?.aparcamiento } as Texto,
  },
  fotos: (datosTienda.fotos ?? []) as string[],
  direccion: { ...datosTienda.direccion, pais: 'ES' },
  moneda: 'EUR',
};

export type IconoServicio = 'transporte' | 'montaje' | 'medida' | 'financiacion';
export const servicios = listaTraducida(datosServicios.servicios ?? [], datosServicios as never, 'servicios', ['titulo', 'texto']) as unknown as {
  icono: IconoServicio;
  titulo: Texto;
  texto: Texto;
}[];

// Secciones del catálogo, en el orden en que salen en la web.
export type IconoSeccion = 'sofa' | 'mesa' | 'silla' | 'cama' | 'armario' | 'estanteria' | 'lampara' | 'escritorio' | 'cocina' | 'bano' | 'infantil' | 'exterior' | 'colchon' | 'decoracion';
export const categorias = listaTraducida(datosSecciones.secciones ?? [], datosSecciones as never, 'secciones', ['nombre', 'descripcion']) as unknown as {
  id: string;
  icono?: IconoSeccion;
  foto?: string;
  nombre: Texto;
  descripcion?: Texto;
}[];

// Estancias (salón y comedor, dormitorio…): bloques de inspiración de la portada.
export const estancias = listaTraducida(datosEstancias.estancias ?? [], datosEstancias as never, 'estancias', ['nombre']) as unknown as {
  id: string;
  nombre: Texto;
  foto?: string;
}[];

// Página "Cómo comprar": pasos y preguntas frecuentes (se editan en el panel)
const dc = datosComprar as typeof datosComprar & Traducciones<typeof datosComprar>;
export const comprar = {
  intro: texto(dc.intro, dc, 'intro'),
  pasos: listaTraducida(dc.pasos ?? [], dc as never, 'pasos', ['titulo', 'texto']) as unknown as { titulo: Texto; texto: Texto }[],
  preguntas: listaTraducida(dc.preguntas ?? [], dc as never, 'preguntas', ['pregunta', 'respuesta']) as unknown as { pregunta: Texto; respuesta: Texto }[],
};

// Muestrario de acabados (página /acabados/): grupos (maderas, tejidos…) con sus muestras.
type DatosAcabados = { intro?: string; grupos?: { nombre?: string; texto?: string; muestras?: { nombre?: string; color?: string; foto?: string }[] }[] };
const da = datosAcabados as DatosAcabados & Traducciones<DatosAcabados>;
export const acabados = {
  intro: texto(da.intro, da, 'intro'),
  grupos: (da.grupos ?? []).filter((g) => g?.nombre).map((g, i) => {
    const deGrupo = (lang: 'ca' | 'en') => (tr(da, lang).grupos ?? [])[i];
    const textoDe = (clave: 'nombre' | 'texto') => ({ es: g[clave] ?? '', ca: deGrupo('ca')?.[clave], en: deGrupo('en')?.[clave] }) as Texto;
    return {
      nombre: textoDe('nombre'),
      texto: textoDe('texto'),
      muestras: (g.muestras ?? []).filter((m) => m?.nombre).map((m, j) => ({
        nombre: { es: m.nombre!, ca: deGrupo('ca')?.muestras?.[j]?.nombre, en: deGrupo('en')?.muestras?.[j]?.nombre } as Texto,
        color: m.color || '',
        foto: m.foto || '',
      })),
    };
  }),
};

export const disponibilidades = {
  disponible: { es: 'Disponible en tienda', ca: 'Disponible a la botiga', en: 'Available in store', clase: 'ok' },
  'entrega-inmediata': { es: 'Entrega inmediata', ca: 'Entrega immediata', en: 'Ready to deliver', clase: 'ok' },
  'bajo-pedido': { es: 'Bajo pedido', ca: 'Per encàrrec', en: 'Made to order', clase: 'info' },
  reservado: { es: 'Reservado', ca: 'Reservat', en: 'Reserved', clase: 'warn' },
  vendido: { es: 'Vendido', ca: 'Venut', en: 'Sold', clase: 'off' },
} as const;

export type Disponibilidad = keyof typeof disponibilidades;

// Un producto se marca "Nuevo" automáticamente durante estos días desde su "fecha".
export const diasNovedad = 45;

const nombresDias: Record<CodigoDia, Required<Texto>> = {
  Mo: { es: 'Lunes', ca: 'Dilluns', en: 'Monday' },
  Tu: { es: 'Martes', ca: 'Dimarts', en: 'Tuesday' },
  We: { es: 'Miércoles', ca: 'Dimecres', en: 'Wednesday' },
  Th: { es: 'Jueves', ca: 'Dijous', en: 'Thursday' },
  Fr: { es: 'Viernes', ca: 'Divendres', en: 'Friday' },
  Sa: { es: 'Sábado', ca: 'Dissabte', en: 'Saturday' },
  Su: { es: 'Domingo', ca: 'Diumenge', en: 'Sunday' },
};
const ordenDias: CodigoDia[] = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** "Lunes a viernes", "Sábado", "Lunes, miércoles y viernes"… a partir de los días marcados. */
export function textoDias(dias: CodigoDia[], lang: Idioma): string {
  const idx = [...new Set(dias)].map((d) => ordenDias.indexOf(d)).filter((i) => i >= 0).sort((a, b) => a - b);
  if (!idx.length) return '';
  const nombre = (i: number, primero: boolean) => {
    const n = nombresDias[ordenDias[i]][lang];
    return primero || lang === 'en' ? n : n.toLowerCase();
  };
  const consecutivos = idx.every((v, k) => k === 0 || v === idx[k - 1] + 1);
  if (idx.length > 2 && consecutivos) return `${nombre(idx[0], true)} ${lang === 'en' ? 'to' : 'a'} ${nombre(idx.at(-1)!, false)}`;
  const nombres = idx.map((i, k) => nombre(i, k === 0));
  return nombres.length === 1 ? nombres[0] : `${nombres.slice(0, -1).join(', ')} ${{ es: 'y', ca: 'i', en: 'and' }[lang]} ${nombres.at(-1)}`;
}
