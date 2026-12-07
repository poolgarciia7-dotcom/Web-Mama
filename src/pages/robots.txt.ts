import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const mapa = new URL(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/sitemap-index.xml`, site).href;
  return new Response(`User-agent: *\nAllow: /\nDisallow: ${import.meta.env.BASE_URL.replace(/\/$/, "")}/admin/\n\nSitemap: ${mapa}\n`, { headers: { 'Content-Type': 'text/plain' } });
};
