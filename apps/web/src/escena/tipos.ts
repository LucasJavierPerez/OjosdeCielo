import type * as THREE from 'three';
import type { EmisorPolvo } from './particulas.js';

/** Todo elemento animado de la escena. */
export interface Actor {
  grupo: THREE.Object3D;
  actualizar(dt: number, t: number): void;
  dispose(): void;
}

export interface Viento {
  uTiempo: { value: number };
  uRafaga: { value: number };
  uAmplitud: { value: number };
}

/** Estado compartido entre actores: viento, empujadores de pasto y puntos de mirada. */
export interface Mundo {
  viento: Viento;
  /** x, z, radio, fuerza: el pasto se inclina alrededor de estos puntos. */
  empujadores: THREE.Vector4[];
  reducido: boolean;
  /** Píxeles por unidad de mundo a distancia 1 (para tamaño de partículas). */
  escalaPuntos: { value: number };
  polvo: EmisorPolvo;
  puntos: {
    perro: THREE.Vector3;
    perroVisible: boolean;
    ovillo: THREE.Vector3;
    ovilloVelocidad: number;
    cursor: THREE.Vector3;
    cursorReciente: number;
  };
}
