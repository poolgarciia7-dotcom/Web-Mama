// Convierte la web construida para GitHub Pages en redirecciones al dominio propio: cada
// página lleva a la misma página del dominio (conserva ?filtros y #secciones). Así siguen
// valiendo los enlaces antiguos y Google entiende que la web se ha mudado.
//
//   node scripts/redirigir-dominio.mjs <carpeta> <https://dominio>
//
// Lo usa .github/workflows/deploy.yml cuando DOMINIO está escrito.
import { readdir, rm, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const [carpeta, dominio] = process.argv.slice(2);
if (!carpeta || !/^https:\/\/[a-z0-9.-]+$/.test(dominio ?? '')) {
  console.error('Uso: node scripts/redirigir-dominio.mjs <carpeta> <https://dominio>');
  process.exit(1);
}
const base = (process.env.BASE_PATH ?? '').replace(/\/$/, '');

const pagina = (destino, script) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Mobles Cerezales</title>
<link rel="canonical" href="${destino}">
<script>${script}</script>
<meta http-equiv="refresh" content="0; url=${destino}">
<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body><p>La web se ha mudado a <a href="${destino}">${destino}</a></p></body></html>
`;

const archivos = (await readdir(carpeta, { recursive: true, withFileTypes: true })).filter((a) => a.isFile());
let total = 0;
for (const a of archivos) {
  const archivo = join(a.parentPath, a.name);
  const ruta = relative(carpeta, archivo).split(sep).join('/');
  if (ruta === '404.html') {
    // Página que no existe aquí: se prueba la misma ruta en el dominio
    const script = `var r=location.pathname;if(r.indexOf(${JSON.stringify(`${base}/`)})===0)r=r.slice(${base.length});location.replace(${JSON.stringify(dominio)}+r+location.search+location.hash)`;
    await writeFile(archivo, pagina(`${dominio}/`, script));
  } else if (a.name.endsWith('.html')) {
    const destino = `${dominio}/${ruta.replace(/index\.html$/, '')}`;
    await writeFile(archivo, pagina(destino, `location.replace(${JSON.stringify(destino)}+location.search+location.hash)`));
    total++;
  } else {
    await rm(archivo);
  }
}
console.log(`${total} páginas redirigen a ${dominio}`);
