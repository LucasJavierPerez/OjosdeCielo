import * as THREE from 'three';
import { crearFlores } from './flores.js';
import { crearMariposas } from './mariposas.js';
import { aplicarNiebla } from './niebla.js';
import { crearPasto } from './pasto.js';
import { alturaSuelo, SEMI_X, SEMI_Z } from './terreno.js';
import { texturaSuelo } from './texturas.js';
import type { Actor, Mundo } from './tipos.js';
import { crearAzar } from './utilidades.js';

/** Montículo ovalado: suelo musgoso cuyos bordes se disuelven en marfil (sin disco duro). */
function crearSuelo(): { malla: THREE.Mesh; dispose: () => void } {
  const anillos = 70;
  const segmentos = 160;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const extension = 1.1;
  for (let i = 0; i <= anillos; i++) {
    const rn = (i / anillos) * extension;
    for (let j = 0; j <= segmentos; j++) {
      const a = (j / segmentos) * Math.PI * 2;
      const x = Math.cos(a) * rn * SEMI_X;
      const z = Math.sin(a) * rn * SEMI_Z;
      pos.push(x, alturaSuelo(x, z) - 0.03, z);
      uv.push(x / (SEMI_X * 2) + 0.5, z / (SEMI_Z * 2) + 0.5);
    }
  }
  for (let i = 0; i < anillos; i++) {
    for (let j = 0; j < segmentos; j++) {
      const a = i * (segmentos + 1) + j;
      const b = a + 1;
      const c = a + segmentos + 1;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const tex = texturaSuelo();
  const mat = aplicarNiebla(new THREE.MeshLambertMaterial({ map: tex }), 0.45, 0.98);
  const malla = new THREE.Mesh(geo, mat);
  return {
    malla,
    dispose() {
      geo.dispose();
      tex.dispose();
      mat.dispose();
    },
  };
}

const VERT_MOTAS = /* glsl */ `
attribute vec4 aSemilla;
uniform float uTiempo;
uniform float uEscala;
varying float vAlfa;
varying float vTono;
void main() {
  vec3 p = position;
  float ciclo = mod(aSemilla.x * 5.0 + uTiempo * (0.05 + aSemilla.y * 0.06), 1.0);
  p.y += ciclo * 3.2;
  p.x += sin(uTiempo * 0.35 + aSemilla.z * 6.28) * 0.6 + uTiempo * 0.04 * aSemilla.w;
  p.z += cos(uTiempo * 0.28 + aSemilla.w * 6.28) * 0.5;
  p.x = mod(p.x + ${SEMI_X.toFixed(1)}, ${(SEMI_X * 2).toFixed(1)}) - ${SEMI_X.toFixed(1)};
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.7 + 0.3 * sin(uTiempo * 2.0 + aSemilla.x * 40.0);
  gl_PointSize = (0.05 + aSemilla.y * 0.045) * uEscala * tw / max(0.2, -mv.z);
  vAlfa = smoothstep(0.0, 0.15, ciclo) * smoothstep(1.0, 0.7, ciclo);
  vTono = aSemilla.z;
}`;

const FRAG_MOTAS = /* glsl */ `
varying float vAlfa;
varying float vTono;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.1, d) * vAlfa * 0.8;
  if (a < 0.01) discard;
  vec3 c = mix(vec3(0.96, 0.78, 0.30), vec3(1.0, 0.92, 0.62), vTono);
  gl_FragColor = vec4(c, a);
}`;

function crearMotas(mundo: Mundo, cantidad = 220): Actor {
  const azar = crearAzar(31);
  const pos = new Float32Array(cantidad * 3);
  const sem = new Float32Array(cantidad * 4);
  for (let i = 0; i < cantidad; i++) {
    const a = azar() * Math.PI * 2;
    const r = Math.sqrt(azar()) * 0.85;
    pos[i * 3] = Math.cos(a) * r * SEMI_X;
    pos[i * 3 + 1] = 0.2 + azar() * 0.5;
    pos[i * 3 + 2] = Math.sin(a) * r * SEMI_Z;
    sem[i * 4] = azar();
    sem[i * 4 + 1] = azar();
    sem[i * 4 + 2] = azar();
    sem[i * 4 + 3] = azar();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSemilla', new THREE.BufferAttribute(sem, 4));
  const uTiempo = { value: 0 };
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT_MOTAS,
    fragmentShader: FRAG_MOTAS,
    uniforms: { uTiempo, uEscala: mundo.escalaPuntos },
    transparent: true,
    depthWrite: false,
  });
  const puntos = new THREE.Points(geo, mat);
  puntos.frustumCulled = false;
  puntos.renderOrder = 5;
  return {
    grupo: puntos,
    actualizar(_dt, t) {
      uTiempo.value = mundo.reducido ? t * 0.3 : t;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

/** La isla completa: suelo, pasto instanciado, flores, mariposas y motas de polen. */
export function crearPradera(mundo: Mundo): Actor {
  const grupo = new THREE.Group();
  const suelo = crearSuelo();
  grupo.add(suelo.malla);
  const hijos: Actor[] = [crearPasto(mundo), crearFlores(mundo), crearMotas(mundo)];
  if (!mundo.reducido) hijos.push(crearMariposas(mundo));
  for (const h of hijos) {
    grupo.add(h.grupo);
  }
  return {
    grupo,
    actualizar(dt, t) {
      for (const h of hijos) {
        h.actualizar(dt, t);
      }
    },
    dispose() {
      suelo.dispose();
      for (const h of hijos) {
        h.dispose();
      }
    },
  };
}
