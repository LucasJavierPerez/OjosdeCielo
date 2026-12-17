import * as THREE from 'three';
import {
  crearCadena,
  crearOjo,
  crearPata,
  crearSombra,
  elipsoide,
  matMate,
  type Ojo,
  posePata,
} from './anatomia.js';
import { Hilo } from './hilo.js';
import {
  alturaSuelo,
  COLOR_OVILLO,
  OBSTACULOS,
  POS_GATO_INICIAL,
  radioNorm,
  SEMI_X,
  SEMI_Z,
} from './terreno.js';
import { texturaColaTabby, texturaLana, texturaTabby } from './texturas.js';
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

export interface ActorGato extends Actor {
  /** Objeto invisible, algo más grande que el ovillo, para el raycaster. */
  zonaOvillo: THREE.Object3D;
  /** Golpea el ovillo con un impulso juguetón; `desde` es el punto tocado (el ovillo sale en dirección contraria). */
  golpear(desde?: THREE.Vector3): void;
  posicionOvillo(): THREE.Vector3;
}

type Estado = 'acechar' | 'golpear' | 'perseguir' | 'saltar';

const R_OVILLO = 0.12;
const ALTO = 0.275;

/** Gato atigrado que juega con un ovillo de lana baya y lo persigue por la pradera. */
export function crearGatoLana(mundo: Mundo): ActorGato {
  const azar = crearAzar(77);
  const grupo = new THREE.Group();
  const raiz = new THREE.Group();
  grupo.add(raiz);

  const texPelaje = texturaTabby();
  const texCola = texturaColaTabby();
  const texLana = texturaLana();
  const matCuerpo = matMate(0xffffff, texPelaje);
  const matCola = matMate(0xffffff, texCola);
  const matClaro = matMate(0xf4e3c4);
  const matRosa = matMate(0xe9a0a0);
  const matOscuro = matMate(0x4e2f18);

  // ---------- cuerpo ----------
  const cuerpo = new THREE.Group();
  cuerpo.position.y = ALTO;
  raiz.add(cuerpo);
  cuerpo.add(elipsoide(0.095, 0.1, 0.2, matCuerpo));
  const pecho = elipsoide(0.098, 0.105, 0.1, matCuerpo);
  pecho.position.set(0, -0.006, 0.14);
  cuerpo.add(pecho);
  const babero = elipsoide(0.06, 0.07, 0.06, matClaro);
  babero.position.set(0, -0.04, 0.2);
  cuerpo.add(babero);

  const trasera = new THREE.Group();
  trasera.position.set(0, 0, -0.1);
  cuerpo.add(trasera);
  const cadera = elipsoide(0.105, 0.11, 0.13, matCuerpo);
  cadera.position.z = -0.06;
  trasera.add(cadera);

  // ---------- cabeza ----------
  const cuello = new THREE.Group();
  cuello.position.set(0, 0.075, 0.2);
  cuerpo.add(cuello);
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 0.04, 0.05);
  cuello.add(cabeza);
  const cuelloMalla = elipsoide(0.065, 0.08, 0.07, matCuerpo);
  cuelloMalla.position.set(0, 0.0, -0.02);
  cuello.add(cuelloMalla);
  cabeza.add(elipsoide(0.088, 0.077, 0.077, matCuerpo));
  for (const lado of [-1, 1]) {
    const mejilla = elipsoide(0.04, 0.036, 0.04, matClaro);
    mejilla.position.set(0.05 * lado, -0.03, 0.05);
    cabeza.add(mejilla);
  }
  const hocico = elipsoide(0.036, 0.028, 0.032, matClaro);
  hocico.position.set(0, -0.026, 0.07);
  cabeza.add(hocico);
  const nariz = elipsoide(0.011, 0.008, 0.007, matRosa);
  nariz.position.set(0, -0.012, 0.099);
  cabeza.add(nariz);
  // marcas de la frente (la típica "M" del atigrado)
  for (const x of [-0.022, 0, 0.022]) {
    const marca = elipsoide(0.006, 0.026, 0.004, matOscuro);
    marca.position.set(x, 0.045, 0.066);
    marca.rotation.x = -0.5;
    cabeza.add(marca);
  }
  const ojos: Ojo[] = [];
  for (const lado of [-1, 1]) {
    const ojo = crearOjo(0.0175, 0x86d35e, true);
    ojo.grupo.position.set(0.04 * lado, 0.012, 0.064);
    ojo.grupo.rotation.y = 0.4 * lado;
    cabeza.add(ojo.grupo);
    ojos.push(ojo);
  }
  const geoOreja = new THREE.ConeGeometry(0.036, 0.08, 14);
  geoOreja.translate(0, 0.04, 0);
  const geoOrejaInt = new THREE.ConeGeometry(0.022, 0.056, 12);
  geoOrejaInt.translate(0, 0.028, 0);
  const orejas: THREE.Group[] = [];
  for (const lado of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(0.05 * lado, 0.06, -0.008);
    piv.rotation.z = -0.28 * lado;
    const o = new THREE.Mesh(geoOreja, matCuerpo);
    o.scale.z = 0.5;
    piv.add(o);
    const oi = new THREE.Mesh(geoOrejaInt, matRosa);
    oi.scale.z = 0.4;
    oi.position.set(0, 0.002, 0.014);
    piv.add(oi);
    cabeza.add(piv);
    orejas.push(piv);
  }
  const matBigote = new THREE.MeshBasicMaterial({
    color: 0xfff3dc,
    transparent: true,
    opacity: 0.8,
  });
  const geoBigote = new THREE.CylinderGeometry(0.0012, 0.0006, 0.1, 4);
  geoBigote.rotateZ(Math.PI / 2);
  geoBigote.translate(0.05, 0, 0);
  const bigotes: THREE.Mesh[] = [];
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(geoBigote, matBigote);
      b.position.set(0.02 * lado, -0.022 - i * 0.004, 0.086);
      b.rotation.y = lado === 1 ? -0.35 + i * 0.0 : Math.PI + 0.35;
      b.rotation.z = (i - 1) * 0.18 * lado;
      cabeza.add(b);
      bigotes.push(b);
    }
  }

  // ---------- cola ----------
  const colaPivote = new THREE.Group();
  colaPivote.position.set(0, 0.03, -0.17);
  const colaBase = new THREE.Group();
  colaBase.rotation.x = -2.1;
  colaPivote.add(colaBase);
  const cadena = crearCadena(7, 0.062, 0.024, 0.016, matCola);
  colaBase.add(en(cadena, 0));
  trasera.add(colaPivote);

  // ---------- patas ----------
  const mk = (x: number, y: number, z: number, padre: THREE.Object3D) => {
    const p = crearPata({
      largoSup: 0.115,
      largoInf: 0.105,
      radio: 0.029,
      mat: matCuerpo,
      matPie: matClaro,
    });
    p.raiz.position.set(x, y, z);
    padre.add(p.raiz);
    return p;
  };
  const dd = mk(0.062, -0.075, 0.14, cuerpo);
  const di = mk(-0.062, -0.075, 0.14, cuerpo);
  const td = mk(0.07, -0.06, -0.05, trasera);
  const ti = mk(-0.07, -0.06, -0.05, trasera);
  const patas = [dd, di, td, ti];
  const fasesTrote = [0, 0.5, 0.5, 0];

  const sombra = crearSombra(0.38, 0.24, 0.85);
  grupo.add(sombra);

  // ---------- ovillo ----------
  const geoOvillo = new THREE.SphereGeometry(R_OVILLO, 32, 22);
  const matOvillo = new THREE.MeshLambertMaterial({ color: 0xffffff, map: texLana });
  const ovillo = new THREE.Mesh(geoOvillo, matOvillo);
  const ovilloGrupo = new THREE.Group();
  ovilloGrupo.add(ovillo);
  grupo.add(ovilloGrupo);
  // un hilito suelto que sobresale
  const hiloCorto = new THREE.Mesh(
    new THREE.TorusGeometry(0.035, 0.007, 6, 16, Math.PI * 1.3),
    new THREE.MeshLambertMaterial({ color: COLOR_OVILLO }),
  );
  hiloCorto.position.set(0.07, 0.07, 0.07);
  hiloCorto.rotation.set(0.6, 0.5, 0.2);
  ovillo.add(hiloCorto);
  const zonaOvillo = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 10, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  grupo.add(zonaOvillo);
  const sombraOvillo = crearSombra(0.2, 0.2, 0.8);
  grupo.add(sombraOvillo);
  const hilo = new Hilo(0xc2428a);
  grupo.add(hilo.malla);

  // ---------- estado ----------
  const gato = new THREE.Vector2(POS_GATO_INICIAL.x, POS_GATO_INICIAL.z);
  const bola = new THREE.Vector2(gato.x + 0.1, gato.y + 0.55);
  const vel = new THREE.Vector2(0, 0);
  const qDelta = new THREE.Quaternion();
  const eje = new THREE.Vector3();
  const posOvillo3 = new THREE.Vector3();
  let yaw = 0.2;
  let velocidad = 0;
  let fase = 0;
  let estado: Estado = 'acechar';
  let tEstado = 0;
  let duracionAcecho = 1.5;
  let agacho = 0;
  let meneo = 0;
  let golpeado = false;
  let dirBate = new THREE.Vector2(1, 0);
  let emocion = 0; // 0..1: se activa al tocar el ovillo
  let squash = 0;
  let saltoIni = new THREE.Vector2();
  let saltoFin = new THREE.Vector2();
  let parpadeo = 2;
  let tParpadeo = -1;
  let acumRastro = 0;
  let cabezaYaw = 0;
  let cabezaPitch = 0;
  let proxOrejas = 3;
  let tOreja = -1;
  let ladoOreja = 0;
  let proximoDestino = new THREE.Vector2(1.5, 2.0);

  const elegirDestino = (): void => {
    for (let i = 0; i < 12; i++) {
      const x = entre(azar, -0.9, 3.0);
      const z = entre(azar, 0.2, 2.5);
      if (Math.hypot(x - bola.x, z - bola.y) > 2.2) {
        proximoDestino = new THREE.Vector2(x, z);
        return;
      }
    }
    proximoDestino = new THREE.Vector2(1.2, 1.4);
  };

  const darImpulso = (dir: THREE.Vector2, fuerza: number): void => {
    vel.copy(dir).normalize().multiplyScalar(fuerza);
    squash = 1;
    if (!mundo.reducido)
      mundo.polvo.emitir(bola.x, alturaSuelo(bola.x, bola.y) + 0.1, bola.y, 6, 0.9);
  };

  const golpear = (desde?: THREE.Vector3): void => {
    const dir = new THREE.Vector2();
    if (desde) {
      dir.set(bola.x - desde.x, bola.y - desde.z);
      if (dir.lengthSq() < 0.01) dir.set(azar() - 0.5, azar() - 0.5);
      // un poco hacia el centro de juego para que no se escape del cuadro
      elegirDestino();
      dir
        .normalize()
        .multiplyScalar(0.6)
        .add(
          new THREE.Vector2(proximoDestino.x - bola.x, proximoDestino.y - bola.y)
            .normalize()
            .multiplyScalar(0.55),
        );
    } else {
      dir.set(azar() - 0.5, azar() - 0.5);
    }
    if (dir.lengthSq() < 1e-4) dir.set(1, 0);
    darImpulso(dir, entre(azar, 3.6, 4.6));
    emocion = 1;
    estado = 'perseguir';
    tEstado = 0;
  };

  const actualizar = (dt: number, t: number): void => {
    tEstado += dt;
    emocion = Math.max(0, emocion - dt / 5);
    const velBola = vel.length();

    // ---------- física del ovillo ----------
    if (velBola > 0.001) {
      bola.addScaledVector(vel, dt);
      const pasos = Math.hypot(vel.x, vel.y) * dt;
      // obstáculos blandos
      for (const o of OBSTACULOS) {
        const dx = bola.x - o.x;
        const dz = bola.y - o.z;
        const d = Math.hypot(dx, dz);
        const lim = o.r + R_OVILLO;
        if (d < lim && d > 1e-4) {
          const nx = dx / d;
          const nz = dz / d;
          bola.set(o.x + nx * lim, o.z + nz * lim);
          const dot = vel.x * nx + vel.y * nz;
          if (dot < 0) vel.set(vel.x - 1.7 * dot * nx, vel.y - 1.7 * dot * nz);
        }
      }
      // borde de la zona de juego
      const rn = radioNorm(bola.x, bola.y);
      if (rn > 0.5) {
        const nx = bola.x / (SEMI_X * SEMI_X);
        const nz = bola.y / (SEMI_Z * SEMI_Z);
        const l = Math.hypot(nx, nz) || 1;
        const dot = vel.x * (nx / l) + vel.y * (nz / l);
        if (dot > 0) vel.set(vel.x - 1.8 * dot * (nx / l), vel.y - 1.8 * dot * (nz / l));
        bola.multiplyScalar(0.5 / rn + 1e-4 > 1 ? 1 : 0.5 / rn);
      }
      if (bola.y < -2.4) {
        bola.y = -2.4;
        vel.y = Math.abs(vel.y) * 0.7;
      } else if (bola.y > 2.7) {
        bola.y = 2.7;
        vel.y = -Math.abs(vel.y) * 0.7;
      }
      vel.multiplyScalar(Math.exp(-0.95 * dt));
      if (vel.length() < 0.1) vel.set(0, 0);
      if (pasos > 0) {
        const dir = vel.lengthSq() > 1e-6 ? vel.clone().normalize() : new THREE.Vector2(0, 0);
        eje.set(dir.y, 0, -dir.x);
        if (eje.lengthSq() > 1e-6) {
          qDelta.setFromAxisAngle(eje.normalize(), pasos / R_OVILLO);
          ovillo.quaternion.premultiply(qDelta);
        }
      }
      hilo.registrar(bola.x, bola.y);
      acumRastro += dt;
      if (velBola > 2 && acumRastro > 0.1 && !mundo.reducido) {
        acumRastro = 0;
        mundo.polvo.emitir(bola.x, alturaSuelo(bola.x, bola.y) + 0.05, bola.y, 1, 0.5);
      }
    }
    squash = Math.max(0, squash - dt * 4);
    const sq = squash * 0.2;
    ovillo.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    const sueloBola = alturaSuelo(bola.x, bola.y);
    ovilloGrupo.position.set(bola.x, sueloBola + R_OVILLO * (1 - sq * 0.9) - 0.01, bola.y);
    zonaOvillo.position.set(bola.x, sueloBola + 0.15, bola.y);
    sombraOvillo.position.set(bola.x, sueloBola + 0.03, bola.y);
    hilo.recoger(dt, velBola > 0.05);
    if (velBola > 0.05 || hilo.necesitaActualizar) {
      posOvillo3.set(bola.x, sueloBola, bola.y);
      hilo.actualizar(posOvillo3);
    }
    posOvillo3.set(bola.x, sueloBola + R_OVILLO, bola.y);

    // ---------- máquina de estados del gato ----------
    const haciaBola = new THREE.Vector2(bola.x - gato.x, bola.y - gato.y);
    const dist = haciaBola.length();
    const anguloBola = Math.atan2(haciaBola.x, haciaBola.y);
    let objetivoVel = 0;
    const objetivoYaw = anguloBola;
    let alzarPata = 0;
    let saltoAltura = 0;
    let saltoAdelante = 0;
    const DIST_BATE = 0.52;

    switch (estado) {
      case 'acechar': {
        if (velBola > 0.9 || dist > 0.95) {
          estado = 'perseguir';
          tEstado = 0;
          break;
        }
        if (dist > DIST_BATE + 0.08) {
          // ajusta la distancia con pasitos
          objetivoVel = 0.5;
        }
        if (tEstado > duracionAcecho) {
          estado = 'golpear';
          tEstado = 0;
          golpeado = false;
          elegirDestino();
          const cara = new THREE.Vector2(Math.sin(anguloBola), Math.cos(anguloBola));
          const haciaDestino = new THREE.Vector2(
            proximoDestino.x - bola.x,
            proximoDestino.y - bola.y,
          ).normalize();
          dirBate = cara.multiplyScalar(0.45).add(haciaDestino.multiplyScalar(0.55)).normalize();
        }
        break;
      }
      case 'golpear': {
        const u = tEstado / 0.62;
        alzarPata =
          u < 0.5
            ? Math.sin((u / 0.5) * Math.PI * 0.5)
            : Math.cos(((u - 0.5) / 0.5) * Math.PI * 0.5);
        if (!golpeado && tEstado > 0.34) {
          golpeado = true;
          darImpulso(dirBate, entre(azar, 3.4, 4.5));
        }
        if (tEstado > 0.62) {
          estado = 'perseguir';
          tEstado = 0;
        }
        break;
      }
      case 'perseguir': {
        const rapido = 1 + emocion * 0.35;
        const quieto = velBola < 0.7;
        objetivoVel = limitar((dist - DIST_BATE) * 3.4, 0, 3.4 * rapido);
        if (quieto && dist < DIST_BATE + 0.1) {
          estado = 'acechar';
          tEstado = 0;
          duracionAcecho = entre(azar, 1.1, 2.0);
          objetivoVel = 0;
        } else if (quieto && dist < 1.25 && dist > 0.8 && azar() < 0.6 * dt * 6) {
          estado = 'saltar';
          tEstado = 0;
          saltoIni = gato.clone();
          const dir = haciaBola.clone().normalize();
          saltoFin = new THREE.Vector2(bola.x - dir.x * DIST_BATE, bola.y - dir.y * DIST_BATE);
        }
        break;
      }
      case 'saltar': {
        const u = limitar(tEstado / 0.5, 0, 1);
        gato.set(
          saltoIni.x + (saltoFin.x - saltoIni.x) * u,
          saltoIni.y + (saltoFin.y - saltoIni.y) * u,
        );
        saltoAltura = Math.sin(u * Math.PI) * 0.26;
        saltoAdelante = Math.sin(u * Math.PI);
        objetivoVel = 0;
        if (u >= 1) {
          estado = 'acechar';
          tEstado = 0;
          duracionAcecho = entre(azar, 0.8, 1.4);
          if (!mundo.reducido)
            mundo.polvo.emitir(gato.x, alturaSuelo(gato.x, gato.y) + 0.05, gato.y, 5, 0.8);
        }
        break;
      }
    }

    // movimiento
    if (estado !== 'saltar') {
      velocidad = amortiguar(velocidad, objetivoVel, 9, dt);
      yaw = amortiguarAngulo(yaw, objetivoYaw, estado === 'acechar' ? 6 : 10, dt);
      if (velocidad > 0.01) {
        gato.x += Math.sin(yaw) * velocidad * dt;
        gato.y += Math.cos(yaw) * velocidad * dt;
      }
    } else {
      yaw = amortiguarAngulo(yaw, anguloBola, 12, dt);
    }
    fase += dt * velocidad * 1.9;

    // agachado y meneo de caderas al acechar
    const quiereAgachar = estado === 'acechar' ? 1 : estado === 'golpear' ? 0.55 : 0;
    agacho = amortiguar(agacho, quiereAgachar, 7, dt);
    const quiereMeneo = estado === 'acechar' ? limitar((tEstado - 0.2) / 0.7, 0, 1) : 0;
    meneo = amortiguar(meneo, quiereMeneo, 8, dt);

    // ---------- pose ----------
    const suelo = alturaSuelo(gato.x, gato.y);
    const trote = limitar(velocidad / 2.6, 0, 1);
    const rebote = Math.abs(Math.sin(fase * TAU)) * 0.025 * trote;
    raiz.position.set(gato.x, suelo + rebote + saltoAltura, gato.y);
    raiz.rotation.y = yaw;
    cuerpo.position.y = ALTO - agacho * 0.065 - 0;
    cuerpo.rotation.x =
      agacho * 0.16 - saltoAdelante * 0.35 + Math.sin(fase * TAU * 2) * 0.03 * trote;
    cuerpo.rotation.z = alzarPata * -0.1;
    trasera.rotation.y = Math.sin(t * 17) * 0.17 * meneo;
    trasera.position.y = meneo * 0.012 * Math.sin(t * 34);

    for (let i = 0; i < 4; i++) {
      const delantera = i < 2;
      const ph = fase + en(fasesTrote, i);
      const sw = Math.sin(ph * TAU);
      let adelante = sw * (delantera ? 0.62 : 0.55) * trote;
      let flex = (0.15 + Math.max(0, Math.cos(ph * TAU)) * 1.0) * trote;
      // agachado
      adelante = adelante * (1 - agacho) + (delantera ? 0.25 : 0.65) * agacho;
      flex = flex * (1 - agacho) + (delantera ? 1.05 : 1.25) * agacho;
      // salto
      adelante += (delantera ? 0.95 : -0.7) * saltoAdelante;
      flex += (delantera ? 0.2 : 0.5) * saltoAdelante;
      if (i === 0 && alzarPata > 0) {
        // la pata derecha se levanta y barre hacia el ovillo
        adelante = adelante * (1 - alzarPata) + (0.5 + 1.0 * alzarPata) * alzarPata;
        flex = flex * (1 - alzarPata) + 0.55 * alzarPata;
        dd.raiz.rotation.z = -0.35 * alzarPata * Math.sin(tEstado * 14);
      } else if (i === 0) {
        dd.raiz.rotation.z = 0;
      }
      posePata(en(patas, i), adelante, flex);
    }

    // cabeza: mira siempre al ovillo
    const relYaw = limitar(Math.atan2(haciaBola.x, haciaBola.y) - yaw, -0.9, 0.9);
    const objetivoPitch =
      limitar(Math.atan2(0.2, dist + 0.05) * 0.8 - 0.1, -0.2, 0.5) * (0.6 + agacho * 0.6);
    cabezaYaw = amortiguar(cabezaYaw, estado === 'saltar' ? 0 : relYaw, 10, dt);
    cabezaPitch = amortiguar(cabezaPitch, objetivoPitch - saltoAdelante * 0.2, 8, dt);
    cabeza.rotation.set(cabezaPitch, cabezaYaw, Math.sin(t * 1.7) * 0.02);
    // bigotes tiemblan sutilmente
    bigotes.forEach((b, i) => {
      b.rotation.x = Math.sin(t * 5 + i) * 0.03;
    });

    // orejas: giran hacia el ovillo, se pegan al saltar, una se mueve de vez en cuando
    proxOrejas -= dt;
    if (proxOrejas <= 0) {
      tOreja = 0;
      ladoOreja = azar() < 0.5 ? 0 : 1;
      proxOrejas = entre(azar, 3, 7);
    }
    let twitch = 0;
    if (tOreja >= 0) {
      tOreja += dt;
      twitch = Math.sin(limitar(tOreja / 0.25, 0, 1) * Math.PI * 3) * (1 - tOreja / 0.25);
      if (tOreja > 0.25) tOreja = -1;
    }
    const pegadas = 0.45 * saltoAdelante + 0.25 * agacho;
    en(orejas, 0).rotation.z = 0.28 + pegadas + (ladoOreja === 0 ? twitch * 0.35 : 0);
    en(orejas, 1).rotation.z = -0.28 - pegadas - (ladoOreja === 1 ? twitch * 0.35 : 0);
    en(orejas, 0).rotation.x = -0.1 + cabezaYaw * 0.15;
    en(orejas, 1).rotation.x = -0.1 - cabezaYaw * 0.15;

    // parpadeo
    parpadeo -= dt;
    if (parpadeo <= 0) {
      tParpadeo = 0;
      parpadeo = entre(azar, 2, 5);
    }
    let cerrado = 0;
    if (tParpadeo >= 0) {
      tParpadeo += dt;
      cerrado = Math.sin(limitar(tParpadeo / 0.18, 0, 1) * Math.PI);
      if (tParpadeo > 0.18) tParpadeo = -1;
    }
    for (const o of ojos) {
      o.parpadear(cerrado);
    }

    // cola: erguida al trotar, baja y barriendo al acechar
    const baja = agacho;
    const ritmo = estado === 'acechar' ? 7 : 3.2 + trote * 3;
    colaPivote.rotation.y = Math.sin(t * ritmo) * (0.25 + baja * 0.55);
    colaBase.rotation.x = -2.1 * (1 - baja) - 2.75 * baja + Math.sin(fase * TAU) * 0.08 * trote;
    for (let i = 1; i < cadena.length; i++) {
      en(cadena, i).rotation.x =
        (i < 4 ? -0.1 : 0.14) * (1 - baja) + Math.sin(t * ritmo - i * 0.6) * 0.1;
      en(cadena, i).rotation.y = Math.sin(t * ritmo * 0.8 - i * 0.7) * (0.12 + baja * 0.1);
    }

    sombra.position.set(gato.x, suelo + 0.03, gato.y);
    sombra.rotation.z = -yaw;
    sombra.scale.set(0.78, 0.5, 1);

    // pasto y puntos de mirada
    en(mundo.empujadores, 1).set(gato.x, gato.y, 0.8, 0.8);
    en(mundo.empujadores, 2).set(bola.x, bola.y, 0.5, 0.7);
    mundo.puntos.ovillo.copy(posOvillo3);
    mundo.puntos.ovilloVelocidad = vel.length();
  };

  return {
    grupo,
    zonaOvillo,
    golpear,
    posicionOvillo: () => posOvillo3,
    actualizar,
    dispose() {
      hilo.dispose();
      for (const x of [texPelaje, texCola, texLana]) {
        x.dispose();
      }
      matBigote.dispose();
      geoBigote.dispose();
      liberarObjeto(grupo);
    },
  };
}
