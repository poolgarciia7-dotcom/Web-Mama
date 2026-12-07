import { tienda } from '../config/tienda';

/** Datos de la tienda para Google (schema.org FurnitureStore). */
export function jsonldTienda(sitio: URL, urlInicio: string, logo?: string, fotos: string[] = []) {
  const d = tienda.direccion;
  const { lat, lng } = tienda.coordenadas;
  return {
    '@context': 'https://schema.org',
    '@type': 'FurnitureStore',
    name: tienda.nombre,
    url: new URL(urlInicio, sitio).href,
    telephone: tienda.telefono,
    email: tienda.email,
    ...(logo && { logo: new URL(logo, sitio).href }),
    ...(fotos.length && { image: fotos.map((f) => new URL(f, sitio).href) }),
    address: {
      '@type': 'PostalAddress',
      streetAddress: d.calle,
      addressLocality: d.ciudad,
      postalCode: d.codigoPostal,
      addressRegion: d.provincia,
      addressCountry: d.pais,
    },
    ...(lat && lng && { geo: { '@type': 'GeoCoordinates', latitude: lat, longitude: lng } }),
    ...(tienda.fichaGoogle && { hasMap: tienda.fichaGoogle }),
    openingHoursSpecification: tienda.horario.flatMap((h) =>
      h.franjas.map(({ abre, cierra }) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.dias.map((c) => dias[c]), opens: abre, closes: cierra })),
    ),
    sameAs: [tienda.redes.instagram, tienda.redes.facebook, tienda.fichaGoogle].filter((u) => u && !/^https:\/\/www\.(instagram|facebook)\.com\/$/.test(u)),
  };
}

const dias: Record<string, string> = {
  Mo: 'https://schema.org/Monday',
  Tu: 'https://schema.org/Tuesday',
  We: 'https://schema.org/Wednesday',
  Th: 'https://schema.org/Thursday',
  Fr: 'https://schema.org/Friday',
  Sa: 'https://schema.org/Saturday',
  Su: 'https://schema.org/Sunday',
};
