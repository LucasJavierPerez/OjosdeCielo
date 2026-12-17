import * as THREE from 'three';
import { crearSombra, elipsoide, matMate } from './anatomia.js';
import { alturaSuelo, POS_SIAMESA } from './terreno.js';
import { texturaSiamesa, texturaZ } from './texturas.js';
import type { Actor, Mundo } from './tipos.js';
import { crearAzar, en, entre, liberarObjeto, limitar } from './utilidades.js';

/** Gata siamesa dormida y enroscada, con "z" pastel que suben en el aire tibio. */
export function crearGataSiamesa(_mundo: Mundo): Actor {
  const azar = crearAzar(88);
  const grupo = new THREE.Group();
  const raiz = new THREE.Group();
  raiz.position.set(POS_SIAMESA.x, alturaSuelo(POS_SIAMESA.x, POS_SIAMESA.z), POS_SIAMESA.z);
  raiz.rotation.y = -0.6;
  grupo.add(raiz);

  const texCrema = texturaSiamesa();
  const matCrema = matMate(0xffffff, texCrema);
  const matChoco = matMate(0x5b3a2a);
  const matChocoMedio = matMate(0x7d5a44);
  const matMasc = matMate(0x6b4633);
  const matRosa = matMate(0xe9a9a4);
  const matParpado = new THREE.MeshBasicMaterial({ color: 0x3b261b });

  // ---------- cuerpo enroscado ----------
  const cuerpo = new THREE.Group();
  raiz.add(cuerpo);
  const lomo = elipsoide(0.27, 0.15, 0.22, matCrema);
  lomo.position.set(0, 0.14, 0);
  cuerpo.add(lomo);
  const anca = elipsoide(0.14, 0.13, 0.15, matCrema);
  anca.position.set(-0.14, 0.15, -0.12);
  cuerpo.add(anca);
  const pecho = elipsoide(0.12, 0.11, 0.13, matCrema);
  pecho.position.set(0.1, 0.12, 0.17);
  cuerpo.add(pecho);
  const patraseraChoco = elipsoide(0.05, 0.035, 0.07, matChoco);
  patraseraChoco.position.set(0.17, 0.045, 0.12);
  patraseraChoco.rotation.y = 0.5;
  cuerpo.add(patraseraChoco);

  // ---------- patas delanteras (chocolate) ----------
  for (const lado of [-1, 1]) {
    const p = elipsoide(0.038, 0.032, 0.06, matChoco);
    p.position.set(0.06 * lado + 0.02, 0.04, 0.33);
    cuerpo.add(p);
  }

  // ---------- cabeza ----------
  const cabeza = new THREE.Group();
  cabeza.position.set(0.02, 0.115, 0.27);
  cabeza.rotation.set(0.12, 0.25, 0.32);
  cuerpo.add(cabeza);
  cabeza.add(elipsoide(0.09, 0.078, 0.083, matCrema));
  const antifaz = elipsoide(0.07, 0.056, 0.05, matChocoMedio);
  antifaz.position.set(0, -0.012, 0.05);
  cabeza.add(antifaz);
  const hocico = elipsoide(0.042, 0.034, 0.03, matMasc);
  hocico.position.set(0, -0.025, 0.07);
  cabeza.add(hocico);
  const nariz = elipsoide(0.011, 0.008, 0.007, matRosa);
  nariz.position.set(0, -0.012, 0.097);
  cabeza.add(nariz);
  for (const lado of [-1, 1]) {
    const arco = new THREE.Mesh(
      new THREE.TorusGeometry(0.0145, 0.0028, 6, 14, Math.PI),
      matParpado,
    );
    arco.rotation.z = Math.PI;
    arco.position.set(0.04 * lado, 0.012, 0.067);
    arco.rotation.y = 0.45 * lado;
    cabeza.add(arco);
  }
  const geoOreja = new THREE.ConeGeometry(0.038, 0.088, 14);
  geoOreja.translate(0, 0.044, 0);
  const geoInt = new THREE.ConeGeometry(0.022, 0.06, 12);
  geoInt.translate(0, 0.03, 0);
  const orejas: THREE.Group[] = [];
  for (const lado of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(0.055 * lado, 0.062, -0.01);
    piv.rotation.z = -0.3 * lado;
    const o = new THREE.Mesh(geoOreja, matChoco);
    o.scale.z = 0.5;
    piv.add(o);
    const oi = new THREE.Mesh(geoInt, matRosa);
    oi.scale.z = 0.4;
    oi.position.set(0, 0.002, 0.014);
    piv.add(oi);
    cabeza.add(piv);
    orejas.push(piv);
  }

  // ---------- cola enroscada (esferas que se afinan, de crema a chocolate) ----------
  const curva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.2, 0.11, -0.2),
    new THREE.Vector3(-0.34, 0.085, -0.04),
    new THREE.Vector3(-0.3, 0.065, 0.16),
    new THREE.Vector3(-0.15, 0.055, 0.33),
    new THREE.Vector3(0.02, 0.045, 0.4),
    new THREE.Vector3(0.14, 0.045, 0.37),
  ]);
  const tonos = [matCrema, matMate(0xc9ad8b), matMate(0x8d6b52), matChoco];
  const NUM = 26;
  for (let i = 0; i < NUM; i++) {
    const u = i / (NUM - 1);
    const p = curva.getPointAt(u);
    const r = 0.046 - 0.016 * u;
    const m = elipsoide(r, r, r, en(tonos, Math.min(3, Math.floor(u ** 1.2 * 4))));
    m.position.copy(p);
    cuerpo.add(m);
  }

  const sombra = crearSombra(0.58, 0.55, 0.95);
  sombra.position.set(raiz.position.x, raiz.position.y + 0.03, raiz.position.z);
  grupo.add(sombra);

  // ---------- "z" flotantes ----------
  const colores = ['#b7a4ea', '#f4a8c6', '#8fd9c4'];
  const texZ = colores.map((c) => texturaZ(c));
  const matZ = texZ.map(
    (t) => new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 }),
  );
  const zs = matZ.map((m, i) => {
    const s = new THREE.Sprite(m);
    s.renderOrder = 7;
    grupo.add(s);
    return { sprite: s, mat: m, desfase: i * 1.9, deriva: entre(azar, -0.2, 0.2) };
  });

  const cabezaMundo = new THREE.Vector3();
  let proxTic = 3;
  let tTic = -1;
  let ladoTic = 0;

  return {
    grupo,
    actualizar(dt, t) {
      // respiración profunda y lenta
      const r = Math.sin(t * 1.35);
      cuerpo.scale.set(1 + r * 0.012, 1 + r * 0.035, 1 + r * 0.02);
      cabeza.position.y = 0.115 + r * 0.004;

      // tic de oreja ocasional (sueña)
      proxTic -= dt;
      if (proxTic <= 0) {
        tTic = 0;
        ladoTic = azar() < 0.5 ? 0 : 1;
        proxTic = entre(azar, 3.5, 8);
      }
      let tic = 0;
      if (tTic >= 0) {
        tTic += dt;
        tic = Math.sin(limitar(tTic / 0.35, 0, 1) * Math.PI * 4) * (1 - tTic / 0.35);
        if (tTic > 0.35) tTic = -1;
      }
      en(orejas, 0).rotation.z = 0.3 + (ladoTic === 0 ? tic * 0.4 : 0);
      en(orejas, 1).rotation.z = -0.3 - (ladoTic === 1 ? tic * 0.4 : 0);
      en(orejas, 0).rotation.x = ladoTic === 0 ? -tic * 0.2 : 0;

      // z flotantes
      cabeza.getWorldPosition(cabezaMundo);
      const periodo = 5.4;
      for (const z of zs) {
        const u = ((((t + z.desfase) % periodo) + periodo) % periodo) / periodo;
        z.sprite.position.set(
          cabezaMundo.x + 0.14 + u * 0.32 + Math.sin(u * 6 + z.desfase) * 0.06 + z.deriva * u,
          cabezaMundo.y + 0.16 + u * 0.95,
          cabezaMundo.z + 0.02,
        );
        const s = 0.14 + u * 0.24;
        z.sprite.scale.set(s, s, 1);
        z.mat.opacity = Math.sin(u * Math.PI) ** 0.7 * 0.92;
        z.mat.rotation = Math.sin(u * 4 + z.desfase) * 0.25;
      }
    },
    dispose() {
      texCrema.dispose();
      for (const x of texZ) {
        x.dispose();
      }
      for (const x of matZ) {
        x.dispose();
      }
      geoOreja.dispose();
      geoInt.dispose();
      matParpado.dispose();
      liberarObjeto(grupo);
    },
  };
}
