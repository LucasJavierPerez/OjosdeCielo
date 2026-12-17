import * as THREE from 'three';
import { alturaSuelo } from './terreno.js';
import { texturaAla } from './texturas.js';
import type { Actor, Mundo } from './tipos.js';
import { amortiguarAngulo } from './utilidades.js';

interface Mariposa {
  grupo: THREE.Group;
  alaI: THREE.Group;
  alaD: THREE.Group;
  cx: number;
  cz: number;
  ax: number;
  az: number;
  vel: number;
  fase: number;
  frecuencia: number;
  yaw: number;
  prev: THREE.Vector3;
}

/** Dos mariposas que trazan lazos orgánicos sobre las flores. */
export function crearMariposas(mundo: Mundo): Actor {
  const grupo = new THREE.Group();
  const texturas: THREE.Texture[] = [];
  const mats: THREE.Material[] = [];
  const geoms: THREE.BufferGeometry[] = [];

  const crear = (
    a: string,
    b: string,
    borde: string,
    cx: number,
    cz: number,
    ax: number,
    az: number,
    vel: number,
    fase: number,
  ): Mariposa => {
    const g = new THREE.Group();
    const tex = texturaAla(a, b, borde);
    texturas.push(tex);
    const matAla = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
    });
    mats.push(matAla);
    const geoAla = new THREE.PlaneGeometry(0.17, 0.17);
    geoAla.rotateX(Math.PI / 2);
    geoAla.translate(0.085, 0, 0);
    geoms.push(geoAla);

    const crearAla = (lado: 1 | -1): THREE.Group => {
      const piv = new THREE.Group();
      const m = new THREE.Mesh(geoAla, matAla);
      m.scale.x = lado;
      piv.add(m);
      const m2 = new THREE.Mesh(geoAla, matAla);
      m2.scale.set(0.7 * lado, 1, 0.7);
      m2.position.set(0, -0.001, -0.05);
      m2.rotation.y = lado * 0.5;
      piv.add(m2);
      return piv;
    };
    const alaD = crearAla(1);
    const alaI = crearAla(-1);
    g.add(alaD, alaI);

    const matCuerpo = new THREE.MeshBasicMaterial({ color: 0x2c2118 });
    mats.push(matCuerpo);
    const geoCuerpo = new THREE.CapsuleGeometry(0.009, 0.075, 3, 8);
    geoCuerpo.rotateX(Math.PI / 2);
    geoms.push(geoCuerpo);
    g.add(new THREE.Mesh(geoCuerpo, matCuerpo));
    grupo.add(g);
    return {
      grupo: g,
      alaI,
      alaD,
      cx,
      cz,
      ax,
      az,
      vel,
      fase,
      frecuencia: 15 + fase,
      yaw: 0,
      prev: new THREE.Vector3(),
    };
  };

  const lista = [
    crear('#ffc27a', '#ee7a4d', '#4a2a22', -1.2, 2.4, 2.4, 1.4, 0.55, 0.3),
    crear('#d4ecff', '#6aa6e0', '#2b3a58', 2.6, -0.4, 2.1, 1.7, 0.45, 1.9),
  ];

  const objetivo = new THREE.Vector3();

  return {
    grupo,
    actualizar(dt, t) {
      for (const b of lista) {
        const s = t * b.vel + b.fase * 5;
        const x = b.cx + Math.sin(s) * b.ax + Math.sin(s * 2.3) * 0.5;
        const z = b.cz + Math.sin(s * 1.7 + 1.0) * b.az;
        const y = alturaSuelo(x, z) + 0.95 + Math.sin(s * 2.9) * 0.28 + Math.sin(s * 1.1) * 0.15;
        objetivo.set(x, y, z);
        const dx = x - b.prev.x;
        const dz = z - b.prev.z;
        if (dt > 0 && dx * dx + dz * dz > 1e-8) {
          // el cuerpo mira hacia donde vuela (cuerpo modelado en +Z)
          b.yaw = amortiguarAngulo(b.yaw, Math.atan2(dx, dz), 6, dt);
        }
        b.prev.copy(objetivo);
        b.grupo.position.copy(objetivo);
        b.grupo.rotation.set(Math.sin(s * 2.9) * 0.2, b.yaw, Math.sin(s * 2.0) * 0.25, 'YXZ');
        const aleteo = mundo.reducido ? 0.25 : 1;
        const ang =
          (0.25 +
            (0.5 + 0.5 * Math.sin(t * b.frecuencia * (1 + 0.25 * Math.sin(t * 0.9)))) * 0.95) *
            aleteo +
          0.1;
        b.alaD.rotation.z = ang;
        b.alaI.rotation.z = -ang;
      }
    },
    dispose() {
      for (const x of texturas) {
        x.dispose();
      }
      for (const x of mats) {
        x.dispose();
      }
      for (const x of geoms) {
        x.dispose();
      }
    },
  };
}
