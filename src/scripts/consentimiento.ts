import { guardar, leer } from './almacen';

const CLAVE = 'consentimiento-mapa';

/** true si ya aceptó el mapa de Google en este dispositivo (botón «Ver el mapa»). */
export const hayConsentimiento = (): boolean => leer(CLAVE) === 'si';

export const guardarConsentimiento = (): void => guardar(CLAVE, 'si');
