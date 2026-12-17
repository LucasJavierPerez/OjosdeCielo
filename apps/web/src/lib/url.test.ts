import { describe, expect, it } from 'vitest';
import { normalizarUrlBase, sinProtocolo } from './url.js';

describe('normalizarUrlBase', () => {
  it('quita barras finales y espacios', () => {
    expect(normalizarUrlBase('  https://app.ejemplo.com/// ')).toBe('https://app.ejemplo.com');
  });

  it('conserva una ruta intermedia', () => {
    expect(normalizarUrlBase('https://ejemplo.com/app/')).toBe('https://ejemplo.com/app');
  });

  it('devuelve undefined si está vacía o ausente', () => {
    expect(normalizarUrlBase(undefined)).toBeUndefined();
    expect(normalizarUrlBase('')).toBeUndefined();
    expect(normalizarUrlBase('   ')).toBeUndefined();
    expect(normalizarUrlBase('/')).toBeUndefined();
  });
});

describe('sinProtocolo', () => {
  it('quita http y https', () => {
    expect(sinProtocolo('https://app.ejemplo.com/instalar')).toBe('app.ejemplo.com/instalar');
    expect(sinProtocolo('http://localhost:5173/instalar')).toBe('localhost:5173/instalar');
  });
});
