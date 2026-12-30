/** Búsqueda de muebles: sin tildes, con singular/plural, masculino/femenino y palabras parecidas (es, ca y en). */
export const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Cada fila son palabras que valen por lo mismo. Para añadir una, basta con escribirla en su fila.
const PARECIDAS = [
  'mesilla mesita velador tauleta nightstand',
  'sofa tresillo couch',
  'sillon butaca orejero armchair',
  'silla cadira chair',
  'mesa taula table',
  'taburete tamboret banqueta stool',
  'escritorio escriptori desk',
  'cama llit bed',
  'cabecero cabezal capcal headboard',
  'colchon matalas mattress',
  'estanteria libreria prestatgeria llibreria bookcase',
  'armario ropero armari wardrobe',
  'comoda cajonera calaixera',
  'aparador buffet bufet sideboard',
  'zapatero sabater sabatera',
  'recibidor entrada rebedor hallway',
  'lampara luz llum lamp',
  'espejo mirall mirror',
  'alfombra catifa rug',
  'tv tele television televisor televisio',
  'gris grey gray',
];

/** Raíz sencilla: quita el plural y la vocal final («amarillas» y «amarillo» dan «amarill»), sin bajar de 4 letras. */
const quitar = (p: string, final: RegExp) => {
  const corta = p.replace(final, '');
  return corta.length >= 4 ? corta : p;
};
const raiz = (p: string) => quitar(quitar(/[^aeiou]es$/.test(p) ? p.slice(0, -1) : p, /[se]$/), /[aeo]$/);

const grupos = PARECIDAS.map((fila) => new Set(fila.split(' ').map(raiz)));
const raicesDe = new Map<string, Set<string>>();

/** ¿Están en el texto (ya normalizado) todas las palabras buscadas, tal cual o parecidas? */
export function coincide(texto: string, consulta: string): boolean {
  let raices = raicesDe.get(texto);
  if (!raices) raicesDe.set(texto, (raices = new Set(texto.split(/[^a-z0-9ñç]+/).filter(Boolean).map(raiz))));
  return normalizar(consulta)
    .split(/\s+/)
    .filter(Boolean)
    .every((palabra) => {
      if (texto.includes(palabra)) return true;
      const r = raiz(palabra);
      return raices.has(r) || grupos.some((g) => g.has(r) && [...g].some((otra) => raices.has(otra)));
    });
}
