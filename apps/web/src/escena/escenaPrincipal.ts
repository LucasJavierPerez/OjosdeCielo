import * as THREE from 'three';
import { ControlCamara } from './camara.js';
import { crearCielo } from './cielo.js';
import { crearGataSiamesa } from './gataSiamesa.js';
import { crearGatoLana } from './gatoLana.js';
import { EmisorPolvo } from './particulas.js';
import { crearPerroCorredor } from './perroCorredor.js';
import { crearPerroDescanso } from './perroDescanso.js';
import { crearPradera } from './pradera.js';
import { COLOR_MARFIL } from './terreno.js';
import type { Actor, Mundo } from './tipos.js';
import { limitar } from './utilidades.js';

/** Controles imperativos de la escena para la capa React. */
export interface EscenaHandle {
  /**
   * Levanta una ráfaga y avanza la cámara, rasante sobre el pasto, durante
   * `duracionMs` (el mismo tiempo que la portada tarda en despedirse).
   */
  entrar(duracionMs: number): void;
  /** Gira la cámara un paso a la izquierda (-1) o a la derecha (+1). */
  girar(delta: number): void;
  /** Libera el renderer, la geometría, los materiales, las texturas y los eventos. */
  destruir(): void;
}

/** Monta toda la escena Three.js sobre un canvas y devuelve un manejador. */
export function crearEscena(canvas: HTMLCanvasElement, reducido: boolean): EscenaHandle {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(new THREE.Color(COLOR_MARFIL), 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLOR_MARFIL);

  const camara = new THREE.PerspectiveCamera(36, 1, 0.1, 120);

  // ---------- luz pintada a mano ----------
  const hemi = new THREE.HemisphereLight(0xfff3d8, 0x9aae62, 2.5);
  scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xffdca2, 2.9);
  sol.position.set(-7, 9, 6);
  scene.add(sol);
  const rim = new THREE.DirectionalLight(0xffc7a1, 0.9);
  rim.position.set(6, 3.5, -8);
  scene.add(rim);

  // ---------- mundo compartido ----------
  const escalaPuntos = { value: 600 };
  const polvo = new EmisorPolvo(escalaPuntos);
  const mundo: Mundo = {
    viento: {
      uTiempo: { value: 0 },
      uRafaga: { value: 0 },
      uAmplitud: { value: reducido ? 0.3 : 1 },
    },
    empujadores: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)),
    reducido,
    escalaPuntos,
    polvo,
    puntos: {
      perro: new THREE.Vector3(),
      perroVisible: false,
      ovillo: new THREE.Vector3(1, 0.1, 2),
      ovilloVelocidad: 0,
      cursor: new THREE.Vector3(0, 0.5, 3),
      cursorReciente: 0,
    },
  };

  const cielo = crearCielo();
  const pradera = crearPradera(mundo);
  const perroDescanso = crearPerroDescanso(mundo);
  const gataSiamesa = crearGataSiamesa(mundo);
  const gato = crearGatoLana(mundo);
  const perroCorredor = crearPerroCorredor(mundo);
  const actores: Actor[] = [cielo, pradera, perroDescanso, gataSiamesa, gato, perroCorredor];
  for (const a of actores) {
    scene.add(a.grupo);
  }
  scene.add(polvo.puntos);

  // ---------- interacción ----------
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const planoCursor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.5);
  const punto = new THREE.Vector3();

  const aNdc = (x: number, y: number): void => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camara);
  };

  const alClic = (x: number, y: number): void => {
    aNdc(x, y);
    const golpe = raycaster.intersectObject(gato.zonaOvillo, false)[0];
    if (golpe) {
      gato.golpear(golpe.point);
      return;
    }
    if (raycaster.ray.intersectPlane(plano, punto)) {
      const o = gato.posicionOvillo();
      if (Math.hypot(punto.x - o.x, punto.z - o.z) < 1.7) gato.golpear(punto);
    }
  };

  const alMoverPuntero = (x: number, y: number): void => {
    aNdc(x, y);
    if (raycaster.ray.intersectPlane(planoCursor, punto)) {
      mundo.puntos.cursor.copy(punto);
      mundo.puntos.cursorReciente = 4;
    }
  };

  const control = new ControlCamara(camara, canvas, reducido, alClic, alMoverPuntero);

  // ---------- tamaño ----------
  const ajustar = (): void => {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    control.ajustarAspecto(camara.aspect);
    camara.updateProjectionMatrix();
    const alto = renderer.getDrawingBufferSize(new THREE.Vector2()).y;
    escalaPuntos.value = alto / (2 * Math.tan((camara.fov * Math.PI) / 360));
  };
  const observador = new ResizeObserver(ajustar);
  observador.observe(canvas);
  ajustar();

  // ---------- bucle ----------
  let raf = 0;
  let corriendo = false;
  let pausaVisible = false;
  let ultimo = 0;
  let t = 0;
  let rafaga = 0;
  let rafagaObj = 0;

  const cuadro = (ahora: number): void => {
    raf = requestAnimationFrame(cuadro);
    const dt = limitar((ahora - ultimo) / 1000, 0, 0.05);
    ultimo = ahora;
    t += dt;
    mundo.viento.uTiempo.value = t;
    // la ráfaga sube rápido y se disipa
    rafagaObj = rafagaObj > 0 ? Math.max(0, rafagaObj - dt * 0.9) : 0;
    rafaga += (rafagaObj - rafaga) * (1 - Math.exp(-6 * dt));
    mundo.viento.uRafaga.value = rafaga;
    mundo.puntos.cursorReciente = Math.max(0, mundo.puntos.cursorReciente - dt);

    control.actualizar(dt, t);
    for (const a of actores) {
      a.actualizar(dt, t);
    }
    polvo.actualizar(dt);
    escalaPuntos.value =
      renderer.getDrawingBufferSize(new THREE.Vector2()).y /
      (2 * Math.tan((camara.fov * Math.PI) / 360));
    renderer.render(scene, camara);
  };

  const iniciar = (): void => {
    if (corriendo || pausaVisible) return;
    corriendo = true;
    ultimo = performance.now();
    raf = requestAnimationFrame(cuadro);
  };
  const detener = (): void => {
    corriendo = false;
    cancelAnimationFrame(raf);
  };

  const alCambiarVisibilidad = (): void => {
    pausaVisible = document.hidden;
    if (pausaVisible) detener();
    else iniciar();
  };
  document.addEventListener('visibilitychange', alCambiarVisibilidad);
  pausaVisible = document.hidden;
  iniciar();

  const alPerderContexto = (e: Event): void => e.preventDefault();
  canvas.addEventListener('webglcontextlost', alPerderContexto);

  return {
    entrar(duracionMs) {
      rafagaObj = 1.7;
      rafaga = Math.max(rafaga, 0.6);
      control.entrar(duracionMs / 1000);
    },
    girar: (delta) => control.girar(delta),
    destruir() {
      detener();
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      canvas.removeEventListener('webglcontextlost', alPerderContexto);
      observador.disconnect();
      control.dispose();
      for (const actor of actores) {
        scene.remove(actor.grupo);
        actor.dispose();
      }
      polvo.dispose();
      scene.remove(polvo.puntos);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
