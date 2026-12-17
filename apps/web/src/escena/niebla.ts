import * as THREE from 'three';
import { COLOR_MARFIL, SEMI_X, SEMI_Z } from './terreno.js';

/** Color marfil en espacio lineal (el mismo que el fondo de la escena). */
export const MARFIL = new THREE.Color(COLOR_MARFIL);

const f = (n: number): string => n.toFixed(4);

/** Declaraciones GLSL de la bruma radial: todo se disuelve en marfil hacia el borde. */
export function glslNieblaFn(ini: number, fin: number): string {
  return `
float nieblaMundo(vec3 p) {
  float r = length(vec2(p.x / ${f(SEMI_X)}, p.z / ${f(SEMI_Z)}));
  return smoothstep(${f(ini)}, ${f(fin)}, r);
}`;
}

/**
 * Hace que un material se disuelva en marfil según su posición de mundo.
 * Así perros y gatos emergen de la bruma sin bordes duros.
 */
export function aplicarNiebla<T extends THREE.Material>(mat: T, ini = 0.7, fin = 1.04): T {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMarfil = { value: MARFIL };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMundo;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vMundo;\nuniform vec3 uMarfil;\n${glslNieblaFn(ini, fin)}`,
      )
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight = mix(outgoingLight, uMarfil, nieblaMundo(vMundo));\n#include <opaque_fragment>',
      );
  };
  mat.customProgramCacheKey = () => `niebla-${ini}-${fin}`;
  return mat;
}
