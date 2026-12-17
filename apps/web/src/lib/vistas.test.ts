import { describe, expect, it } from 'vitest';
import { FUNDIDO_BREVE_MS, HASHES_LANDING, tiemposTransicion, vistaDesdeHash } from './vistas.js';

describe('vistaDesdeHash', () => {
  it.each(HASHES_LANDING)('abre la landing con %s', (hash) => {
    expect(vistaDesdeHash(hash)).toBe('landing');
  });

  it.each(['', '#', '#portada', '#otra-cosa', '#Servicios'])('abre la portada con "%s"', (hash) => {
    expect(vistaDesdeHash(hash)).toBe('portada');
  });
});

describe('tiemposTransicion', () => {
  it('entrar a la landing es un viaje lento de ~1,45 s', () => {
    const { ritmo, salida, entrada } = tiemposTransicion('landing', false);
    expect(ritmo).toBe('lento');
    expect(salida + entrada).toBeGreaterThanOrEqual(1350);
    expect(salida + entrada).toBeLessThanOrEqual(1500);
  });

  it('volver a la portada dura alrededor de 1 s', () => {
    const { ritmo, salida, entrada } = tiemposTransicion('portada', false);
    expect(ritmo).toBe('ligero');
    expect(salida + entrada).toBeGreaterThanOrEqual(900);
    expect(salida + entrada).toBeLessThanOrEqual(1100);
  });

  it.each(['landing', 'portada'] as const)(
    'con menos movimiento %s es un fundido breve',
    (destino) => {
      expect(tiemposTransicion(destino, true)).toMatchObject({
        salida: FUNDIDO_BREVE_MS,
        entrada: FUNDIDO_BREVE_MS,
      });
      expect(FUNDIDO_BREVE_MS).toBeLessThanOrEqual(200);
    },
  );
});
