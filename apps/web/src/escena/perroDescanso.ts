import * as THREE from 'three';
import { crearCadena, crearSombra, elipsoide, matMate } from './anatomia.js';
import { crearCabezaPerro } from './perroComun.js';
import { alturaSuelo, POS_PERRO_DESCANSO } from './terreno.js';
import { texturaManchada, texturaPano, texturaPelaje } from './texturas.js';
import type { Actor, Mundo } from './tipos.js';
import { amortiguar, crearAzar, en, entre, liberarObjeto, limitar } from './utilidades.js';

/** Perro blanco y caramelo recostado con el pañuelo menta de Ojos de Cielo. */
export function crearPerroDescanso(mundo: Mundo): Actor {
  const azar = crearAzar(515);
  const grupo = new THREE.Group();
  const raiz = new THREE.Group();
  raiz.position.set(
    POS_PERRO_DESCANSO.x,
    alturaSuelo(POS_PERRO_DESCANSO.x, POS_PERRO_DESCANSO.z),
    POS_PERRO_DESCANSO.z,
  );
  raiz.rotation.y = 0.55;
  raiz.scale.setScalar(1.05);
  grupo.add(raiz);

  const texManchas = texturaManchada();
  const texCaramelo = texturaPelaje('#c68545', 11);
  const texBlanco = texturaPelaje('#f8f1e3', 12);
  const texPano = texturaPano();
  const matManchas = matMate(0xffffff, texManchas);
  const matCaramelo = matMate(0xffffff, texCaramelo);
  const matBlanco = matMate(0xffffff, texBlanco);
  const matNariz = matMate(0x2b1d18);
  const matLengua = matMate(0xe58a8a);
  const matPano = new THREE.MeshLambertMaterial({ map: texPano, side: THREE.DoubleSide });
  const matPanoOscuro = matMate(0x2f9f8b);

  // ---------- cuerpo recostado ----------
  const torso = new THREE.Group();
  torso.position.set(0, 0.14, -0.02);
  raiz.add(torso);
  torso.add(elipsoide(0.17, 0.14, 0.36, matManchas));
  const pecho = new THREE.Group();
  pecho.position.set(0, 0.17, 0.2);
  raiz.add(pecho);
  pecho.add(elipsoide(0.16, 0.15, 0.17, matBlanco));

  for (const lado of [-1, 1]) {
    const anca = elipsoide(0.12, 0.12, 0.2, lado > 0 ? matCaramelo : matManchas);
    anca.position.set(0.12 * lado, 0.12, -0.2);
    raiz.add(anca);
    const patita = elipsoide(0.05, 0.035, 0.11, matBlanco);
    patita.position.set(0.13 * lado, 0.04, -0.03);
    raiz.add(patita);
    const antebrazo = elipsoide(0.042, 0.04, 0.2, matBlanco);
    antebrazo.position.set(0.09 * lado, 0.045, 0.38);
    raiz.add(antebrazo);
    const pata = elipsoide(0.05, 0.036, 0.065, matBlanco);
    pata.position.set(0.09 * lado, 0.036, 0.55);
    raiz.add(pata);
  }

  // ---------- cuello y cabeza (con seguimiento) ----------
  const cuelloPivote = new THREE.Group();
  cuelloPivote.position.set(0, 0.28, 0.3);
  raiz.add(cuelloPivote);
  const cuelloMalla = elipsoide(0.1, 0.14, 0.1, matBlanco);
  cuelloMalla.position.set(0, 0.07, 0.0);
  cuelloMalla.rotation.x = 0.25;
  cuelloPivote.add(cuelloMalla);
  const cab = crearCabezaPerro({
    matCraneo: matBlanco,
    matHocico: matBlanco,
    matOreja: matCaramelo,
    matNariz,
    matLengua,
    colorOjo: 0x3a2417,
  });
  cab.cabeza.position.set(0, 0.17, 0.08);
  cuelloPivote.add(cab.cabeza);
  const parche = elipsoide(0.058, 0.062, 0.05, matCaramelo);
  parche.position.set(0.075, 0.05, 0.07);
  cab.cabeza.add(parche);
  const mancha2 = elipsoide(0.03, 0.026, 0.026, matCaramelo);
  mancha2.position.set(-0.03, -0.05, 0.19);
  cab.cabeza.add(mancha2);
  // lengüita asomando, expresión plácida
  cab.mandibula.rotation.x = 0.06;

  // ---------- pañuelo menta ----------
  const pano = new THREE.Group();
  pano.position.set(0, 0.0, 0.0);
  cuelloPivote.add(pano);
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 10, 32), matPano);
  anillo.rotation.x = Math.PI / 2;
  anillo.position.set(0, 0.05, 0.01);
  anillo.scale.set(1, 1.05, 1);
  pano.add(anillo);
  const solapaPivote = new THREE.Group();
  solapaPivote.position.set(0, 0.04, 0.095);
  pano.add(solapaPivote);
  const solapa = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.17, 4, 1), matPano);
  solapa.rotation.set(Math.PI, Math.PI / 4, 0);
  solapa.scale.set(1, 1, 0.22);
  solapa.position.set(0, -0.085, 0.0);
  solapaPivote.add(solapa);
  const nudo = elipsoide(0.032, 0.03, 0.03, matPanoOscuro);
  nudo.position.set(0, 0.045, 0.095);
  pano.add(nudo);
  const cabitos: THREE.Group[] = [];
  for (const lado of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(0.012 * lado, 0.04, 0.1);
    const c = elipsoide(0.012, 0.045, 0.01, matPanoOscuro);
    c.position.y = -0.04;
    g.add(c);
    g.rotation.z = 0.5 * lado;
    pano.add(g);
    cabitos.push(g);
  }

  // ---------- cola ----------
  const colaPivote = new THREE.Group();
  colaPivote.position.set(0.04, 0.07, -0.37);
  colaPivote.rotation.y = Math.PI - 0.6;
  const colaBase = new THREE.Group();
  colaBase.rotation.x = -0.3;
  colaPivote.add(colaBase);
  const cadena = crearCadena(5, 0.07, 0.034, 0.024, matCaramelo, matBlanco);
  colaBase.add(en(cadena, 0));
  raiz.add(colaPivote);

  const sombra = crearSombra(0.62, 0.55, 0.95);
  sombra.position.set(raiz.position.x, raiz.position.y + 0.03, raiz.position.z);
  grupo.add(sombra);

  const mira = new THREE.Vector3(0, 0.5, 4);
  const objetivo = new THREE.Vector3();
  const local = new THREE.Vector3();
  let yaw = 0;
  let pitch = 0;
  let parpadeo = entre(azar, 1.5, 3.5);
  let tParpadeo = -1;
  let proxOreja = 4;
  let tOreja = -1;
  let ladoOreja = 0;
  let animo = 0;

  return {
    grupo,
    actualizar(dt, t) {
      // respiración del pecho y el torso
      const resp = Math.sin(t * 1.9);
      torso.scale.set(1 + resp * 0.012, 1 + resp * 0.03, 1 + resp * 0.012);
      pecho.scale.set(1 + resp * 0.02, 1 + resp * 0.045, 1 + resp * 0.02);
      cuelloPivote.position.y = 0.28 + resp * 0.006;

      // qué mira: perro corredor > ovillo en movimiento > cursor > ovillo
      const p = mundo.puntos;
      if (p.perroVisible) objetivo.copy(p.perro);
      else if (p.ovilloVelocidad > 0.5) objetivo.copy(p.ovillo);
      else if (p.cursorReciente > 0) objetivo.copy(p.cursor);
      else objetivo.copy(p.ovillo);
      mira.lerp(objetivo, 1 - Math.exp(-3.2 * dt));
      raiz.updateWorldMatrix(true, false);
      local.copy(mira);
      raiz.worldToLocal(local);
      local.y -= 0.45;
      const yawObj = limitar(Math.atan2(local.x, local.z), -1.1, 1.1);
      const pitchObj = limitar(Math.atan2(-local.y, Math.hypot(local.x, local.z)), -0.35, 0.45);
      yaw = amortiguar(yaw, yawObj, 5, dt);
      pitch = amortiguar(pitch, pitchObj, 5, dt);
      cuelloPivote.rotation.set(pitch * 0.45, yaw * 0.55, 0);
      cab.cabeza.rotation.set(pitch * 0.55 - 0.05, yaw * 0.45, Math.sin(t * 0.6) * 0.015);

      // ánimo: se emociona con el perro corredor y el ovillo
      const excit = p.perroVisible || p.ovilloVelocidad > 1.2 ? 1 : 0;
      animo = amortiguar(animo, excit, 2, dt);

      // cola: meneo suave
      colaPivote.rotation.y = Math.PI - 0.6 + Math.sin(t * (4 + animo * 5)) * (0.22 + animo * 0.35);
      for (let i = 1; i < cadena.length; i++) {
        en(cadena, i).rotation.y = Math.sin(t * (4 + animo * 5) - i * 0.7) * 0.12;
        en(cadena, i).rotation.x = -0.05;
      }

      // parpadeo
      parpadeo -= dt;
      if (parpadeo <= 0) {
        tParpadeo = 0;
        parpadeo = entre(azar, 2.5, 5.5);
      }
      let cerrado = 0;
      if (tParpadeo >= 0) {
        tParpadeo += dt;
        cerrado = Math.sin(limitar(tParpadeo / 0.22, 0, 1) * Math.PI);
        if (tParpadeo > 0.22) tParpadeo = -1;
      }
      for (const o of cab.ojos) {
        o.parpadear(cerrado);
      }

      // orejas caídas con un respingo ocasional
      proxOreja -= dt;
      if (proxOreja <= 0) {
        tOreja = 0;
        ladoOreja = azar() < 0.5 ? 0 : 1;
        proxOreja = entre(azar, 4, 9);
      }
      let tw = 0;
      if (tOreja >= 0) {
        tOreja += dt;
        tw = Math.sin(limitar(tOreja / 0.4, 0, 1) * Math.PI);
        if (tOreja > 0.4) tOreja = -1;
      }
      const alerta = animo * 0.2;
      cab.orejaD.rotation.set(0.1 - alerta - (ladoOreja === 0 ? tw * 0.3 : 0), 0, 0.35);
      cab.orejaI.rotation.set(0.1 - alerta - (ladoOreja === 1 ? tw * 0.3 : 0), 0, -0.35);

      // pañuelo: aleteo del nudo y la solapa con el viento
      const w = mundo.viento.uTiempo.value;
      const raf = mundo.viento.uRafaga.value;
      solapaPivote.rotation.x =
        0.08 + Math.sin(w * 2.1) * 0.07 + Math.sin(w * 5.3) * 0.025 + resp * 0.02 + raf * 0.3;
      solapaPivote.rotation.z = Math.sin(w * 1.6 + 1.0) * 0.1;
      en(cabitos, 0).rotation.z = -0.5 - Math.sin(w * 4.1) * 0.25 - raf * 0.3;
      en(cabitos, 1).rotation.z = 0.5 + Math.sin(w * 3.7 + 1.5) * 0.25 + raf * 0.3;

      en(mundo.empujadores, 3).set(raiz.position.x, raiz.position.z, 0.9, 0.35);
    },
    dispose() {
      for (const x of [texManchas, texCaramelo, texBlanco, texPano]) {
        x.dispose();
      }
      matPano.dispose();
      liberarObjeto(grupo);
    },
  };
}
