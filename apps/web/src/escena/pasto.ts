import * as THREE from 'three';
import { glslNieblaFn, MARFIL } from './niebla.js';
import { alturaSuelo, POS_PERRO_DESCANSO, POS_SIAMESA, SEMI_X, SEMI_Z } from './terreno.js';
import type { Actor, Mundo } from './tipos.js';
import { crearAzar, en, entre, lerp, suavizar } from './utilidades.js';

const N_EMPUJADORES = 4;

/**
 * Material Lambert (mate) con viento: ondas viajeras, ráfagas del "Entrar" y
 * pasto que se aparta de los personajes. Sirve para hojas, tallos y flores.
 */
export function crearMaterialViento(mundo: Mundo, cabeza: boolean): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: cabeza });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTiempo = mundo.viento.uTiempo;
    shader.uniforms.uRafaga = mundo.viento.uRafaga;
    shader.uniforms.uAmp = mundo.viento.uAmplitud;
    shader.uniforms.uEmp = { value: mundo.empujadores };
    shader.uniforms.uMarfil = { value: MARFIL };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aAlt;
attribute float aFase;
uniform float uTiempo;
uniform float uRafaga;
uniform float uAmp;
uniform vec4 uEmp[${N_EMPUJADORES}];
varying float vH;
varying vec3 vMundo;`,
      )
      .replace(
        '#include <project_vertex>',
        `
vec4 mvPosition = vec4(transformed, 1.0);
mvPosition = instanceMatrix * mvPosition;
float h = ${cabeza ? '1.0' : 'clamp(position.y, 0.0, 1.0)'};
vec3 base = instanceMatrix[3].xyz;
float w = uTiempo * 1.7 - (base.x * 0.42 + base.z * 0.23);
float olas = sin(w) * 0.6 + sin(w * 2.1 + base.z * 0.9) * 0.25 + sin(uTiempo * 0.8 + aFase * 6.2831) * 0.15;
float amp = (0.15 + 0.06 * sin(uTiempo * 0.37 + base.x * 0.2)) * uAmp;
float rafaga = uRafaga * (0.75 + 0.25 * sin(base.x * 0.5 - uTiempo * 5.0 + aFase * 3.0));
float curva = h * h * aAlt;
float dx = (olas * amp + rafaga * 0.5) * curva;
float dz = (cos(w * 0.9 + aFase * 6.2831) * 0.4 * amp + rafaga * 0.18) * curva;
vec2 empuje = vec2(0.0);
float aplasta = 0.0;
for (int i = 0; i < ${N_EMPUJADORES}; i++) {
  vec2 d = base.xz - uEmp[i].xy;
  float len = length(d);
  float k = uEmp[i].w * (1.0 - smoothstep(0.0, max(0.01, uEmp[i].z), len));
  empuje += (d / max(len, 0.05)) * k;
  aplasta += k;
}
mvPosition.x += dx + empuje.x * curva * 1.1;
mvPosition.z += dz + empuje.y * curva * 1.1;
mvPosition.y -= min(aplasta, 1.0) * curva * 0.35;
vH = h;
vMundo = mvPosition.xyz;
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vH;
varying vec3 vMundo;
uniform vec3 uMarfil;
uniform vec4 uEmp[${N_EMPUJADORES}];
${glslNieblaFn(0.52, 1.0)}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
${
  cabeza
    ? 'diffuseColor.rgb *= 1.04;'
    : `
float parche = 0.9 + 0.2 * sin(vMundo.x * 0.33 + sin(vMundo.z * 0.37) * 1.7);
diffuseColor.rgb *= mix(0.55, 1.18, pow(vH, 0.7)) * parche;
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.38, 1.26, 0.55) + vec3(0.03, 0.02, 0.0), smoothstep(0.5, 1.0, vH) * 0.5);
float sombra = 0.0;
for (int i = 0; i < ${N_EMPUJADORES}; i++) {
  float d = length(vMundo.xz - uEmp[i].xy);
  sombra = max(sombra, uEmp[i].w * (1.0 - smoothstep(0.0, uEmp[i].z * 0.55, d)));
}
diffuseColor.rgb *= 1.0 - sombra * 0.38 * (1.0 - vH);
`
}`,
      )
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight = mix(outgoingLight, uMarfil, nieblaMundo(vMundo));\n#include <opaque_fragment>',
      );
  };
  mat.customProgramCacheKey = () => `viento-${cabeza ? 'c' : 'h'}-${N_EMPUJADORES}`;
  return mat;
}

/** Hoja curva y afinada, normalizada a altura 1; ambas caras dibujadas con un solo juego de vértices. */
function geometriaHoja(): THREE.BufferGeometry {
  const seg = 5;
  const pos: number[] = [];
  const nor: number[] = [];
  for (let i = 0; i < seg; i++) {
    const t = i / seg;
    const ancho = 0.5 * (1 - t) ** 0.65;
    const z = 0.3 * t * t;
    const y = t;
    pos.push(-ancho, y, z, ancho, y, z);
    nor.push(-0.3, 1, 0.25, 0.3, 1, 0.25);
  }
  pos.push(0, 1, 0.3);
  nor.push(0, 1, 0.3);
  const idx: number[] = [];
  for (let i = 0; i < seg - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const u = (seg - 1) * 2;
  idx.push(u, u + 1, seg * 2, u, seg * 2, u + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

export function crearPasto(mundo: Mundo, cantidad = 26000): Actor {
  const azar = crearAzar(1234);
  const geo = geometriaHoja();
  const mat = crearMaterialViento(mundo, false);
  mat.side = THREE.FrontSide;
  const malla = new THREE.InstancedMesh(geo, mat, cantidad);
  malla.frustumCulled = false;

  const alt = new Float32Array(cantidad);
  const fase = new Float32Array(cantidad);
  const paleta = ['#9db374', '#6b8f3c', '#7f8c34', '#9fc455', '#5f8a45', '#b2c868', '#7a9a52'].map(
    (c) => new THREE.Color(c),
  );
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const claros = [
    { x: POS_PERRO_DESCANSO.x, z: POS_PERRO_DESCANSO.z, r: 1.15 },
    { x: POS_SIAMESA.x, z: POS_SIAMESA.z, r: 0.95 },
  ];

  let n = 0;
  let intentos = 0;
  while (n < cantidad && intentos < cantidad * 6) {
    intentos++;
    const a = azar() * Math.PI * 2;
    const rr = Math.sqrt(azar()) * 1.0;
    const x = Math.cos(a) * rr * SEMI_X;
    const z = Math.sin(a) * rr * SEMI_Z;
    // más denso en el centro, ralo hacia el borde
    if (azar() > 1 - suavizar(0.6, 1.0, rr) * 0.85) continue;
    let altura = entre(azar, 0.17, 0.36) * (azar() < 0.06 ? 1.5 : 1);
    altura *= 1 - suavizar(0.7, 1.0, rr) * 0.5;
    for (const c of claros) {
      const d = Math.hypot(x - c.x, z - c.z);
      altura *= lerp(0.3, 1, suavizar(c.r * 0.35, c.r, d));
    }
    const ancho = entre(azar, 0.04, 0.07);
    dummy.position.set(x, alturaSuelo(x, z) - 0.02, z);
    dummy.rotation.set((azar() - 0.5) * 0.35, azar() * Math.PI * 2, (azar() - 0.5) * 0.35, 'YXZ');
    dummy.scale.set(ancho, altura, ancho);
    dummy.updateMatrix();
    malla.setMatrixAt(n, dummy.matrix);
    color
      .copy(en(paleta, Math.floor(azar() * paleta.length)))
      .multiplyScalar(entre(azar, 0.88, 1.12));
    malla.setColorAt(n, color);
    alt[n] = altura;
    fase[n] = azar();
    n++;
  }
  malla.count = n;
  geo.setAttribute('aAlt', new THREE.InstancedBufferAttribute(alt, 1));
  geo.setAttribute('aFase', new THREE.InstancedBufferAttribute(fase, 1));
  malla.instanceMatrix.needsUpdate = true;
  if (malla.instanceColor) malla.instanceColor.needsUpdate = true;

  return {
    grupo: malla,
    actualizar() {
      /* el viento vive en uniforms compartidos */
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      malla.dispose();
    },
  };
}
