// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL y BASE_PATH los rellena el despliegue (ver .github/workflows/deploy.yml).
// En local no hace falta tocarlos. Con dominio propio, SITE_URL será ese dominio.
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'ignore',
  // Tras cada publicación, GitHub Pages puede seguir sirviendo unos minutos el HTML viejo
  // (caché de 10 min). Si ese HTML apuntaba a un CSS con un nombre que ya no existe, la
  // página salía sin estilos. Con el CSS dentro de cada página eso no puede pasar.
  build: { inlineStylesheets: 'always' },
  integrations: [
    sitemap({
      filter: (pagina) => !pagina.includes('/favoritos') && !pagina.includes('/opinar'),
      i18n: { defaultLocale: 'es', locales: { es: 'es-ES', ca: 'ca-ES', en: 'en-GB' } },
    }),
  ],
});
