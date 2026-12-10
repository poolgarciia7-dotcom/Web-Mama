// Textos que dependen del día de hoy y se calculan en el navegador (la web es estática):
// «Llegó hace 2 días» en la etiqueta Nuevo y «La oferta acaba en 3 días».
// Fechas en hora de Madrid. Los textos llegan en data-* desde el HTML (ya traducidos).
const hoyMadrid = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const dias = (desde: string, hasta: string) => Math.round((Date.parse(`${hasta}T12:00:00Z`) - Date.parse(`${desde}T12:00:00Z`)) / 86400000);

export function pintarRelativas(raiz: ParentNode = document): void {
  const hoy = hoyMadrid();
  // Etiqueta «Nuevo» → «Llegó hoy / ayer / hace N días» (hasta 14 días; después se queda «Nuevo»)
  raiz.querySelectorAll<HTMLElement>('[data-llego]').forEach((el) => {
    const n = dias(el.dataset.llego!, hoy);
    if (n < 0 || n > 14) return;
    el.textContent = n === 0 ? el.dataset.hoy! : n === 1 ? el.dataset.ayer! : el.dataset.hace!.replace('{n}', String(n));
  });
  // «La oferta acaba en N días» (si quedan 7 o menos; si no, se queda «Oferta hasta el …»)
  raiz.querySelectorAll<HTMLElement>('[data-acaba]').forEach((el) => {
    const n = dias(hoy, el.dataset.acaba!);
    if (n < 0) return el.setAttribute('hidden', '');
    if (n > 7) return;
    el.textContent = n === 0 ? el.dataset.hoy! : n === 1 ? el.dataset.manana! : el.dataset.en!.replace('{n}', String(n));
    el.classList.add('urgente');
  });
}
