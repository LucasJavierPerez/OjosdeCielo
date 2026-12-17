import * as THREE from 'three';
import { alturaSuelo } from './terreno.js';
import { en } from './utilidades.js';

/** Hilo de lana que se desenrolla detrás del ovillo (tubo dinámico pegado al suelo). */
export class Hilo {
  readonly malla: THREE.Mesh;
  private readonly max: number;
  private readonly lados = 5;
  private readonly radio = 0.018;
  private readonly puntos: THREE.Vector3[] = [];
  private readonly geo: THREE.BufferGeometry;
  private readonly pos: Float32Array;
  private ultimo = new THREE.Vector3(1e9, 0, 1e9);
  private fase = 0;
  private sucio = true;

  constructor(color: THREE.ColorRepresentation, max = 150) {
    this.max = max;
    this.pos = new Float32Array(max * this.lados * 3);
    const indices: number[] = [];
    for (let i = 0; i < max - 1; i++) {
      for (let j = 0; j < this.lados; j++) {
        const a = i * this.lados + j;
        const b = i * this.lados + ((j + 1) % this.lados);
        const c = (i + 1) * this.lados + j;
        const d = (i + 1) * this.lados + ((j + 1) % this.lados);
        indices.push(a, c, b, b, c, d);
      }
    }
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setIndex(indices);
    const mat = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
    this.malla = new THREE.Mesh(this.geo, mat);
    this.malla.frustumCulled = false;
    this.geo.setDrawRange(0, 0);
  }

  /** Añade un punto cuando el ovillo avanzó lo suficiente. */
  registrar(x: number, z: number): void {
    const dx = x - this.ultimo.x;
    const dz = z - this.ultimo.z;
    if (dx * dx + dz * dz < 0.07 * 0.07) return;
    this.ultimo.set(x, 0, z);
    this.fase += 0.55;
    // ondulación lateral suave: la lana cae "con gracia"
    const nx = -dz;
    const nz = dx;
    const l = Math.hypot(nx, nz) || 1;
    const ond = Math.sin(this.fase) * 0.035;
    const px = x + (nx / l) * ond;
    const pz = z + (nz / l) * ond;
    this.puntos.push(new THREE.Vector3(px, alturaSuelo(px, pz) + 0.11, pz));
    if (this.puntos.length > this.max) this.puntos.shift();
    this.sucio = true;
  }

  /** Recoge lentamente el hilo desde la cola para que no se acumule. */
  recoger(dt: number, moviendo: boolean): void {
    if (moviendo || this.puntos.length < 3) return;
    this.acum += dt * 14;
    while (this.acum >= 1 && this.puntos.length > 2) {
      this.puntos.shift();
      this.acum -= 1;
      this.sucio = true;
    }
  }
  private acum = 0;

  /** Actualiza la geometría; `cabo` es la posición actual del ovillo. */
  actualizar(cabo: THREE.Vector3): void {
    const n = this.puntos.length;
    if (n < 2) {
      this.geo.setDrawRange(0, 0);
      return;
    }
    const total = n + 1;
    const tmp = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const lado = new THREE.Vector3();
    const arriba = new THREE.Vector3(0, 1, 0);
    const extremo = new THREE.Vector3(cabo.x, alturaSuelo(cabo.x, cabo.z) + 0.12, cabo.z);
    for (let i = 0; i < total && i < this.max; i++) {
      const p = i < n ? en(this.puntos, i) : extremo;
      const prev = i > 0 ? (i - 1 < n ? en(this.puntos, i - 1) : extremo) : p;
      const next = i < total - 1 ? (i + 1 < n ? en(this.puntos, i + 1) : extremo) : p;
      tan.subVectors(next, prev);
      if (tan.lengthSq() < 1e-8) tan.set(1, 0, 0);
      tan.normalize();
      lado.crossVectors(tan, arriba).normalize();
      const up = tmp.crossVectors(lado, tan).normalize();
      const r = this.radio * (i < 6 ? 0.4 + (i / 6) * 0.6 : 1);
      for (let j = 0; j < this.lados; j++) {
        const a = (j / this.lados) * Math.PI * 2;
        const ca = Math.cos(a) * r;
        const sa = Math.sin(a) * r;
        const o = (i * this.lados + j) * 3;
        this.pos[o] = p.x + lado.x * ca + up.x * sa;
        this.pos[o + 1] = p.y + lado.y * ca + up.y * sa;
        this.pos[o + 2] = p.z + lado.z * ca + up.z * sa;
      }
    }
    const segmentos = Math.min(total, this.max) - 1;
    this.geo.setDrawRange(0, segmentos * this.lados * 6);
    (this.geo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    this.geo.computeVertexNormals();
    this.sucio = false;
  }

  get necesitaActualizar(): boolean {
    return this.sucio;
  }

  vaciar(): void {
    this.puntos.length = 0;
    this.sucio = true;
    this.ultimo.set(1e9, 0, 1e9);
  }

  dispose(): void {
    this.geo.dispose();
    (this.malla.material as THREE.Material).dispose();
  }
}
