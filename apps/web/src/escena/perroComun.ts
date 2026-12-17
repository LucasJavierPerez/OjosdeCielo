import * as THREE from 'three';
import { crearOjo, elipsoide, type Ojo } from './anatomia.js';

export interface CabezaPerro {
  cabeza: THREE.Group;
  mandibula: THREE.Group;
  lengua: THREE.Mesh;
  orejaI: THREE.Group;
  orejaD: THREE.Group;
  ojos: Ojo[];
}

/** Cabeza de perro compartida por los dos perros (mira hacia +Z). */
export function crearCabezaPerro(o: {
  matCraneo: THREE.Material;
  matHocico: THREE.Material;
  matOreja: THREE.Material;
  matNariz: THREE.Material;
  matLengua: THREE.Material;
  colorOjo?: THREE.ColorRepresentation;
}): CabezaPerro {
  const cabeza = new THREE.Group();
  cabeza.add(elipsoide(0.115, 0.105, 0.12, o.matCraneo));

  const hocico = elipsoide(0.058, 0.05, 0.098, o.matHocico);
  hocico.position.set(0, -0.04, 0.118);
  cabeza.add(hocico);

  const nariz = elipsoide(0.031, 0.024, 0.022, o.matNariz);
  nariz.position.set(0, -0.022, 0.208);
  cabeza.add(nariz);

  const mandibula = new THREE.Group();
  mandibula.position.set(0, -0.072, 0.06);
  const mand = elipsoide(0.045, 0.019, 0.088, o.matHocico);
  mand.position.set(0, 0, 0.06);
  mandibula.add(mand);
  const lengua = elipsoide(0.028, 0.008, 0.062, o.matLengua);
  lengua.position.set(0, 0.014, 0.075);
  mandibula.add(lengua);
  cabeza.add(mandibula);

  const ojos: Ojo[] = [];
  for (const lado of [-1, 1]) {
    const ojo = crearOjo(0.021, o.colorOjo ?? 0x2a1a12);
    ojo.grupo.position.set(0.058 * lado, 0.036, 0.092);
    ojo.grupo.rotation.y = 0.45 * lado;
    cabeza.add(ojo.grupo);
    ojos.push(ojo);
  }

  const crearOreja = (lado: number): THREE.Group => {
    const piv = new THREE.Group();
    piv.position.set(0.088 * lado, 0.075, -0.02);
    const oreja = elipsoide(0.03, 0.1, 0.066, o.matOreja);
    oreja.position.y = -0.082;
    piv.add(oreja);
    cabeza.add(piv);
    return piv;
  };
  const orejaD = crearOreja(1);
  const orejaI = crearOreja(-1);

  return { cabeza, mandibula, lengua, orejaI, orejaD, ojos };
}
