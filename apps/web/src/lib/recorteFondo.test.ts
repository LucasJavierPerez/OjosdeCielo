import { describe, expect, it } from 'vitest';
import {
  cajaOpaca,
  calcularCajaVideo,
  crearBufferRecorte,
  recortarFondoBlanco,
  recortarFondoBlancoConBuffer,
} from './recorteFondo.js';

type Pixel = readonly [number, number, number];

const BLANCO: Pixel = [255, 255, 255];
const CONTORNO: Pixel = [40, 30, 20];
const NARANJA: Pixel = [214, 140, 60];

/** Imagen RGBA opaca, toda blanca. */
function lienzoBlanco(ancho: number, alto: number): Uint8ClampedArray {
  const datos = new Uint8ClampedArray(ancho * alto * 4);
  for (let i = 0; i < datos.length; i += 4) {
    datos[i] = 255;
    datos[i + 1] = 255;
    datos[i + 2] = 255;
    datos[i + 3] = 255;
  }
  return datos;
}

function poner(datos: Uint8ClampedArray, ancho: number, x: number, y: number, rgb: Pixel): void {
  const i = (y * ancho + x) * 4;
  datos[i] = rgb[0];
  datos[i + 1] = rgb[1];
  datos[i + 2] = rgb[2];
  datos[i + 3] = 255;
}

function alfa(datos: Uint8ClampedArray, ancho: number, x: number, y: number): number {
  return datos[(y * ancho + x) * 4 + 3] ?? -1;
}

function rgbDe(datos: Uint8ClampedArray, ancho: number, x: number, y: number): Pixel {
  const i = (y * ancho + x) * 4;
  return [datos[i] ?? -1, datos[i + 1] ?? -1, datos[i + 2] ?? -1];
}

/**
 * Un "animal" de 12×12: contorno oscuro de 2 px en el cuadrado 3..8, relleno
 * blanco adentro (el pelaje blanco) y un pixel naranja en el centro.
 */
function animalDeJuguete(): { datos: Uint8ClampedArray; ancho: number; alto: number } {
  const ancho = 12;
  const alto = 12;
  const datos = lienzoBlanco(ancho, alto);
  for (let y = 2; y <= 9; y += 1) {
    for (let x = 2; x <= 9; x += 1) {
      const borde = x <= 3 || x >= 8 || y <= 3 || y >= 8;
      poner(datos, ancho, x, y, borde ? CONTORNO : BLANCO);
    }
  }
  poner(datos, ancho, 5, 5, NARANJA);
  poner(datos, ancho, 6, 6, NARANJA);
  return { datos, ancho, alto };
}

describe('recortarFondoBlanco', () => {
  it('vuelve transparente el fondo blanco que toca los bordes', () => {
    const { datos, ancho, alto } = animalDeJuguete();
    recortarFondoBlanco(datos, ancho, alto);

    for (let x = 0; x < ancho; x += 1) {
      expect(alfa(datos, ancho, x, 0)).toBe(0);
      expect(alfa(datos, ancho, x, alto - 1)).toBe(0);
    }
    for (let y = 0; y < alto; y += 1) {
      expect(alfa(datos, ancho, 0, y)).toBe(0);
      expect(alfa(datos, ancho, ancho - 1, y)).toBe(0);
    }
    expect(alfa(datos, ancho, 1, 5)).toBe(0);
  });

  it('conserva opaco el blanco encerrado por el contorno (pelaje blanco)', () => {
    const { datos, ancho, alto } = animalDeJuguete();
    recortarFondoBlanco(datos, ancho, alto);

    for (const [x, y] of [
      [4, 4],
      [7, 4],
      [4, 7],
      [7, 7],
      [5, 4],
    ] as const) {
      expect(alfa(datos, ancho, x, y)).toBe(255);
      expect(rgbDe(datos, ancho, x, y)).toEqual(BLANCO);
    }
  });

  it('deja intactos los píxeles de color y el contorno oscuro', () => {
    const { datos, ancho, alto } = animalDeJuguete();
    recortarFondoBlanco(datos, ancho, alto);

    expect(alfa(datos, ancho, 5, 5)).toBe(255);
    expect(rgbDe(datos, ancho, 5, 5)).toEqual(NARANJA);
    expect(alfa(datos, ancho, 6, 6)).toBe(255);
    expect(rgbDe(datos, ancho, 6, 6)).toEqual(NARANJA);
    expect(alfa(datos, ancho, 2, 2)).toBe(255);
    expect(rgbDe(datos, ancho, 2, 2)).toEqual(CONTORNO);
    expect(rgbDe(datos, ancho, 9, 5)).toEqual(CONTORNO);
  });

  it('no se escapa por una diagonal: el contorno sella aunque sólo se toque en esquinas', () => {
    const ancho = 7;
    const alto = 7;
    const datos = lienzoBlanco(ancho, alto);
    // Rombo cerrado por píxeles que se tocan sólo en diagonal.
    for (const [x, y] of [
      [3, 1],
      [2, 2],
      [4, 2],
      [1, 3],
      [5, 3],
      [2, 4],
      [4, 4],
      [3, 5],
    ] as const) {
      poner(datos, ancho, x, y, CONTORNO);
    }
    recortarFondoBlanco(datos, ancho, alto);

    expect(alfa(datos, ancho, 3, 3)).toBe(255);
    expect(alfa(datos, ancho, 0, 0)).toBe(0);
    expect(alfa(datos, ancho, 3, 0)).toBe(0);
  });

  it('suaviza el borde: un píxel casi blanco junto al fondo queda semitransparente', () => {
    const ancho = 8;
    const alto = 3;
    const datos = lienzoBlanco(ancho, alto);
    // Columna de gris claro (distancia 55 al blanco) pegada al fondo, seguida de tinta.
    for (let y = 0; y < alto; y += 1) {
      poner(datos, ancho, 3, y, [200, 200, 200]);
      for (let x = 4; x < ancho; x += 1) poner(datos, ancho, x, y, CONTORNO);
    }
    recortarFondoBlanco(datos, ancho, alto);

    const borde = alfa(datos, ancho, 3, 1);
    expect(borde).toBeGreaterThan(0);
    expect(borde).toBeLessThan(255);
    expect(alfa(datos, ancho, 2, 1)).toBe(0);
    expect(alfa(datos, ancho, 5, 1)).toBe(255);
  });

  it('respeta la tolerancia: el blanco sucio de JPEG también es fondo', () => {
    const ancho = 5;
    const alto = 5;
    const datos = lienzoBlanco(ancho, alto);
    for (let i = 0; i < datos.length; i += 4) {
      datos[i] = 246;
      datos[i + 1] = 247;
      datos[i + 2] = 245;
    }
    poner(datos, ancho, 2, 2, NARANJA);
    recortarFondoBlanco(datos, ancho, alto);

    expect(alfa(datos, ancho, 0, 0)).toBe(0);
    expect(alfa(datos, ancho, 4, 4)).toBe(0);
    expect(alfa(datos, ancho, 2, 2)).toBe(255);
  });

  it('no falla con una imagen vacía', () => {
    expect(() => recortarFondoBlanco(new Uint8ClampedArray(0), 0, 0)).not.toThrow();
  });
});

describe('cajaOpaca', () => {
  it('devuelve el rectángulo que envuelve lo que quedó opaco', () => {
    const { datos, ancho, alto } = animalDeJuguete();
    recortarFondoBlanco(datos, ancho, alto);
    expect(cajaOpaca(datos, ancho, alto)).toEqual({ x: 2, y: 2, ancho: 8, alto: 8 });
  });

  it('devuelve null si no queda nada visible', () => {
    const datos = lienzoBlanco(4, 4);
    recortarFondoBlanco(datos, 4, 4);
    expect(cajaOpaca(datos, 4, 4)).toBeNull();
  });
});

/** Copia con el fondo "ensuciado" como lo deja un códec: blanco 253–255 con ruido. */
function conRuidoDeCodec(datos: Uint8ClampedArray, semilla: number): Uint8ClampedArray {
  const copia = new Uint8ClampedArray(datos);
  for (let i = 0; i < copia.length; i += 4) {
    if (copia[i] !== 255 || copia[i + 1] !== 255 || copia[i + 2] !== 255) continue;
    const ruido = (i / 4 + semilla) % 4;
    copia[i] = 255 - ruido;
    copia[i + 1] = 255 - ((ruido + 1) % 4);
    copia[i + 2] = 255 - ((ruido + 2) % 4);
  }
  return copia;
}

describe('recortarFondoBlancoConBuffer', () => {
  it('da exactamente el mismo resultado que recortarFondoBlanco', () => {
    const { datos, ancho, alto } = animalDeJuguete();
    const esperado = new Uint8ClampedArray(datos);
    recortarFondoBlanco(esperado, ancho, alto, 26);

    const obtenido = new Uint8ClampedArray(datos);
    recortarFondoBlancoConBuffer(obtenido, ancho, alto, crearBufferRecorte(ancho, alto));

    expect(Array.from(obtenido)).toEqual(Array.from(esperado));
  });

  it('también coincide en un borde suavizado con grises de transición', () => {
    const ancho = 8;
    const alto = 3;
    const datos = lienzoBlanco(ancho, alto);
    for (let y = 0; y < alto; y += 1) {
      poner(datos, ancho, 3, y, [200, 200, 200]);
      poner(datos, ancho, 4, y, [120, 110, 100]);
      for (let x = 5; x < ancho; x += 1) poner(datos, ancho, x, y, CONTORNO);
    }
    const esperado = new Uint8ClampedArray(datos);
    recortarFondoBlanco(esperado, ancho, alto, 26);
    const obtenido = new Uint8ClampedArray(datos);
    recortarFondoBlancoConBuffer(obtenido, ancho, alto, crearBufferRecorte(ancho, alto), 26);

    expect(Array.from(obtenido)).toEqual(Array.from(esperado));
  });

  it('repite la misma transparencia en cuadros consecutivos reusando el buffer', () => {
    const { datos, ancho, alto } = animalDeJuguete();
    const buffer = crearBufferRecorte(ancho, alto);

    const referencia = new Uint8ClampedArray(datos);
    recortarFondoBlancoConBuffer(referencia, ancho, alto, buffer);

    for (let cuadro = 0; cuadro < 6; cuadro += 1) {
      const sucio = conRuidoDeCodec(datos, cuadro);
      recortarFondoBlancoConBuffer(sucio, ancho, alto, buffer);

      for (let y = 0; y < alto; y += 1) {
        for (let x = 0; x < ancho; x += 1) {
          expect(alfa(sucio, ancho, x, y)).toBe(alfa(referencia, ancho, x, y));
        }
      }
      // Blanco exterior transparente; el blanco encerrado (pelaje) sigue 100 % opaco.
      expect(alfa(sucio, ancho, 0, 0)).toBe(0);
      expect(alfa(sucio, ancho, 1, 5)).toBe(0);
      expect(alfa(sucio, ancho, 4, 4)).toBe(255);
      expect(alfa(sucio, ancho, 7, 7)).toBe(255);
      expect(alfa(sucio, ancho, 5, 5)).toBe(255);
    }
  });

  it('no arrastra el estado de un cuadro al siguiente aunque el animal se mueva', () => {
    const ancho = 12;
    const alto = 12;
    const buffer = crearBufferRecorte(ancho, alto);

    const cuadroConAnimalEn = (desdeX: number) => {
      const datos = lienzoBlanco(ancho, alto);
      for (let y = 3; y <= 8; y += 1) {
        for (let x = desdeX; x < desdeX + 4; x += 1) poner(datos, ancho, x, y, CONTORNO);
      }
      recortarFondoBlancoConBuffer(datos, ancho, alto, buffer);
      return datos;
    };

    const izquierda = cuadroConAnimalEn(1);
    expect(alfa(izquierda, ancho, 2, 5)).toBe(255);
    expect(alfa(izquierda, ancho, 8, 5)).toBe(0);

    const derecha = cuadroConAnimalEn(7);
    expect(alfa(derecha, ancho, 8, 5)).toBe(255);
    expect(alfa(derecha, ancho, 2, 5)).toBe(0);
  });

  it('acepta un buffer más grande que la imagen y no falla con imágenes vacías', () => {
    const { datos, ancho, alto } = animalDeJuguete();
    const buffer = crearBufferRecorte(ancho * 3, alto * 3);
    recortarFondoBlancoConBuffer(datos, ancho, alto, buffer);
    expect(alfa(datos, ancho, 0, 0)).toBe(0);
    expect(alfa(datos, ancho, 4, 4)).toBe(255);
    expect(() =>
      recortarFondoBlancoConBuffer(new Uint8ClampedArray(0), 0, 0, crearBufferRecorte(0, 0)),
    ).not.toThrow();
  });

  it('deja la imagen intacta si el buffer es demasiado chico', () => {
    const { datos, ancho, alto } = animalDeJuguete();
    const original = new Uint8ClampedArray(datos);
    recortarFondoBlancoConBuffer(datos, ancho, alto, crearBufferRecorte(2, 2));
    expect(Array.from(datos)).toEqual(Array.from(original));
  });
});

describe('calcularCajaVideo', () => {
  it('envuelve al animal y suma un margen de 6 % sin salirse de la imagen', () => {
    const ancho = 100;
    const alto = 60;
    const datos = lienzoBlanco(ancho, alto);
    for (let y = 10; y < 50; y += 1) {
      for (let x = 20; x < 80; x += 1) poner(datos, ancho, x, y, CONTORNO);
    }
    recortarFondoBlancoConBuffer(datos, ancho, alto, crearBufferRecorte(ancho, alto));

    const caja = calcularCajaVideo(datos, ancho, alto);
    expect(caja?.ajustada).toEqual({ x: 20, y: 10, ancho: 60, alto: 40 });
    // 6 % de 60 = 3.6 → 4 px; 6 % de 40 = 2.4 → 2 px.
    expect(caja?.holgada).toEqual({ x: 16, y: 8, ancho: 68, alto: 44 });
  });

  it('recorta el margen contra el borde de la imagen', () => {
    const ancho = 20;
    const alto = 20;
    const datos = lienzoBlanco(ancho, alto);
    for (let y = 0; y < 20; y += 1) {
      for (let x = 2; x < 18; x += 1) poner(datos, ancho, x, y, CONTORNO);
    }
    const caja = calcularCajaVideo(datos, ancho, alto);
    expect(caja?.holgada.y).toBe(0);
    expect((caja?.holgada.y ?? 0) + (caja?.holgada.alto ?? 0)).toBe(alto);
  });

  it('devuelve null si no hay nada visible', () => {
    const datos = lienzoBlanco(4, 4);
    recortarFondoBlancoConBuffer(datos, 4, 4, crearBufferRecorte(4, 4));
    expect(calcularCajaVideo(datos, 4, 4)).toBeNull();
  });
});
