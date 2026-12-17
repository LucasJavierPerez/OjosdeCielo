import { describe, expect, it } from 'vitest';
import {
  avanzarChispa,
  crearCapa,
  crearChispas,
  crearGenerador,
  crearManchas,
  crearMariposas,
  crearMotas,
  crearPetalos,
  type OpcionesCapa,
  opacidadChispa,
  posicionMariposa,
  VERDES_FRENTE,
  viento,
} from './pradera.js';

const OPCIONES: OpcionesCapa = {
  ancho: 1000,
  alto: 400,
  semilla: 23,
  densidad: 0.4,
  baseDesde: 0.84,
  baseHasta: 1.04,
  altoDesde: 0.1,
  altoHasta: 0.4,
  anchoDesde: 2,
  anchoHasta: 6,
  paleta: VERDES_FRENTE,
  flores: 26,
  espigas: 5,
};

describe('crearGenerador', () => {
  it('es determinista y queda en [0, 1)', () => {
    const a = crearGenerador(42);
    const b = crearGenerador(42);
    for (let i = 0; i < 50; i += 1) {
      const valor = a();
      expect(valor).toBe(b());
      expect(valor).toBeGreaterThanOrEqual(0);
      expect(valor).toBeLessThan(1);
    }
  });
});

describe('crearCapa', () => {
  it('siembra la misma pradera con la misma semilla', () => {
    expect(crearCapa(OPCIONES)).toEqual(crearCapa(OPCIONES));
  });

  it('respeta la densidad y los conteos pedidos', () => {
    const capa = crearCapa(OPCIONES);
    expect(capa.briznas).toHaveLength(400);
    expect(capa.flores).toHaveLength(26);
    expect(capa.espigas).toHaveLength(5);
  });

  it('ordena de lejos a cerca y mantiene las briznas dentro del lienzo', () => {
    const { briznas } = crearCapa(OPCIONES);
    for (const [i, brizna] of briznas.entries()) {
      expect(brizna.x).toBeGreaterThanOrEqual(-16);
      expect(brizna.x).toBeLessThanOrEqual(1016);
      expect(brizna.alto).toBeGreaterThan(0);
      expect(VERDES_FRENTE).toContain(brizna.color);
      const anterior = briznas[i - 1];
      if (anterior) expect(brizna.base).toBeGreaterThanOrEqual(anterior.base);
    }
  });

  it('no siembra nada con densidad cero', () => {
    const capa = crearCapa({ ...OPCIONES, densidad: 0, flores: 0, espigas: 0 });
    expect(capa).toEqual({ briznas: [], flores: [], espigas: [] });
  });
});

describe('manchas y motas', () => {
  it('reparte las manchas dentro del lienzo', () => {
    for (const mancha of crearManchas(1000, 400, 7)) {
      expect(mancha.x).toBeGreaterThan(0);
      expect(mancha.x).toBeLessThan(1000);
      expect(mancha.alfa).toBeGreaterThan(0);
      expect(mancha.alfa).toBeLessThan(0.6);
    }
  });

  it('crea la cantidad pedida de motas', () => {
    expect(crearMotas(800, 300, 3, 7)).toHaveLength(7);
    expect(crearMotas(800, 300, 3, 0)).toHaveLength(0);
  });

  it('mezcla semillas de diente de león con polen dorado', () => {
    const motas = crearMotas(1200, 400, 41, 40);
    const doradas = motas.filter((mota) => mota.dorada).length;
    expect(doradas).toBeGreaterThan(0);
    expect(doradas).toBeLessThan(motas.length);
  });
});

describe('mariposas', () => {
  const ANCHO = 1200;
  const ALTO = 400;
  const mariposas = crearMariposas(5);

  it('son dos, deterministas, con paletas distintas', () => {
    expect(mariposas).toHaveLength(2);
    expect(crearMariposas(5)).toEqual(mariposas);
    const [crema, menta] = mariposas;
    expect(crema?.paleta.ala).not.toBe(menta?.paleta.ala);
  });

  it('vuelan dentro del prado sin perder el aleteo', () => {
    for (const mariposa of mariposas) {
      for (let tiempo = 0; tiempo < 60_000; tiempo += 137) {
        const pos = posicionMariposa(mariposa, tiempo, ANCHO, ALTO, 0);
        expect(pos.x).toBeGreaterThan(0);
        expect(pos.x).toBeLessThan(ANCHO);
        expect(pos.y).toBeGreaterThan(0);
        expect(pos.y).toBeLessThan(ALTO);
        expect(pos.aleteo).toBeGreaterThanOrEqual(0.22);
        expect(pos.aleteo).toBeLessThanOrEqual(1);
        expect(Math.abs(pos.angulo)).toBeLessThanOrEqual(0.35);
      }
    }
  });

  it('dibujan un ocho: pasan por distintos lugares y no se quedan quietas', () => {
    for (const mariposa of mariposas) {
      const puntos = Array.from({ length: 120 }, (_, i) =>
        posicionMariposa(mariposa, i * 400, ANCHO, ALTO, 0),
      );
      const xs = puntos.map((p) => p.x);
      const ys = puntos.map((p) => p.y);
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(ANCHO * mariposa.ax);
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(ALTO * mariposa.ay * 0.5);
    }
  });

  it('casi se posan: hay tramos donde avanzan mucho más despacio que en otros', () => {
    const mariposa = mariposas[0];
    if (!mariposa) throw new Error('Faltan mariposas');
    const pasos: number[] = [];
    let anterior = posicionMariposa(mariposa, 0, ANCHO, ALTO, 0);
    for (let tiempo = 50; tiempo < 30_000; tiempo += 50) {
      const actual = posicionMariposa(mariposa, tiempo, ANCHO, ALTO, 0);
      pasos.push(Math.hypot(actual.x - anterior.x, actual.y - anterior.y));
      anterior = actual;
    }
    pasos.sort((a, b) => a - b);
    const lento = pasos[Math.floor(pasos.length * 0.1)] ?? 0;
    const rapido = pasos[Math.floor(pasos.length * 0.9)] ?? 0;
    expect(rapido).toBeGreaterThan(lento * 3);
  });

  it('suben hacia el cielo cuando se las espanta o llega la ráfaga', () => {
    for (const mariposa of mariposas) {
      const quieta = posicionMariposa(mariposa, 3000, ANCHO, ALTO, 0);
      const media = posicionMariposa(mariposa, 3000, ANCHO, ALTO, 0.5);
      const alta = posicionMariposa(mariposa, 3000, ANCHO, ALTO, 1);
      expect(media.y).toBeLessThan(quieta.y);
      expect(alta.y).toBeLessThan(media.y);
    }
  });

  it('acota la elevación a 0…1', () => {
    const mariposa = mariposas[0];
    if (!mariposa) throw new Error('Faltan mariposas');
    expect(posicionMariposa(mariposa, 900, ANCHO, ALTO, 7).y).toBe(
      posicionMariposa(mariposa, 900, ANCHO, ALTO, 1).y,
    );
    expect(posicionMariposa(mariposa, 900, ANCHO, ALTO, -3).y).toBe(
      posicionMariposa(mariposa, 900, ANCHO, ALTO, 0).y,
    );
  });
});

describe('chispas', () => {
  it('una caricia suelta entre 3 y 5 chispas, con un corazón al frente', () => {
    for (let semilla = 1; semilla <= 60; semilla += 1) {
      const chispas = crearChispas(300, 200, semilla);
      expect(chispas.length).toBeGreaterThanOrEqual(3);
      expect(chispas.length).toBeLessThanOrEqual(5);
      expect(chispas[0]?.tipo).toBe('corazon');
    }
    expect(crearChispas(300, 200, 9)).toEqual(crearChispas(300, 200, 9));
  });

  it('suben con la brisa, esperan su turno y se disuelven', () => {
    const [chispa] = crearChispas(300, 200, 4);
    if (!chispa) throw new Error('Sin chispas');
    expect(opacidadChispa(chispa)).toBe(0);
    expect(avanzarChispa(chispa, 16, 0)).toBe(true);

    const salida = { x: chispa.x, y: chispa.y };
    let vivas = true;
    for (let i = 0; i < 20; i += 1) vivas = avanzarChispa(chispa, 50, 0.5);
    expect(vivas).toBe(true);
    expect(chispa.y).toBeLessThan(salida.y);
    expect(opacidadChispa(chispa)).toBeGreaterThan(0);

    for (let i = 0; i < 80 && vivas; i += 1) vivas = avanzarChispa(chispa, 50, 0);
    expect(vivas).toBe(false);
    expect(opacidadChispa(chispa)).toBe(0);
  });

  it('la ráfaga de salida levanta pétalos y polen desde el pasto hacia arriba y a la derecha', () => {
    const petalos = crearPetalos(1000, 400, 77, 20);
    expect(petalos).toHaveLength(20);
    expect(crearPetalos(1000, 400, 77, 0)).toHaveLength(0);
    for (const petalo of petalos) {
      expect(petalo.x).toBeGreaterThan(0);
      expect(petalo.x).toBeLessThan(1000);
      expect(petalo.y).toBeGreaterThan(400 * 0.6);
      expect(petalo.vy).toBeLessThan(0);
      expect(petalo.vx).toBeGreaterThan(0);
      expect(['petalo', 'destello']).toContain(petalo.tipo);
    }
    expect(petalos.some((p) => p.tipo === 'petalo')).toBe(true);
  });
});

describe('viento', () => {
  it('con brisa positiva empuja más a la derecha que sin brisa', () => {
    expect(viento(300, 1500, 0.8)).toBeGreaterThan(viento(300, 1500, 0));
    expect(viento(300, 1500, -0.8)).toBeLessThan(viento(300, 1500, 0));
  });

  it('cambia con el tiempo y a lo largo del prado', () => {
    expect(viento(300, 0, 0)).not.toBe(viento(300, 2000, 0));
    expect(viento(100, 500, 0)).not.toBe(viento(900, 500, 0));
  });
});
