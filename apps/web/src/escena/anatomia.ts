import * as THREE from 'three';
import { aplicarNiebla } from './niebla.js';
import { texturaSombra } from './texturas.js';

/** Piezas reutilizables para esculpir personajes con siluetas suaves. */

const GEO_ESFERA = new THREE.SphereGeometry(1, 28, 18);

export function matMate(
  color: THREE.ColorRepresentation | null,
  mapa?: THREE.Texture | null,
): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ color: color ?? 0xffffff, map: mapa ?? null });
  return aplicarNiebla(m);
}

/** Elipsoide escalado (las normales siguen siendo suaves). */
export function elipsoide(rx: number, ry: number, rz: number, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(GEO_ESFERA, mat);
  m.scale.set(rx, ry, rz);
  return m;
}

/** Cápsula vertical colgando desde y=0 hacia abajo (largo total = largo). */
export function capsulaColgante(radio: number, largo: number, mat: THREE.Material): THREE.Mesh {
  const g = new THREE.CapsuleGeometry(radio, Math.max(0.001, largo - radio * 2), 6, 14);
  const m = new THREE.Mesh(g, mat);
  m.position.y = -largo / 2;
  return m;
}

export interface Pata {
  raiz: THREE.Group;
  rodilla: THREE.Group;
  pie: THREE.Mesh;
}

/** Pata articulada de dos segmentos. Rotación positiva de `adelante` lleva el pie hacia +Z. */
export function crearPata(o: {
  largoSup: number;
  largoInf: number;
  radio: number;
  mat: THREE.Material;
  matPie: THREE.Material;
}): Pata {
  const raiz = new THREE.Group();
  raiz.add(capsulaColgante(o.radio, o.largoSup + o.radio, o.mat));
  const rodilla = new THREE.Group();
  rodilla.position.y = -o.largoSup;
  rodilla.add(capsulaColgante(o.radio * 0.82, o.largoInf + o.radio * 0.8, o.mat));
  const pie = elipsoide(o.radio * 1.15, o.radio * 0.8, o.radio * 1.65, o.matPie);
  pie.position.set(0, -o.largoInf - o.radio * 0.2, o.radio * 0.55);
  rodilla.add(pie);
  raiz.add(rodilla);
  return { raiz, rodilla, pie };
}

export function posePata(p: Pata, adelante: number, flexion: number): void {
  p.raiz.rotation.x = -adelante;
  p.rodilla.rotation.x = flexion;
}

export interface Ojo {
  grupo: THREE.Group;
  /** 0 = abierto, 1 = cerrado */
  parpadear(valor: number): void;
}

export function crearOjo(
  radio: number,
  colorIris: THREE.ColorRepresentation,
  pupilaVertical = false,
): Ojo {
  const grupo = new THREE.Group();
  const esclera = aplicarNiebla(new THREE.MeshBasicMaterial({ color: colorIris }));
  const iris = elipsoide(radio, radio * 1.05, radio * 0.6, esclera);
  grupo.add(iris);
  const pupila = elipsoide(
    pupilaVertical ? radio * 0.28 : radio * 0.62,
    radio * 0.78,
    radio * 0.2,
    aplicarNiebla(new THREE.MeshBasicMaterial({ color: 0x1b1410 })),
  );
  pupila.position.z = radio * 0.42;
  grupo.add(pupila);
  const brillo = elipsoide(
    radio * 0.22,
    radio * 0.22,
    radio * 0.1,
    aplicarNiebla(new THREE.MeshBasicMaterial({ color: 0xffffff })),
  );
  brillo.position.set(radio * 0.28, radio * 0.34, radio * 0.58);
  grupo.add(brillo);
  return {
    grupo,
    parpadear(v: number) {
      grupo.scale.y = 1 - 0.92 * v;
    },
  };
}

/** Sombra blanda apoyada en el suelo. */
let texSombra: THREE.CanvasTexture | null = null;
export function crearSombra(rx: number, rz: number, opacidad = 1): THREE.Mesh {
  if (!texSombra) texSombra = texturaSombra();
  const mat = new THREE.MeshBasicMaterial({
    map: texSombra,
    transparent: true,
    depthWrite: false,
    opacity: opacidad,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  aplicarNiebla(mat, 0.6, 0.95);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx * 2, rz * 2, 1);
  m.renderOrder = 2;
  return m;
}

/** Cadena de segmentos para colas (cada hijo anida en el anterior). */
export function crearCadena(
  n: number,
  largoSeg: number,
  radioIni: number,
  radioFin: number,
  mat: THREE.Material,
  matPunta?: THREE.Material,
): THREE.Group[] {
  const segs: THREE.Group[] = [];
  let padre: THREE.Group | null = null;
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group();
    const r = radioIni + (radioFin - radioIni) * (i / Math.max(1, n - 1));
    const geo = new THREE.CapsuleGeometry(r, largoSeg, 4, 10);
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 0, largoSeg / 2);
    const mesh = new THREE.Mesh(geo, i === n - 1 && matPunta ? matPunta : mat);
    g.add(mesh);
    if (padre) {
      g.position.z = largoSeg;
      padre.add(g);
    }
    segs.push(g);
    padre = g;
  }
  return segs;
}
