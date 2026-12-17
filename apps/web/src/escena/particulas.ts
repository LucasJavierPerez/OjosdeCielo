import * as THREE from 'three';
import { crearAzar } from './utilidades.js';

const VERT = /* glsl */ `
attribute float aVida;
attribute float aTam;
attribute vec3 aColor;
uniform float uEscala;
varying float vVida;
varying vec3 vColor;
void main() {
  vVida = aVida;
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float k = sin(clamp(aVida, 0.0, 1.0) * 3.14159);
  gl_PointSize = aTam * uEscala * (0.45 + 0.55 * k) / max(0.2, -mv.z);
}`;

const FRAG = /* glsl */ `
varying float vVida;
varying vec3 vColor;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p) * 2.0;
  float a = smoothstep(1.0, 0.25, d) * smoothstep(0.0, 0.18, vVida) * 0.9;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor, a);
}`;

/** Pool de partículas: puffs de polen dorado y hojitas que levantan los personajes. */
export class EmisorPolvo {
  readonly puntos: THREE.Points;
  private readonly n: number;
  private readonly pos: Float32Array;
  private readonly vida: Float32Array;
  private readonly tam: Float32Array;
  private readonly col: Float32Array;
  private readonly vel: Float32Array;
  private readonly duracion: Float32Array;
  private cursor = 0;
  private readonly azar = crearAzar(404);
  private readonly geo: THREE.BufferGeometry;
  private readonly mat: THREE.ShaderMaterial;
  private readonly oro = new THREE.Color('#f5cf62');
  private readonly hoja = new THREE.Color('#b8d36a');

  constructor(escala: { value: number }, n = 260) {
    this.n = n;
    this.pos = new Float32Array(n * 3);
    this.vida = new Float32Array(n);
    this.tam = new Float32Array(n);
    this.col = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.duracion = new Float32Array(n).fill(1);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('aVida', new THREE.BufferAttribute(this.vida, 1));
    this.geo.setAttribute('aTam', new THREE.BufferAttribute(this.tam, 1));
    this.geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { uEscala: escala },
      transparent: true,
      depthWrite: false,
    });
    this.puntos = new THREE.Points(this.geo, this.mat);
    this.puntos.frustumCulled = false;
    this.puntos.renderOrder = 6;
  }

  emitir(x: number, y: number, z: number, cantidad: number, fuerza = 1): void {
    for (let k = 0; k < cantidad; k++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.n;
      const a = this.azar() * Math.PI * 2;
      const v = (0.25 + this.azar() * 0.7) * fuerza;
      this.pos[i * 3] = x + (this.azar() - 0.5) * 0.08;
      this.pos[i * 3 + 1] = y;
      this.pos[i * 3 + 2] = z + (this.azar() - 0.5) * 0.08;
      this.vel[i * 3] = Math.cos(a) * v;
      this.vel[i * 3 + 1] = (0.6 + this.azar() * 0.9) * fuerza;
      this.vel[i * 3 + 2] = Math.sin(a) * v;
      this.duracion[i] = 0.7 + this.azar() * 0.7;
      this.vida[i] = 1;
      this.tam[i] = 0.05 + this.azar() * 0.06;
      const c = this.azar() < 0.65 ? this.oro : this.hoja;
      this.col[i * 3] = c.r;
      this.col[i * 3 + 1] = c.g;
      this.col[i * 3 + 2] = c.b;
    }
  }

  actualizar(dt: number): void {
    for (let i = 0; i < this.n; i++) {
      const vida = (this.vida[i] ?? 0) - dt / (this.duracion[i] ?? 1);
      if ((this.vida[i] ?? 0) <= 0) continue;
      if (vida <= 0) {
        this.vida[i] = 0;
        this.tam[i] = 0;
        continue;
      }
      this.vida[i] = vida;
      const drag = Math.exp(-2.2 * dt);
      const o = i * 3;
      const vx = (this.vel[o] ?? 0) * drag;
      const vy = (this.vel[o + 1] ?? 0) * drag - 1.1 * dt;
      const vz = (this.vel[o + 2] ?? 0) * drag;
      this.vel[o] = vx;
      this.vel[o + 1] = vy;
      this.vel[o + 2] = vz;
      this.pos[o] = (this.pos[o] ?? 0) + vx * dt;
      this.pos[o + 1] = (this.pos[o + 1] ?? 0) + vy * dt;
      this.pos[o + 2] = (this.pos[o + 2] ?? 0) + vz * dt;
    }
    (this.geo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.getAttribute('aVida') as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.getAttribute('aTam') as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.getAttribute('aColor') as THREE.BufferAttribute).needsUpdate = true;
  }

  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
  }
}
