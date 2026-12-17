import * as THREE from 'three';
import { texturaNube } from './texturas.js';
import type { Actor } from './tipos.js';

/** Nubes tenues y un resplandor solar: apenas sugeridos sobre el cielo marfil. */
export function crearCielo(): Actor {
  const grupo = new THREE.Group();
  const texturas = [
    texturaNube(255, 255, 255),
    texturaNube(255, 226, 170),
    texturaNube(190, 232, 220),
  ];
  const materiales = texturas.map(
    (t, i) =>
      new THREE.SpriteMaterial({
        map: t,
        transparent: true,
        depthWrite: false,
        opacity: [0.9, 0.55, 0.5][i],
      }),
  );
  const nubes: THREE.Sprite[] = [];
  const config: [number, number, number, number, number][] = [
    [-14, 9, -24, 18, 0],
    [10, 11.5, -28, 24, 2],
    [26, 7, -22, 14, 0],
    [-30, 13, -30, 22, 2],
    [2, 15, -34, 26, 1],
    [-6, 6.5, -26, 12, 1],
  ];
  for (const [x, y, z, s, m] of config) {
    const sp = new THREE.Sprite(materiales[m]);
    sp.position.set(x, y, z);
    sp.scale.set(s, s * 0.5, 1);
    sp.renderOrder = -10;
    grupo.add(sp);
    nubes.push(sp);
  }
  return {
    grupo,
    actualizar(_dt, t) {
      nubes.forEach((n, i) => {
        n.position.x += Math.sin(t * 0.05 + i) * 0.0015;
      });
    },
    dispose() {
      for (const t of texturas) {
        t.dispose();
      }
      for (const m of materiales) {
        m.dispose();
      }
    },
  };
}
