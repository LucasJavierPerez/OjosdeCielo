/**
 * Lógica pura de la pradera de la portada: generación determinista de pasto,
 * flores y semillas, y la función de viento. No toca el DOM ni el canvas —el
 * dibujo vive en `praderaDibujo.ts`— para poder probarla sin navegador.
 */

export type Generador = () => number;

/** Generador pseudoaleatorio (mulberry32): misma semilla, misma pradera. */
export function crearGenerador(semilla: number): Generador {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Rgb = readonly [number, number, number];

export interface Brizna {
  x: number;
  base: number;
  alto: number;
  ancho: number;
  /** Inclinación de reposo, en fracción del alto (±). */
  inclinacion: number;
  fase: number;
  /** Cuánto cede al viento: las briznas altas y finas se doblan más. */
  flexibilidad: number;
  color: string;
}

export type TipoFlor = 'margarita' | 'campana' | 'pompon' | 'puntito';

export interface Flor {
  x: number;
  base: number;
  alto: number;
  fase: number;
  tipo: TipoFlor;
  radio: number;
  color: string;
  centro: string;
}

export interface Espiga {
  x: number;
  base: number;
  alto: number;
  fase: number;
  largo: number;
  color: string;
}

export interface Mancha {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rgb: Rgb;
  alfa: number;
}

export interface Mota {
  x: number;
  y: number;
  fase: number;
  tam: number;
  /** Píxeles por segundo hacia la derecha. */
  vel: number;
  /** Polen dorado: una motita con halo cálido en lugar de una semilla de diente de león. */
  dorada: boolean;
}

export interface Capa {
  briznas: Brizna[];
  flores: Flor[];
  espigas: Espiga[];
}

export interface OpcionesCapa {
  ancho: number;
  alto: number;
  semilla: number;
  /** Briznas por píxel de ancho. */
  densidad: number;
  /** Rango vertical donde nacen las raíces, como fracción del alto del lienzo. */
  baseDesde: number;
  baseHasta: number;
  /** Rango de altura de las briznas, como fracción del alto del lienzo. */
  altoDesde: number;
  altoHasta: number;
  anchoDesde: number;
  anchoHasta: number;
  paleta: readonly string[];
  /** Flores cada 1000 px de ancho. */
  flores: number;
  /** Espigas cada 1000 px de ancho. */
  espigas: number;
}

export const VERDES_FONDO: readonly string[] = [
  '#7f9f6c',
  '#8bab76',
  '#97b682',
  '#a3c08c',
  '#86a674',
  '#b0c99a',
  '#8aa87a',
  '#9bbd9b',
];

export const VERDES_FRENTE: readonly string[] = [
  '#3d6b3a',
  '#4c7c3e',
  '#5b8c3f',
  '#6b9c44',
  '#7fae4c',
  '#95c157',
  '#3f7a5c',
  '#4f9378',
  '#5a7f35',
  '#8a9a3a',
  '#a6c35f',
  '#2f5d3a',
];

const COLORES_FLOR: readonly { color: string; centro: string; tipo: TipoFlor }[] = [
  { color: '#8c1d61', centro: '#f3d27a', tipo: 'campana' },
  { color: '#a8397d', centro: '#f6dd8d', tipo: 'campana' },
  { color: '#8c1d61', centro: '#c25a8f', tipo: 'pompon' },
  { color: '#d9674a', centro: '#f6dd8d', tipo: 'campana' },
  { color: '#c4623f', centro: '#f0c98a', tipo: 'pompon' },
  { color: '#fffdf4', centro: '#f3cf5f', tipo: 'margarita' },
  { color: '#fffdf4', centro: '#f3cf5f', tipo: 'margarita' },
  { color: '#a9d6ee', centro: '#fffdf4', tipo: 'puntito' },
  { color: '#fffdf4', centro: '#fffdf4', tipo: 'puntito' },
];

const COLORES_ESPIGA: readonly string[] = ['#c9b67a', '#d6c68c', '#b8aa6c', '#bcc48f'];

export const RGB_SUELO: readonly Rgb[] = [
  [167, 191, 143],
  [125, 154, 93],
  [154, 164, 100],
  [143, 199, 178],
  [198, 214, 138],
  [110, 142, 98],
];

function elegir<T>(rnd: Generador, lista: readonly T[]): T {
  const elegido = lista[Math.floor(rnd() * lista.length)];
  if (elegido === undefined) throw new Error('Lista vacía');
  return elegido;
}

/**
 * Siembra una capa de pasto. Las raíces se reparten entre `baseDesde` y
 * `baseHasta` (profundidad) y la altura se acorta hacia los costados, para que
 * el prado parezca una isla y no una franja de borde a borde.
 */
export function crearCapa(opciones: OpcionesCapa): Capa {
  const { ancho, alto, densidad, paleta } = opciones;
  const rnd = crearGenerador(opciones.semilla);
  const cantidad = Math.max(0, Math.round(ancho * densidad));

  const envolvente = (x: number): number => 0.5 + 0.5 * Math.sin(Math.PI * clamp(x / ancho, 0, 1));

  const briznas: Brizna[] = [];
  for (let i = 0; i < cantidad; i += 1) {
    const x = -16 + rnd() * (ancho + 32);
    const profundidad = rnd();
    const base =
      alto * (opciones.baseDesde + (opciones.baseHasta - opciones.baseDesde) * profundidad);
    const factor = opciones.altoDesde + (opciones.altoHasta - opciones.altoDesde) * rnd() ** 1.5;
    const altura = alto * factor * (0.55 + 0.45 * envolvente(x));
    const fina = rnd();
    briznas.push({
      x,
      base,
      alto: altura,
      ancho: opciones.anchoDesde + (opciones.anchoHasta - opciones.anchoDesde) * (1 - fina),
      inclinacion: (rnd() - 0.5) * 0.34,
      fase: rnd() * Math.PI * 2,
      flexibilidad: 0.55 + 0.7 * fina,
      color: elegir(rnd, paleta),
    });
  }
  // De lejos a cerca: las raíces más abajo se pintan después.
  briznas.sort((a, b) => a.base - b.base);

  const flores: Flor[] = [];
  const cantidadFlores = Math.round((ancho / 1000) * opciones.flores);
  for (let i = 0; i < cantidadFlores; i += 1) {
    const x = ancho * (0.04 + rnd() * 0.92);
    const variedad = elegir(rnd, COLORES_FLOR);
    const base = alto * (opciones.baseDesde + (opciones.baseHasta - opciones.baseDesde) * rnd());
    flores.push({
      x,
      base,
      alto:
        alto *
        (opciones.altoDesde + (opciones.altoHasta - opciones.altoDesde) * (0.35 + 0.6 * rnd())) *
        (0.6 + 0.4 * envolvente(x)),
      fase: rnd() * Math.PI * 2,
      tipo: variedad.tipo,
      radio: variedad.tipo === 'puntito' ? 1.8 + rnd() * 1.1 : 3 + rnd() * 2.6,
      color: variedad.color,
      centro: variedad.centro,
    });
  }
  flores.sort((a, b) => a.base - b.base);

  const espigas: Espiga[] = [];
  const cantidadEspigas = Math.round((ancho / 1000) * opciones.espigas);
  for (let i = 0; i < cantidadEspigas; i += 1) {
    const x = ancho * (0.03 + rnd() * 0.94);
    espigas.push({
      x,
      base: alto * (opciones.baseDesde + (opciones.baseHasta - opciones.baseDesde) * rnd()),
      alto:
        alto *
        (opciones.altoDesde + (opciones.altoHasta - opciones.altoDesde) * (0.7 + 0.5 * rnd())) *
        (0.6 + 0.4 * envolvente(x)),
      fase: rnd() * Math.PI * 2,
      largo: 9 + rnd() * 9,
      color: elegir(rnd, COLORES_ESPIGA),
    });
  }
  espigas.sort((a, b) => a.base - b.base);

  return { briznas, flores, espigas };
}

/** Manchas de acuarela para el suelo: se reparten dentro de una elipse. */
export function crearManchas(ancho: number, alto: number, semilla: number): Mancha[] {
  const rnd = crearGenerador(semilla);
  const cantidad = Math.round(22 + ancho / 36);
  const manchas: Mancha[] = [];
  for (let i = 0; i < cantidad; i += 1) {
    const angulo = rnd() * Math.PI * 2;
    const radio = Math.sqrt(rnd());
    manchas.push({
      x: ancho * (0.5 + 0.46 * radio * Math.cos(angulo)),
      y: alto * (0.8 + 0.17 * radio * Math.sin(angulo)),
      rx: ancho * (0.05 + rnd() * 0.12),
      ry: alto * (0.07 + rnd() * 0.12),
      rgb: elegir(rnd, RGB_SUELO),
      alfa: 0.24 + rnd() * 0.3,
    });
  }
  return manchas;
}

/** Semillas de diente de león y polen dorado que flotan en el aire. */
export function crearMotas(ancho: number, alto: number, semilla: number, cantidad: number): Mota[] {
  const rnd = crearGenerador(semilla);
  const motas: Mota[] = [];
  for (let i = 0; i < cantidad; i += 1) {
    motas.push({
      x: rnd() * ancho,
      y: alto * (0.12 + rnd() * 0.55),
      fase: rnd() * Math.PI * 2,
      tam: 1.3 + rnd() * 1.4,
      vel: 5 + rnd() * 9,
      dorada: rnd() < 0.42,
    });
  }
  return motas;
}

export interface PaletaMariposa {
  /** Color principal de las alas. */
  ala: string;
  /** Centro más claro, para el degradado de acuarela. */
  alaClara: string;
  /** Mancha del borde de las alas. */
  mancha: string;
}

export interface Mariposa {
  /** Centro del recorrido, como fracción del lienzo. */
  cx: number;
  cy: number;
  /** Amplitud del ocho, como fracción del ancho y del alto del lienzo. */
  ax: number;
  ay: number;
  /** Radianes por segundo a lo largo del recorrido. */
  ritmo: number;
  fase: number;
  /** Semienvergadura (lo que mide un ala abierta), en px. */
  tam: number;
  paleta: PaletaMariposa;
}

export interface PosicionMariposa {
  x: number;
  y: number;
  /** Inclinación del cuerpo según hacia dónde avanza, en radianes. */
  angulo: number;
  /** Apertura de las alas: 0,2 casi cerradas … 1 abiertas del todo. */
  aleteo: number;
}

/**
 * Dos mariposas: una crema y dorada que ronda al gato atigrado y otra verde
 * agua con bayas que ronda al perro manchado.
 */
export function crearMariposas(semilla: number): Mariposa[] {
  const rnd = crearGenerador(semilla);
  return [
    {
      cx: 0.78,
      cy: 0.46,
      ax: 0.075,
      ay: 0.16,
      ritmo: 0.46 + rnd() * 0.06,
      fase: rnd() * Math.PI * 2,
      tam: 16,
      paleta: { ala: '#f0cd78', alaClara: '#fff7de', mancha: '#8c1d61' },
    },
    {
      cx: 0.42,
      cy: 0.4,
      ax: 0.09,
      ay: 0.14,
      ritmo: 0.37 + rnd() * 0.06,
      fase: rnd() * Math.PI * 2,
      tam: 14,
      paleta: { ala: '#8fd0c0', alaClara: '#f1fbf4', mancha: '#c4623f' },
    },
  ];
}

/**
 * Dónde está una mariposa en un instante: un ocho de Lissajous con un ritmo
 * desparejo —casi se detiene en un extremo, como posada en una flor— y un
 * temblor de vuelo encima. `elevacion` (0…1) la sube hacia el cielo: es lo que
 * aportan el puntero cercano y la ráfaga de la salida.
 */
export function posicionMariposa(
  m: Mariposa,
  tiempoMs: number,
  ancho: number,
  alto: number,
  elevacion: number,
): PosicionMariposa {
  const u = (tiempoMs / 1000) * m.ritmo + m.fase;
  // d(s)/d(u) = 1 + 0,9·cos(u/2): vuela, casi se posa, vuelve a volar.
  const s = u + 1.8 * Math.sin(u * 0.5);
  const subida = clamp(elevacion, 0, 1);
  const x = ancho * (m.cx + m.ax * Math.sin(s) + subida * 0.04) + Math.sin(s * 5.3 + m.fase) * 1.8;
  const y =
    alto * (m.cy + m.ay * 0.5 * Math.sin(2 * s) - subida * 0.55) + Math.sin(s * 7 + m.fase) * 2.4;
  return {
    x,
    y,
    angulo: clamp(Math.cos(s) * 0.35, -0.35, 0.35),
    aleteo: 0.22 + 0.78 * Math.abs(Math.sin(s * 24)),
  };
}

export type TipoChispa = 'corazon' | 'vilano' | 'destello' | 'petalo';

/** Partícula suave que sube con la brisa: caricias, pétalos y polen de la salida. */
export interface Chispa {
  x: number;
  y: number;
  vx: number;
  vy: number;
  edad: number;
  vida: number;
  tam: number;
  giro: number;
  fase: number;
  tipo: TipoChispa;
  color: string;
}

const COLORES_PETALO: readonly string[] = ['#f6d3dc', '#fff0d2', '#d8ecd9', '#f3e2a4', '#f0bccb'];
const COLORES_DESTELLO: readonly string[] = ['#f6dd8d', '#fff4c8', '#f3cf5f'];

/**
 * Entre tres y cinco chispas al acariciar a una mascota: un corazón pastel casi
 * seguro, y el resto vilanos y destellos dorados que se van con el viento.
 */
export function crearChispas(x: number, y: number, semilla: number): Chispa[] {
  const rnd = crearGenerador(semilla);
  const cantidad = 3 + Math.floor(rnd() * 3);
  const chispas: Chispa[] = [];
  for (let i = 0; i < cantidad; i += 1) {
    const tipo: TipoChispa = i === 0 ? 'corazon' : rnd() < 0.5 ? 'vilano' : 'destello';
    chispas.push({
      x: x + (rnd() - 0.5) * 34,
      y: y + (rnd() - 0.5) * 10,
      vx: (rnd() - 0.35) * 14,
      vy: -(20 + rnd() * 16),
      edad: -i * 90,
      vida: 1500 + rnd() * 700,
      tam: tipo === 'corazon' ? 6.5 + rnd() * 2 : 2.2 + rnd() * 1.6,
      giro: (rnd() - 0.5) * 0.8,
      fase: rnd() * Math.PI * 2,
      tipo,
      color:
        tipo === 'corazon'
          ? '#f0a9bd'
          : tipo === 'vilano'
            ? '#fffdf4'
            : elegir(rnd, COLORES_DESTELLO),
    });
  }
  return chispas;
}

/**
 * Pétalos y polen que la ráfaga de "Entrar" levanta del prado: nacen a ras del
 * pasto, repartidos a lo ancho, y suben en diagonal con el viento.
 */
export function crearPetalos(
  ancho: number,
  alto: number,
  semilla: number,
  cantidad: number,
): Chispa[] {
  const rnd = crearGenerador(semilla);
  const chispas: Chispa[] = [];
  for (let i = 0; i < cantidad; i += 1) {
    const petalo = rnd() < 0.55;
    chispas.push({
      x: ancho * (0.06 + rnd() * 0.88),
      y: alto * (0.62 + rnd() * 0.32),
      vx: 26 + rnd() * 40,
      vy: -(46 + rnd() * 70),
      edad: -rnd() * 260,
      vida: 1100 + rnd() * 700,
      tam: petalo ? 3.2 + rnd() * 2.4 : 1.8 + rnd() * 1.4,
      giro: (rnd() - 0.5) * 3,
      fase: rnd() * Math.PI * 2,
      tipo: petalo ? 'petalo' : 'destello',
      color: petalo ? elegir(rnd, COLORES_PETALO) : elegir(rnd, COLORES_DESTELLO),
    });
  }
  return chispas;
}

/**
 * Avanza una chispa `dtMs` y dice si sigue viva. Mientras `edad` es negativa
 * espera su turno; la brisa (−1…1) la empuja de costado.
 */
export function avanzarChispa(c: Chispa, dtMs: number, brisa: number): boolean {
  c.edad += dtMs;
  if (c.edad < 0) return true;
  const dt = dtMs / 1000;
  c.x += (c.vx + brisa * 30 + Math.sin(c.edad * 0.004 + c.fase) * 9) * dt;
  c.y += c.vy * dt;
  return c.edad < c.vida;
}

/** Opacidad de una chispa: aparece, se sostiene y se disuelve (0 si aún espera). */
export function opacidadChispa(c: Chispa): number {
  if (c.edad <= 0 || c.edad >= c.vida) return 0;
  const progreso = c.edad / c.vida;
  return Math.sin(progreso * Math.PI) ** 0.7;
}

export function clamp(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

/**
 * Viento en un punto y un instante: una ola que recorre el prado más un
 * segundo armónico más rápido, desplazadas por `brisa` (−1…1), que es lo que
 * aporta el puntero. Devuelve un factor de inclinación (≈ −1,3…1,3).
 */
export function viento(x: number, tiempoMs: number, brisa: number): number {
  const ola = Math.sin(x * 0.0036 + tiempoMs * 0.0011) * 0.5;
  const armonico = Math.sin(x * 0.0094 - tiempoMs * 0.0017 + 1.3) * 0.2;
  return ola + armonico + brisa * 0.85;
}
