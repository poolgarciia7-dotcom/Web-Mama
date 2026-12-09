// Sirve en /admin/logo-tienda.png el logo de la tienda, para la vista previa de la historia
// de Instagram en el panel (la imagen de verdad lo usa desde src/lib/historia-instagram.ts).
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { APIRoute } from 'astro';

export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await readFile(join(process.cwd(), 'src/assets/logo.png'))), { headers: { 'Content-Type': 'image/png' } });
