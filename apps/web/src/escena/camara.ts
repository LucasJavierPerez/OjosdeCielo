import * as THREE from 'three';
import { alturaSuelo } from './terreno.js';
import { amortiguar, limitar } from './utilidades.js';

const OBJETIVO = new THREE.Vector3(0, 0.55, 0.6);
const MIRAR = new THREE.Vector3(0, 1.25, 0.2);
const RADIO = 10.2;
const YAW_MAX = (38 * Math.PI) / 180;
const PITCH_MIN = 0.24;
const PITCH_MAX = 0.56;
const PITCH_BASE = 0.37;
const FOV_BASE = 36;
const FOV_DENTRO = 48;

const easeInOut = (x: number): number => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

export interface Encuadre {
  /** Campo de visión vertical, en grados, de la vista de reposo. */
  fov: number;
  /** Cuánto se aleja la cámara respecto de la distancia de escritorio. */
  distancia: number;
}

/**
 * Encuadre según la forma de la pantalla. En horizontal, el de escritorio. En
 * vertical (celulares) hay que abrir el campo y alejar la cámara para que
 * entren a la vez el perro que descansa, el gato del ovillo y la gata dormida,
 * sin que se peguen a los bordes.
 */
export function encuadreSegunAspecto(aspecto: number): Encuadre {
  if (!(aspecto > 0) || aspecto >= 1) return { fov: FOV_BASE, distancia: 1 };
  const vertical = 1 - aspecto;
  return { fov: FOV_BASE + vertical * 18, distancia: 1 + vertical * 2 };
}

type Modo = 'libre' | 'entrando' | 'dentro';

/** Cámara orbital con arrastre amortiguado, paralaje sutil y travelling de entrada. */
export class ControlCamara {
  private yawObj = 0;
  private pitchObj = PITCH_BASE;
  private yaw = 0;
  private pitch = PITCH_BASE;
  private velYaw = 0;
  private arrastrando = false;
  private ultimoX = 0;
  private ultimoY = 0;
  private recorrido = 0;
  private tDown = 0;
  private parX = 0;
  private parY = 0;
  private parXObj = 0;
  private parYObj = 0;
  private intro = 0;
  private modo: Modo = 'libre';
  private dolly = 0;
  private encuadre: Encuadre = { fov: FOV_BASE, distancia: 1 };
  private tDolly = 0;
  private dur = 1;
  private readonly casa = new THREE.Vector3();
  private readonly dentro = new THREE.Vector3();
  private readonly miraCasa = new THREE.Vector3();
  private readonly miraDentro = new THREE.Vector3();
  private readonly desmontar: (() => void)[] = [];

  constructor(
    readonly camara: THREE.PerspectiveCamera,
    private readonly dom: HTMLElement,
    private readonly reducido: boolean,
    private readonly alClic: (x: number, y: number) => void,
    private readonly alMoverPuntero: (x: number, y: number) => void,
  ) {
    const abajo = (e: PointerEvent): void => {
      if (this.modo !== 'libre') return;
      this.arrastrando = true;
      this.ultimoX = e.clientX;
      this.ultimoY = e.clientY;
      this.recorrido = 0;
      this.tDown = performance.now();
      this.dom.setPointerCapture(e.pointerId);
      this.dom.dataset.arrastrando = 'true';
    };
    const mover = (e: PointerEvent): void => {
      this.parXObj = (e.clientX / window.innerWidth) * 2 - 1;
      this.parYObj = (e.clientY / window.innerHeight) * 2 - 1;
      this.alMoverPuntero(e.clientX, e.clientY);
      if (!this.arrastrando) return;
      const dx = e.clientX - this.ultimoX;
      const dy = e.clientY - this.ultimoY;
      this.ultimoX = e.clientX;
      this.ultimoY = e.clientY;
      this.recorrido += Math.abs(dx) + Math.abs(dy);
      const k = 0.0042;
      this.yawObj = limitar(this.yawObj - dx * k, -YAW_MAX, YAW_MAX);
      this.pitchObj = limitar(this.pitchObj + dy * 0.0025, PITCH_MIN, PITCH_MAX);
      this.velYaw = -dx * k * 60;
    };
    const arriba = (e: PointerEvent): void => {
      if (!this.arrastrando) return;
      this.arrastrando = false;
      this.dom.dataset.arrastrando = 'false';
      if (this.dom.hasPointerCapture(e.pointerId)) this.dom.releasePointerCapture(e.pointerId);
      const breve = performance.now() - this.tDown < 450;
      if (this.recorrido < 7 && breve) this.alClic(e.clientX, e.clientY);
      else this.yawObj = limitar(this.yawObj + this.velYaw * 0.12, -YAW_MAX, YAW_MAX);
    };
    const teclas = (e: KeyboardEvent): void => {
      if (this.modo !== 'libre') return;
      if (e.key === 'ArrowLeft') this.girar(-1);
      else if (e.key === 'ArrowRight') this.girar(1);
    };
    this.dom.addEventListener('pointerdown', abajo);
    window.addEventListener('pointermove', mover);
    this.dom.addEventListener('pointerup', arriba);
    this.dom.addEventListener('pointercancel', arriba);
    window.addEventListener('keydown', teclas);
    this.desmontar.push(
      () => this.dom.removeEventListener('pointerdown', abajo),
      () => window.removeEventListener('pointermove', mover),
      () => this.dom.removeEventListener('pointerup', arriba),
      () => this.dom.removeEventListener('pointercancel', arriba),
      () => window.removeEventListener('keydown', teclas),
    );
    this.intro = reducido ? 1 : 0;
    this.aplicar(0);
  }

  /** Adapta fov y distancia a la proporción del lienzo. */
  ajustarAspecto(aspecto: number): void {
    this.encuadre = encuadreSegunAspecto(aspecto);
    this.aplicar(0);
  }

  /** Gira un paso a la izquierda (-1) o a la derecha (+1). */
  girar(dir: number): void {
    this.yawObj = limitar(this.yawObj + dir * 0.32, -YAW_MAX, YAW_MAX);
  }

  /**
   * Travelling hacia adelante, rasante sobre el pasto, que dura `duracionS`
   * segundos. Con movimiento reducido la cámara no viaja: sólo se congela.
   */
  entrar(duracionS: number): void {
    this.modo = this.reducido ? 'dentro' : 'entrando';
    this.tDolly = 0;
    this.dur = Math.max(duracionS, 0.1);
    this.arrastrando = false;
    this.dom.dataset.arrastrando = 'false';
  }

  actualizar(dt: number, t: number): void {
    if (this.intro < 1) this.intro = Math.min(1, this.intro + dt / 2.6);

    if (this.modo === 'entrando') {
      this.tDolly += dt;
      const u = limitar(this.tDolly / this.dur, 0, 1);
      this.dolly = easeInOut(u);
      if (u >= 1) this.modo = 'dentro';
    }

    // inercia al soltar
    if (!this.arrastrando && this.modo === 'libre') {
      this.velYaw *= Math.exp(-5 * dt);
    }
    // suave deriva y paralaje solo si el usuario lo admite
    const vivo = !this.reducido && this.modo === 'libre' && !this.arrastrando;
    const parX = vivo ? this.parXObj : 0;
    const parY = vivo ? this.parYObj : 0;
    this.parX = amortiguar(this.parX, parX, 3, dt);
    this.parY = amortiguar(this.parY, parY, 3, dt);
    this.yaw = amortiguar(this.yaw, this.yawObj, 7, dt);
    this.pitch = amortiguar(this.pitch, this.pitchObj, 7, dt);
    this.aplicar(t);
  }

  private aplicar(t: number): void {
    const intro = easeInOut(this.intro);
    const deriva = this.reducido ? 0 : Math.sin(t * 0.21) * 0.012;
    const yaw = this.yaw + this.parX * 0.045 + deriva;
    const pitch = this.pitch - this.parY * 0.02 + (1 - intro) * 0.1;
    const radio = RADIO * this.encuadre.distancia + (1 - intro) * 2.2;
    const cp = Math.cos(pitch);
    this.casa.set(
      OBJETIVO.x + radio * Math.sin(yaw) * cp,
      OBJETIVO.y + radio * Math.sin(pitch),
      OBJETIVO.z + radio * Math.cos(yaw) * cp,
    );
    this.miraCasa.copy(MIRAR);
    this.miraCasa.x += Math.sin(yaw) * -0.4;

    const d = this.dolly;
    // destino del travelling: rasante sobre el pasto, siguiendo el giro actual
    this.dentro.set(this.casa.x * 0.1 + 0.5, 1.0, 3.1);
    this.miraDentro.set(0.2, 0.7, -2.5);
    const px = this.casa.x + (this.dentro.x - this.casa.x) * d;
    let py = this.casa.y + (this.dentro.y - this.casa.y) * d;
    const pz = this.casa.z + (this.dentro.z - this.casa.z) * d;
    py = Math.max(py, alturaSuelo(px, pz) + 0.85);
    this.camara.position.set(px, py, pz);
    this.camara.lookAt(
      this.miraCasa.x + (this.miraDentro.x - this.miraCasa.x) * d,
      this.miraCasa.y + (this.miraDentro.y - this.miraCasa.y) * d,
      this.miraCasa.z + (this.miraDentro.z - this.miraCasa.z) * d,
    );
    const fovBase = this.encuadre.fov;
    const fov = fovBase + (FOV_DENTRO - fovBase) * d;
    if (Math.abs(this.camara.fov - fov) > 1e-3) {
      this.camara.fov = fov;
      this.camara.updateProjectionMatrix();
    }
  }

  dispose(): void {
    for (const f of this.desmontar) {
      f();
    }
  }
}
