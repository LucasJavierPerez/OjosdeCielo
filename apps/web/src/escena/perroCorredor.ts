import * as THREE from 'three';
import {
  crearCadena,
  crearPata,
  crearSombra,
  elipsoide,
  matMate,
  type Pata,
  posePata,
} from './anatomia.js';
import { crearCabezaPerro } from './perroComun.js';
import { alturaSuelo, radioNorm } from './terreno.js';
import { texturaPelaje } from './texturas.js';
import type { Actor, Mundo } from './tipos.js';
import {
  amortiguar,
  amortiguarAngulo,
  crearAzar,
  en,
  entre,
  liberarObjeto,
  limitar,
  TAU,
} from './utilidades.js';

type Estado = 'oculto' | 'galope' | 'ladrar' | 'huida';

const ESCALA = 0.92;

/**
 * Perro dorado que entra por la izquierda, corre en arco, se detiene a ladrar
 * y se escapa a la derecha dentro de la bruma. Después vuelve a empezar.
 */
export function crearPerroCorredor(mundo: Mundo): Actor {
  const azar = crearAzar(2024);
  const grupo = new THREE.Group();
  const raiz = new THREE.Group();
  raiz.scale.setScalar(ESCALA);
  grupo.add(raiz);

  const texturas = [
    texturaPelaje('#dba24c', 3),
    texturaPelaje('#f3d9a2', 4),
    texturaPelaje('#b9772f', 5),
  ];
  const matCuerpo = matMate(0xffffff, texturas[0]);
  const matClaro = matMate(0xffffff, texturas[1]);
  const matOreja = matMate(0xffffff, texturas[2]);
  const matNariz = matMate(0x2b1d18);
  const matLengua = matMate(0xe58a8a);

  const cuerpo = new THREE.Group();
  raiz.add(cuerpo);
  const ALTO = 0.47;
  cuerpo.position.y = ALTO;

  cuerpo.add(elipsoide(0.15, 0.16, 0.34, matCuerpo));
  const pecho = elipsoide(0.165, 0.18, 0.17, matClaro);
  pecho.position.set(0, -0.01, 0.22);
  cuerpo.add(pecho);
  const cadera = elipsoide(0.155, 0.165, 0.2, matCuerpo);
  cadera.position.set(0, 0.0, -0.2);
  cuerpo.add(cadera);

  // cuello y cabeza
  const cuello = new THREE.Group();
  cuello.position.set(0, 0.11, 0.3);
  cuerpo.add(cuello);
  const cuelloMalla = elipsoide(0.09, 0.13, 0.095, matCuerpo);
  cuelloMalla.position.set(0, 0.07, 0.02);
  cuelloMalla.rotation.x = 0.5;
  cuello.add(cuelloMalla);
  const cab = crearCabezaPerro({
    matCraneo: matCuerpo,
    matHocico: matClaro,
    matOreja,
    matNariz,
    matLengua,
  });
  cab.cabeza.position.set(0, 0.17, 0.07);
  cuello.add(cab.cabeza);
  // mechones despeinados (look "scruffy")
  for (const [x, y, z, s] of [
    [0.09, -0.045, 0.0, 0.05],
    [-0.09, -0.045, 0.0, 0.05],
    [0, 0.1, 0.0, 0.045],
    [0.03, 0.098, -0.04, 0.04],
  ] as const) {
    const m = elipsoide(s, s * 1.25, s, matCuerpo);
    m.position.set(x, y, z);
    cab.cabeza.add(m);
  }
  const mechonPecho = elipsoide(0.07, 0.07, 0.06, matClaro);
  mechonPecho.position.set(0, -0.1, 0.1);
  cuerpo.add(mechonPecho);

  // cola
  const colaPivote = new THREE.Group();
  colaPivote.position.set(0, 0.08, -0.36);
  const colaBase = new THREE.Group();
  colaBase.rotation.x = -2.25;
  colaPivote.add(colaBase);
  const cadena = crearCadena(5, 0.075, 0.034, 0.024, matCuerpo, matClaro);
  colaBase.add(en(cadena, 0));
  cuerpo.add(colaPivote);

  // patas
  const patas: Pata[] = [];
  const crear = (x: number, y: number, z: number, grosor: number): Pata => {
    const p = crearPata({
      largoSup: 0.17,
      largoInf: 0.17,
      radio: grosor,
      mat: matCuerpo,
      matPie: matClaro,
    });
    p.raiz.position.set(x, y, z);
    cuerpo.add(p.raiz);
    patas.push(p);
    return p;
  };
  const dd = crear(0.088, -0.1, 0.22, 0.04); // delantera derecha
  const di = crear(-0.088, -0.1, 0.22, 0.04); // delantera izquierda
  const td = crear(0.095, -0.08, -0.22, 0.048); // trasera derecha
  const ti = crear(-0.095, -0.08, -0.22, 0.048); // trasera izquierda
  const fases = [0.0, 0.12, 0.5, 0.62];
  const lista = [dd, di, td, ti];

  const sombra = crearSombra(0.55, 0.38, 0.9);
  grupo.add(sombra);

  // --- estado ---
  let estado: Estado = 'oculto';
  let espera = 1.2;
  let ruta: THREE.CatmullRomCurve3 | null = null;
  let largo = 1;
  let sCentro = 0;
  let s = 0;
  let velocidad = 0;
  let amp = 0;
  let fase = 0;
  let yaw = 0;
  let giro = 0;
  let tEstado = 0;
  let parpadeo = 2 + azar() * 3;
  let tParpadeo = -1;
  let frente = azar() < 0.5;
  let acumPolvo = 0;
  let cabeceo = 0;
  let boca = 0;
  const pos = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  const generarRuta = (): void => {
    const z0 = frente ? entre(azar, 3.0, 3.4) : entre(azar, -2.9, -2.3);
    const bow = (frente ? 1 : -1) * entre(azar, 0.3, 0.7);
    const pts: THREE.Vector3[] = [];
    const n = 8;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const x = -15 + u * 30 + (i > 0 && i < n - 1 ? entre(azar, -0.5, 0.5) : 0);
      const z =
        z0 +
        bow * Math.sin(u * Math.PI) +
        (i > 0 && i < n - 1 ? entre(azar, -0.3, 0.3) : 0) +
        (frente ? 0.6 : -0.3) * Math.sin(u * TAU) * 0.4;
      pts.push(new THREE.Vector3(x, 0, z));
    }
    ruta = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    largo = ruta.getLength();
    // posición (distancia) del punto más cercano al centro de la escena
    let mejor = 1e9;
    for (let k = 0; k <= 200; k++) {
      const p = ruta.getPointAt(k / 200);
      const d = Math.abs(p.x - entre(azar, -0.8, 0.8));
      if (d < mejor && k / 200 > 0.35 && k / 200 < 0.65) {
        mejor = d;
        sCentro = (k / 200) * largo;
      }
    }
    s = 0;
    frente = !frente;
  };

  const pataMundo = new THREE.Vector3();
  let salto = 0;

  const animarPatas = (a: number): void => {
    // a: 0 parado → 1 galope completo
    for (let i = 0; i < 4; i++) {
      const ph = fase + en(fases, i);
      const sw = Math.sin(ph * TAU);
      const delantera = i < 2;
      const A = (delantera ? 0.85 : 0.7) * a;
      const reposo = delantera ? 0 : 0.12;
      let adelante = reposo * (1 - a) + A * sw + (delantera ? 0.1 : -0.05) * a;
      let flex =
        (delantera ? 0.15 : 0.25) * a +
        Math.max(0, Math.cos(ph * TAU)) * (delantera ? 1.15 : 1.3) * a;
      if (estado === 'ladrar') {
        const k = salto;
        if (delantera) {
          adelante += 0.7 * k;
          flex += 0.9 * k;
        } else {
          flex += 0.2 * k;
        }
      }
      posePata(en(lista, i), adelante, flex);
    }
  };

  const actualizar = (dt: number, t: number): void => {
    if (mundo.reducido) {
      grupo.visible = false;
      en(mundo.empujadores, 0).w = 0;
      mundo.puntos.perroVisible = false;
      return;
    }
    tEstado += dt;
    switch (estado) {
      case 'oculto':
        espera -= dt;
        velocidad = 0;
        if (espera <= 0) {
          generarRuta();
          estado = 'galope';
          tEstado = 0;
          velocidad = 3.3;
          grupo.visible = true;
          if (ruta) {
            const p = ruta.getPointAt(0);
            pos.copy(p);
            const tg = ruta.getTangentAt(0);
            yaw = Math.atan2(tg.x, tg.z);
          }
        }
        break;
      case 'galope': {
        const dist = sCentro - s;
        const objetivo = dist < 1.6 ? limitar(dist * 1.3, 0.0, 3.4) : 3.1 + 0.5 * Math.sin(t * 1.3);
        velocidad = amortiguar(velocidad, objetivo, 3, dt);
        if (dist < 0.1) {
          estado = 'ladrar';
          tEstado = 0;
          velocidad = 0;
        }
        break;
      }
      case 'ladrar':
        velocidad = 0;
        if (tEstado > 2.5) {
          estado = 'huida';
          tEstado = 0;
        }
        break;
      case 'huida':
        velocidad = amortiguar(velocidad, 5.4, 2.8, dt);
        if (s > largo - 0.2 || (ruta && radioNorm(pos.x, pos.z) > 1.1 && s > largo * 0.7)) {
          estado = 'oculto';
          espera = 3 + azar() * 2.5;
          grupo.visible = false;
          velocidad = 0;
        }
        break;
    }

    // avance por la ruta
    if (ruta && estado !== 'oculto') {
      s = Math.min(largo, s + velocidad * dt);
      const u = s / largo;
      ruta.getPointAt(u, pos);
      ruta.getTangentAt(Math.min(0.999, u), tan);
      const objetivoYaw = Math.atan2(tan.x, tan.z);
      const antes = yaw;
      if (estado === 'ladrar') {
        // mira un poco hacia la cámara mientras ladra
        yaw = amortiguarAngulo(yaw, 0.35, 3, dt);
      } else {
        yaw = amortiguarAngulo(yaw, objetivoYaw, 8, dt);
      }
      giro = amortiguar(giro, dt > 0 ? (yaw - antes) / dt : 0, 6, dt);
    }

    const movimiento = limitar(velocidad / 3.2, 0, 1.15);
    amp = amortiguar(amp, limitar(movimiento * 1.1, 0, 1), 10, dt);
    fase += dt * (velocidad / 1.0) * (velocidad > 0.2 ? 0.95 : 0.0);

    // ladrido: dos saltitos con la boca abierta
    salto = 0;
    let ladrando = 0;
    if (estado === 'ladrar') {
      for (const ini of [0.35, 1.05]) {
        const u = (tEstado - ini) / 0.5;
        if (u > 0 && u < 1) {
          salto = Math.sin(u * Math.PI);
          ladrando = Math.sin(u * Math.PI);
        }
      }
    }

    // cuerpo
    const suelo = alturaSuelo(pos.x, pos.z);
    const rebote = (0.05 * Math.sin(fase * TAU + 0.9) + 0.02) * amp + salto * 0.16;
    raiz.position.set(pos.x, suelo + rebote, pos.z);
    raiz.rotation.set(0, yaw, limitar(-giro * 0.07, -0.25, 0.25), 'YXZ');
    cuerpo.rotation.x = Math.sin(fase * TAU + 0.5) * 0.09 * amp - salto * 0.22;
    animarPatas(amp);

    // cabeza, mandíbula, orejas
    cabeceo = amortiguar(
      cabeceo,
      -0.08 * amp - ladrando * 0.35 + (estado === 'ladrar' ? -0.12 : 0),
      12,
      dt,
    );
    cab.cabeza.rotation.x = cabeceo - Math.sin(fase * TAU + 0.2) * 0.08 * amp;
    const jadeo = estado === 'ladrar' ? 0 : (0.14 + 0.06 * Math.sin(t * 9)) * (0.4 + amp);
    boca = amortiguar(boca, ladrando * 0.55 + jadeo, 14, dt);
    cab.mandibula.rotation.x = boca;
    cab.lengua.position.z = 0.075 + boca * 0.05;
    const flap = Math.sin(fase * TAU - 0.9);
    const orejaX = 0.2 + amp * (0.75 + 0.35 * flap) - ladrando * 0.15;
    cab.orejaD.rotation.set(orejaX, 0, 0.28 + amp * 0.35);
    cab.orejaI.rotation.set(orejaX, 0, -0.28 - amp * 0.35);

    // ojos
    parpadeo -= dt;
    if (parpadeo <= 0) {
      tParpadeo = 0;
      parpadeo = 2.5 + azar() * 4;
    }
    let cerrado = 0;
    if (tParpadeo >= 0) {
      tParpadeo += dt;
      cerrado = Math.sin(limitar(tParpadeo / 0.16, 0, 1) * Math.PI);
      if (tParpadeo > 0.16) tParpadeo = -1;
    }
    for (const o of cab.ojos) {
      o.parpadear(cerrado);
    }

    // cola: se agita siempre, mucho más al estar feliz
    const ritmo = estado === 'ladrar' ? 17 : 9 + amp * 3;
    colaPivote.rotation.y =
      Math.sin(t * ritmo) * (estado === 'ladrar' ? 0.65 : 0.3 + (1 - amp) * 0.15);
    colaBase.rotation.x = -2.25 + (1 - amp) * 0.35 + Math.sin(fase * TAU) * 0.1 * amp;
    for (let i = 1; i < cadena.length; i++) {
      en(cadena, i).rotation.x = -0.1 + Math.sin(t * ritmo - i * 0.7) * 0.07 + 0.1;
      en(cadena, i).rotation.y = Math.sin(t * ritmo - i * 0.9) * 0.14;
    }

    // sombra y pasto
    sombra.position.set(pos.x, suelo + 0.03, pos.z);
    sombra.rotation.z = -yaw;
    sombra.scale.set(1.1, 0.78, 1);
    (sombra.material as THREE.MeshBasicMaterial).opacity =
      estado === 'oculto' ? 0 : 0.9 - rebote * 2;
    const visible = estado !== 'oculto';
    en(mundo.empujadores, 0).set(pos.x, pos.z, 1.25, visible ? 1 : 0);
    mundo.puntos.perro.set(pos.x, suelo + 0.45, pos.z);
    mundo.puntos.perroVisible = visible && radioNorm(pos.x, pos.z) < 0.92;

    // polvo dorado y hojitas
    if (visible && velocidad > 1.8) {
      acumPolvo += dt;
      if (acumPolvo > 0.07) {
        acumPolvo = 0;
        for (const p of [td, ti]) {
          p.pie.getWorldPosition(pataMundo);
          if (pataMundo.y - suelo < 0.2)
            mundo.polvo.emitir(pataMundo.x, suelo + 0.05, pataMundo.z, 2, 0.9);
        }
      }
    }
    if (estado === 'ladrar' && salto > 0.95) {
      tmp.set(pos.x, suelo + 0.05, pos.z);
      mundo.polvo.emitir(tmp.x, tmp.y, tmp.z, 6, 1.1);
    }
  };

  grupo.visible = false;

  return {
    grupo,
    actualizar,
    dispose() {
      for (const x of texturas) {
        x.dispose();
      }
      liberarObjeto(grupo);
    },
  };
}
