/* Arreglos para fallos del propio navegador. Se carga lo primero, antes que Sveltia.

   Safari (y todos los navegadores del iPhone y el iPad) hasta la versión 26.1 falla al parar a medias
   un `flatMap` de iteradores: «undefined is not a function» (https://bugs.webkit.org/show_bug.cgi?id=297532).
   Sveltia lo usa para buscar la foto de un mueble, así que la vista previa se quedaba en blanco.
   Solo se cambia si el navegador tiene el fallo. */
(() => {
  const proto = window.Iterator?.prototype;
  if (!proto?.flatMap) return; // más antiguo todavía: Sveltia ya avisa de que hay que actualizar
  try {
    if ([1].values().flatMap(() => [1]).find(() => true) === 1) return;
  } catch {
    // tiene el fallo
  }
  function* recorrer(iterador, funcion) {
    let i = 0;
    for (const valor of iterador) yield* funcion(valor, i++);
  }
  Object.defineProperty(proto, 'flatMap', {
    configurable: true,
    writable: true,
    value: function flatMap(funcion) {
      if (typeof funcion !== 'function') throw new TypeError('flatMap necesita una función');
      return recorrer(this, funcion);
    },
  });
})();
