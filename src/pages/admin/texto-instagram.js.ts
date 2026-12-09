// Sirve en /admin/texto-instagram.js el mismo código que arma el texto de Instagram,
// para que la vista previa del panel enseñe exactamente lo que se publicará.
import type { APIRoute } from 'astro';
import codigo from '../../lib/texto-instagram.js?raw';

export const GET: APIRoute = () => new Response(codigo, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
