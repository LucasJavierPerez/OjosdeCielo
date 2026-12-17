import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { crearMaterialViento } from './pasto.js';
import { alturaSuelo, SEMI_X, SEMI_Z } from './terreno.js';
import type { Actor, Mundo } from './tipos.js';
import { crearAzar, en, entre, suavizar } from './utilidades.js';

interface TipoFlor {
  nombre: string;
  petalos: number;
  largo: number;
  ancho: number;
  inclinacion: number;
  petalo: string;
  centro: string;
  tam: number;
  cantidad: number;
}

const TIPOS: TipoFlor[] = [
  {
    nombre: 'baya',
    petalos: 6,
    largo: 0.1,
    ancho: 0.05,
    inclinacion: 0.75,
    petalo: '#9e2a6b',
    centro: '#f2c14e',
    tam: 1.0,
    cantidad: 190,
  },
  {
    nombre: 'coral',
    petalos: 5,
    largo: 0.085,
    ancho: 0.058,
    inclinacion: 0.35,
    petalo: '#f0805a',
    centro: '#5a2a1a',
    tam: 1.0,
    cantidad: 150,
  },
  {
    nombre: 'celeste',
    petalos: 5,
    largo: 0.055,
    ancho: 0.034,
    inclinacion: 0.2,
    petalo: '#a5cdf0',
    centro: '#f7e08a',
    tam: 1.0,
    cantidad: 170,
  },
  {
    nombre: 'margarita',
    petalos: 13,
    largo: 0.1,
    ancho: 0.02,
    inclinacion: 0.1,
    petalo: '#ffffff',
    centro: '#f0b92c',
    tam: 1.0,
    cantidad: 190,
  },
];

function geometriaFlor(t: TipoFlor): THREE.BufferGeometry {
  const partes: THREE.BufferGeometry[] = [];
  const petalo = new THREE.Color(t.petalo);
  const centro = new THREE.Color(t.centro);
  const pintar = (g: THREE.BufferGeometry, c: THREE.Color): THREE.BufferGeometry => {
    const n = g.getAttribute('position').count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  };
  for (let i = 0; i < t.petalos; i++) {
    const g = new THREE.SphereGeometry(1, 8, 6);
    g.scale(t.ancho, t.ancho * 0.28, t.largo * 0.5);
    g.translate(0, 0, t.largo * 0.5);
    g.rotateX(-t.inclinacion);
    g.rotateY((i / t.petalos) * Math.PI * 2);
    partes.push(pintar(g, petalo));
  }
  const c = new THREE.SphereGeometry(t.largo * 0.3, 10, 8);
  c.scale(1, 0.7, 1);
  c.translate(0, t.largo * 0.06, 0);
  partes.push(pintar(c, centro));
  const fusion = mergeGeometries(partes, false);
  for (const p of partes) {
    p.dispose();
  }
  if (!fusion) throw new Error('No se pudo fusionar la flor');
  return fusion;
}

export function crearFlores(mundo: Mundo): Actor {
  const azar = crearAzar(909);
  const grupo = new THREE.Group();
  const total = TIPOS.reduce((s, t) => s + t.cantidad, 0);

  // Parches de flores: centros agrupados, fuera de los claros de los personajes
  const centros: { x: number; z: number; r: number }[] = [];
  for (let i = 0; i < 16; i++) {
    const a = azar() * Math.PI * 2;
    const rr = 0.1 + Math.sqrt(azar()) * 0.5;
    centros.push({
      x: Math.cos(a) * rr * SEMI_X,
      z: Math.sin(a) * rr * SEMI_Z,
      r: entre(azar, 0.9, 2.2),
    });
  }
  const evitar = [
    { x: -2.9, z: 0.5, r: 1.2 },
    { x: 3.9, z: -0.8, r: 1.1 },
  ];

  // Tallos: un solo InstancedMesh
  const geoTallo = new THREE.CylinderGeometry(0.006, 0.011, 1, 5, 5, true);
  geoTallo.translate(0, 0.5, 0);
  const p = geoTallo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) + 0.06 * y * y);
  }
  const altTallo = new Float32Array(total);
  const faseTallo = new Float32Array(total);
  const matTallo = crearMaterialViento(mundo, false);
  const tallos = new THREE.InstancedMesh(geoTallo, matTallo, total);
  tallos.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const quat = new THREE.Quaternion();
  const qGiro = new THREE.Quaternion();
  const normal = new THREE.Vector3();
  const eje = new THREE.Vector3(0, 1, 0);
  const verdes = ['#5f8a3a', '#6f9b4a', '#7b9a3c'].map((c) => new THREE.Color(c));
  const col = new THREE.Color();

  const cabezas: { malla: THREE.InstancedMesh; geo: THREE.BufferGeometry; mat: THREE.Material }[] =
    [];
  let idxTallo = 0;

  for (const tipo of TIPOS) {
    const geo = geometriaFlor(tipo);
    const mat = crearMaterialViento(mundo, true);
    const malla = new THREE.InstancedMesh(geo, mat, tipo.cantidad);
    malla.frustumCulled = false;
    const altC = new Float32Array(tipo.cantidad);
    const faseC = new Float32Array(tipo.cantidad);
    let k = 0;
    let intentos = 0;
    while (k < tipo.cantidad && intentos < tipo.cantidad * 40) {
      intentos++;
      const c = en(centros, Math.floor(azar() * centros.length));
      const a = azar() * Math.PI * 2;
      const rd = Math.sqrt(azar()) * c.r;
      const x = c.x + Math.cos(a) * rd;
      const z = c.z + Math.sin(a) * rd * 0.8;
      if (Math.hypot(x / SEMI_X, z / SEMI_Z) > 0.8 || z > 5.2) continue;
      if (evitar.some((e) => Math.hypot(x - e.x, z - e.z) < e.r)) continue;
      const base = alturaSuelo(x, z);
      const altura =
        entre(azar, 0.3, 0.6) * (1 - suavizar(0.6, 0.85, Math.hypot(x / SEMI_X, z / SEMI_Z)) * 0.3);
      const yaw = azar() * Math.PI * 2;
      const fase = azar();

      // tallo
      dummy.position.set(x, base - 0.02, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, altura, 1);
      dummy.updateMatrix();
      tallos.setMatrixAt(idxTallo, dummy.matrix);
      col.copy(en(verdes, Math.floor(azar() * verdes.length)));
      tallos.setColorAt(idxTallo, col);
      altTallo[idxTallo] = altura;
      faseTallo[idxTallo] = fase;
      idxTallo++;

      // cabeza en la punta, mirando hacia la cámara con variación
      const lx = 0.06 * Math.cos(yaw);
      const lz = -0.06 * Math.sin(yaw);
      normal.set((azar() - 0.5) * 0.5, 1, 0.75 + azar() * 0.35).normalize();
      quat.setFromUnitVectors(eje, normal);
      qGiro.setFromAxisAngle(eje, azar() * Math.PI * 2);
      quat.multiply(qGiro);
      const esc = tipo.tam * entre(azar, 0.6, 0.85);
      dummy.position.set(x + lx, base + altura - 0.02, z + lz);
      dummy.quaternion.copy(quat);
      dummy.scale.setScalar(esc);
      dummy.updateMatrix();
      malla.setMatrixAt(k, dummy.matrix);
      const br = entre(azar, 0.92, 1.08);
      malla.setColorAt(k, col.setRGB(br, br, br));
      altC[k] = altura;
      faseC[k] = fase;
      k++;
    }
    malla.count = k;
    geo.setAttribute('aAlt', new THREE.InstancedBufferAttribute(altC, 1));
    geo.setAttribute('aFase', new THREE.InstancedBufferAttribute(faseC, 1));
    malla.instanceMatrix.needsUpdate = true;
    grupo.add(malla);
    cabezas.push({ malla, geo, mat });
  }

  tallos.count = idxTallo;
  geoTallo.setAttribute('aAlt', new THREE.InstancedBufferAttribute(altTallo, 1));
  geoTallo.setAttribute('aFase', new THREE.InstancedBufferAttribute(faseTallo, 1));
  grupo.add(tallos);

  return {
    grupo,
    actualizar() {
      /* animado por el shader de viento */
    },
    dispose() {
      geoTallo.dispose();
      matTallo.dispose();
      tallos.dispose();
      cabezas.forEach((c) => {
        c.geo.dispose();
        c.mat.dispose();
        c.malla.dispose();
      });
    },
  };
}
