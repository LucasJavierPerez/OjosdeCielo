import { describe, expect, it } from 'vitest';
import { encuadreSegunAspecto } from './camara.js';
import {
  alturaSuelo,
  dentroDeJuego,
  OBSTACULOS,
  POS_GATO_INICIAL,
  POS_PERRO_DESCANSO,
  POS_SIAMESA,
  radioNorm,
  SEMI_X,
  SEMI_Z,
} from './terreno.js';
import {
  amortiguar,
  crearAzar,
  difAngulo,
  en,
  entre,
  lerp,
  limitar,
  suavizar,
} from './utilidades.js';

describe('utilidades', () => {
  it('limitar acota al rango', () => {
    expect(limitar(5, 0, 1)).toBe(1);
    expect(limitar(-5, 0, 1)).toBe(0);
    expect(limitar(0.4, 0, 1)).toBe(0.4);
  });

  it('lerp interpola linealmente', () => {
    expect(lerp(2, 10, 0)).toBe(2);
    expect(lerp(2, 10, 1)).toBe(10);
    expect(lerp(2, 10, 0.5)).toBe(6);
  });

  it('suavizar es 0 antes, 1 después y 0,5 en el medio', () => {
    expect(suavizar(1, 3, 0)).toBe(0);
    expect(suavizar(1, 3, 4)).toBe(1);
    expect(suavizar(1, 3, 2)).toBeCloseTo(0.5, 10);
  });

  it('amortiguar converge al objetivo sin pasarse y no depende de dt=0', () => {
    expect(amortiguar(10, 0, 5, 0)).toBe(10);
    const paso = amortiguar(10, 0, 5, 0.1);
    expect(paso).toBeGreaterThan(0);
    expect(paso).toBeLessThan(10);
    expect(amortiguar(10, 0, 5, 100)).toBeCloseTo(0, 6);
  });

  it('difAngulo toma siempre el camino corto', () => {
    expect(difAngulo(0, Math.PI / 2)).toBeCloseTo(Math.PI / 2, 10);
    expect(difAngulo(0, (3 * Math.PI) / 2)).toBeCloseTo(-Math.PI / 2, 10);
    expect(difAngulo(0.1, 0.1 + 2 * Math.PI)).toBeCloseTo(0, 10);
  });

  it('crearAzar es determinista y queda en [0, 1)', () => {
    const a = crearAzar(7);
    const b = crearAzar(7);
    for (let i = 0; i < 200; i++) {
      const valor = a();
      expect(valor).toBe(b());
      expect(valor).toBeGreaterThanOrEqual(0);
      expect(valor).toBeLessThan(1);
    }
    expect(crearAzar(1)()).not.toBe(crearAzar(2)());
  });

  it('entre mapea el azar al rango pedido', () => {
    expect(entre(() => 0, 3, 5)).toBe(3);
    expect(entre(() => 0.5, 3, 5)).toBe(4);
  });

  it('en devuelve el elemento y falla fuera de rango', () => {
    expect(en(['a', 'b'], 1)).toBe('b');
    expect(en(new Float32Array([1.5]), 0)).toBe(1.5);
    expect(() => en([1], 3)).toThrow(RangeError);
  });
});

describe('terreno', () => {
  it('radioNorm vale 0 en el centro y 1 sobre el borde del óvalo', () => {
    expect(radioNorm(0, 0)).toBe(0);
    expect(radioNorm(SEMI_X, 0)).toBeCloseTo(1, 10);
    expect(radioNorm(0, SEMI_Z)).toBeCloseTo(1, 10);
  });

  it('alturaSuelo es suave y se hunde hacia el borde', () => {
    expect(Math.abs(alturaSuelo(0, 0))).toBeLessThan(0.3);
    expect(alturaSuelo(SEMI_X, 0)).toBeLessThan(-1);
    expect(alturaSuelo(SEMI_X, 0)).toBeLessThan(alturaSuelo(SEMI_X * 0.5, 0));
  });

  it('alturaSuelo es determinista y finita', () => {
    expect(alturaSuelo(1.3, -2.1)).toBe(alturaSuelo(1.3, -2.1));
    expect(Number.isFinite(alturaSuelo(100, 100))).toBe(true);
  });

  it('los animales quietos están dentro de la pradera', () => {
    for (const { x, z } of [POS_PERRO_DESCANSO, POS_SIAMESA, POS_GATO_INICIAL]) {
      expect(radioNorm(x, z)).toBeLessThan(0.8);
    }
  });

  it('los obstáculos del ovillo coinciden con los animales que descansan', () => {
    expect(OBSTACULOS).toHaveLength(2);
    expect(OBSTACULOS[0]).toMatchObject(POS_PERRO_DESCANSO);
    expect(OBSTACULOS[1]).toMatchObject(POS_SIAMESA);
  });

  it('dentroDeJuego acepta el centro y rechaza los bordes', () => {
    expect(dentroDeJuego(0, 0)).toBe(true);
    expect(dentroDeJuego(POS_GATO_INICIAL.x, POS_GATO_INICIAL.z)).toBe(true);
    expect(dentroDeJuego(SEMI_X * 0.9, 0)).toBe(false);
    expect(dentroDeJuego(0, -3)).toBe(false);
  });
});

describe('encuadreSegunAspecto', () => {
  it('en horizontal usa el encuadre de escritorio', () => {
    expect(encuadreSegunAspecto(16 / 10)).toEqual({ fov: 36, distancia: 1 });
    expect(encuadreSegunAspecto(1)).toEqual({ fov: 36, distancia: 1 });
  });

  it('en vertical abre el campo y aleja la cámara cuanto más angosta es la pantalla', () => {
    const ancho = encuadreSegunAspecto(0.75);
    const angosto = encuadreSegunAspecto(390 / 844);
    expect(angosto.fov).toBeGreaterThan(ancho.fov);
    expect(angosto.distancia).toBeGreaterThan(ancho.distancia);
    expect(ancho.fov).toBeGreaterThan(36);
  });

  it('ignora proporciones inválidas', () => {
    expect(encuadreSegunAspecto(0)).toEqual({ fov: 36, distancia: 1 });
    expect(encuadreSegunAspecto(Number.NaN)).toEqual({ fov: 36, distancia: 1 });
  });
});
