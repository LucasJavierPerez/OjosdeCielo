import { limitar, suavizar } from './utilidades.js';

/** Semiejes del óvalo de la pradera (unidades de mundo). */
export const SEMI_X = 9.2;
export const SEMI_Z = 7.6;

export const COLOR_MARFIL = '#faf8f2';
export const COLOR_MENTA = '#52b8a6';
export const COLOR_MENTA_PROFUNDO = '#008573';
export const COLOR_BAYA = '#8c1d61';
export const COLOR_OVILLO = '#9e2a6b';

/** Radio normalizado: 0 en el centro, 1 en el borde del óvalo. */
export function radioNorm(x: number, z: number): number {
  return Math.hypot(x / SEMI_X, z / SEMI_Z);
}

/** Altura del suelo: ondulaciones suaves que se hunden hacia el borde. */
export function alturaSuelo(x: number, z: number): number {
  const r = radioNorm(x, z);
  const ondas =
    0.16 * Math.sin(x * 0.33 + 1.2) * Math.cos(z * 0.41 + 0.4) +
    0.07 * Math.sin(x * 0.85 + z * 0.62 + 2.0);
  const hundimiento = -1.4 * suavizar(0.5, 1.05, r) ** 1.4;
  return ondas * (1 - suavizar(0.7, 1.0, r)) + hundimiento;
}

/** Puntos fijos de la escena (x, z). */
export const POS_PERRO_DESCANSO = { x: -2.9, z: 0.5 };
export const POS_SIAMESA = { x: 3.9, z: -0.8 };
export const POS_GATO_INICIAL = { x: 0.9, z: 1.3 };

/** Obstáculos circulares que el ovillo esquiva. */
export const OBSTACULOS = [
  { x: POS_PERRO_DESCANSO.x, z: POS_PERRO_DESCANSO.z, r: 1.0 },
  { x: POS_SIAMESA.x, z: POS_SIAMESA.z, r: 0.85 },
];

export function dentroDeJuego(x: number, z: number): boolean {
  return radioNorm(x, z) < 0.52 && limitar(z, -2.2, 3.6) === z;
}
