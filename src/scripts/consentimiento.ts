import { guardar, leer } from './almacen';

const CLAVE = 'consentimiento-mapa';

/** true = acepta el mapa de Google, false = no, null = aún no ha contestado */
export function leerConsentimiento(): boolean | null {
  const v = leer(CLAVE);
  return v === null ? null : v === 'si';
}

export function guardarConsentimiento(acepta: boolean): void {
  guardar(CLAVE, acepta ? 'si' : 'no');
  document.dispatchEvent(new CustomEvent('consentimiento', { detail: acepta }));
}
