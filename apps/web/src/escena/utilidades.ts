import * as THREE from 'three';

export const TAU = Math.PI * 2;

export function limitar(x: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, x));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function suavizar(a: number, b: number, x: number): number {
  const t = limitar((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Interpolación exponencial independiente del framerate. */
export function amortiguar(actual: number, objetivo: number, lambda: number, dt: number): number {
  return objetivo + (actual - objetivo) * Math.exp(-lambda * dt);
}

/** Diferencia angular más corta entre dos ángulos, en (-π, π]. */
export function difAngulo(a: number, b: number): number {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export function amortiguarAngulo(
  actual: number,
  objetivo: number,
  lambda: number,
  dt: number,
): number {
  return actual + difAngulo(actual, objetivo) * (1 - Math.exp(-lambda * dt));
}

/** PRNG determinista (mulberry32) para que la pradera sea siempre la misma. */
export function crearAzar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function entre(azar: () => number, a: number, b: number): number {
  return a + (b - a) * azar();
}

/** Libera geometrías, materiales y texturas de un árbol de objetos. */
export function liberarObjeto(raiz: THREE.Object3D): void {
  const materiales = new Set<THREE.Material>();
  raiz.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) {
      for (const x of mat) materiales.add(x);
    } else if (mat) {
      materiales.add(mat);
    }
  });
  materiales.forEach((mat) => {
    for (const valor of Object.values(mat)) {
      if (valor instanceof THREE.Texture) valor.dispose();
    }
    mat.dispose();
  });
}

/**
 * Elemento de una lista cuyo índice se conoce válido por construcción (patas,
 * orejas, eslabones...). Falla en voz alta en vez de devolver `undefined`.
 */
export function en<T>(lista: ArrayLike<T>, indice: number): T {
  const valor = lista[indice];
  if (valor === undefined) throw new RangeError(`Índice fuera de rango: ${indice}`);
  return valor;
}
