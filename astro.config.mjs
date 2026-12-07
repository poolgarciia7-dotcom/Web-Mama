// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL y BASE_PATH los rellena el despliegue (ver .github/workflows/deploy.yml).
// En local no hace falta tocarlos. Con dominio propio, SITE_URL será ese dominio.
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      filter: (pagina) => !pagina.includes('/favoritos'),
      i18n: { defaultLocale: 'es', locales: { es: 'es-ES', ca: 'ca-ES', en: 'en-GB' } },
    }),
  ],
});
