/**
 * Las dos "páginas" del sitio: la portada (sólo logo, "Entrar" y el prado) y la
 * landing con todo el contenido. Es una sola página real; la vista se decide
 * por el hash de la URL para que los enlaces profundos abran la landing directo.
 */

export type Vista = 'portada' | 'landing';

/** Hashes que pertenecen a la landing: abrirlos salta la portada. */
export const HASHES_LANDING: readonly string[] = [
  '#inicio',
  '#servicios',
  '#app',
  '#equipo',
  '#horarios',
  '#contenido',
];

/** Hash al que lleva "Entrar": el comienzo de la landing. */
export const HASH_ENTRADA = '#inicio';

export function vistaDesdeHash(hash: string): Vista {
  return HASHES_LANDING.includes(hash) ? 'landing' : 'portada';
}

/**
 * - `lento`: entrar a la landing, un viaje luminoso de ~1,45 s.
 * - `ligero`: volver a la portada, más ágil (~1 s).
 */
export type Ritmo = 'lento' | 'ligero';

export interface TiemposTransicion {
  ritmo: Ritmo;
  /** Cuánto dura la despedida de la vista que se va. */
  salida: number;
  /** Cuánto dura la llegada de la vista nueva. */
  entrada: number;
}

/** Si la persona pidió menos movimiento en su sistema. */
export function pidioMenosMovimiento(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Con menos movimiento: un fundido breve en cada mitad, sin desplazamientos. */
export const FUNDIDO_BREVE_MS = 180;

/**
 * Tiempos de cada mitad de la transición hacia `destino`. Los de CSS
 * (`.velo`, `.portada-*`, `.landing-entrando` en estilos.css) acompañan estos
 * números: la salida cierra el velo y la entrada lo disipa.
 */
export function tiemposTransicion(destino: Vista, breve: boolean): TiemposTransicion {
  const ritmo: Ritmo = destino === 'landing' ? 'lento' : 'ligero';
  if (breve) return { ritmo, salida: FUNDIDO_BREVE_MS, entrada: FUNDIDO_BREVE_MS };
  return ritmo === 'lento'
    ? { ritmo, salida: 740, entrada: 720 }
    : { ritmo, salida: 500, entrada: 500 };
}
