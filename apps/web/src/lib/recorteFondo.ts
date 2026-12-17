/**
 * Recorte de fondo blanco para las acuarelas de las mascotas. Es una función
 * pura sobre los bytes RGBA de un `ImageData`: no toca el DOM, así que se
 * prueba sin navegador. La carga y el canvas viven en `cargarMascotas.ts`.
 *
 * Idea: el fondo es el blanco *conectado con el borde de la imagen*. Se inunda
 * desde los cuatro bordes (4-conectividad, así un contorno que sólo se toca en
 * diagonal también sella) y sólo eso pasa a transparente. El pelaje blanco que
 * queda adentro del contorno del animal no se toca.
 */

/** Distancia máxima al blanco (por canal) para considerar un píxel "fondo". */
export const TOLERANCIA_BLANCO = 24;

/** Cuántas veces la tolerancia dura el degradado del borde (1.er píxel / 2.º píxel). */
const ANCHO_DEGRADADO_BORDE = 5;
const ANCHO_DEGRADADO_SEGUNDO = 3;

/** Qué tan lejos del blanco está un píxel: el mayor faltante entre sus canales. */
function distanciaAlBlanco(datos: Uint8ClampedArray, indice: number): number {
  const r = datos[indice] ?? 255;
  const g = datos[indice + 1] ?? 255;
  const b = datos[indice + 2] ?? 255;
  return Math.max(255 - r, 255 - g, 255 - b);
}

function limitar01(valor: number): number {
  return valor < 0 ? 0 : valor > 1 ? 1 : valor;
}

/**
 * Pone alfa 0 al fondo blanco conectado con los bordes y suaviza 1–2 px el
 * contorno para que no quede halo blanco ni escalones contra el pasto.
 *
 * @param tolerancia distancia máxima al blanco para contar como fondo (24 por defecto).
 */
export function recortarFondoBlanco(
  datos: Uint8ClampedArray,
  ancho: number,
  alto: number,
  tolerancia: number = TOLERANCIA_BLANCO,
): void {
  const total = ancho * alto;
  if (total === 0 || datos.length < total * 4) return;

  // 1. Inundación desde los cuatro bordes sobre el blanco.
  const fondo = new Uint8Array(total);
  const cola = new Int32Array(total);
  let inicio = 0;
  let fin = 0;

  const sembrar = (x: number, y: number) => {
    const p = y * ancho + x;
    if (fondo[p] === 1 || distanciaAlBlanco(datos, p * 4) > tolerancia) return;
    fondo[p] = 1;
    cola[fin] = p;
    fin += 1;
  };

  for (let x = 0; x < ancho; x += 1) {
    sembrar(x, 0);
    sembrar(x, alto - 1);
  }
  for (let y = 0; y < alto; y += 1) {
    sembrar(0, y);
    sembrar(ancho - 1, y);
  }

  while (inicio < fin) {
    const p = cola[inicio] ?? 0;
    inicio += 1;
    const x = p % ancho;
    const y = (p - x) / ancho;
    if (x > 0) sembrar(x - 1, y);
    if (x < ancho - 1) sembrar(x + 1, y);
    if (y > 0) sembrar(x, y - 1);
    if (y < alto - 1) sembrar(x, y + 1);
  }

  // 2. Los píxeles de primer plano a 1 px (8 vecinos) del fondo forman el
  //    primer anillo; los que tocan ese anillo forman el segundo.
  const anillo = new Uint8Array(total);
  const vecinoDe = (x: number, y: number, marca: Uint8Array, valor: number): boolean => {
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= ancho || ny >= alto) continue;
        if (marca[ny * ancho + nx] === valor) return true;
      }
    }
    return false;
  };

  for (let y = 0; y < alto; y += 1) {
    for (let x = 0; x < ancho; x += 1) {
      const p = y * ancho + x;
      if (fondo[p] === 0 && vecinoDe(x, y, fondo, 1)) anillo[p] = 1;
    }
  }
  for (let y = 0; y < alto; y += 1) {
    for (let x = 0; x < ancho; x += 1) {
      const p = y * ancho + x;
      if (fondo[p] === 0 && anillo[p] === 0 && vecinoDe(x, y, anillo, 1)) anillo[p] = 2;
    }
  }

  // 3. Fondo → transparente; anillos → alfa gradual y color sin el blanco del fondo.
  for (let p = 0; p < total; p += 1) {
    const i = p * 4;
    if (fondo[p] === 1) {
      datos[i + 3] = 0;
      continue;
    }
    const marca = anillo[p];
    if (marca === 0) continue;

    const distancia = distanciaAlBlanco(datos, i);
    // Blanco "encerrado" que sólo roza el fondo en diagonal: es pelaje, no borde.
    if (distancia <= tolerancia) continue;

    const ancha = tolerancia * (marca === 1 ? ANCHO_DEGRADADO_BORDE : ANCHO_DEGRADADO_SEGUNDO);
    const a = limitar01((distancia - tolerancia) / ancha);
    if (a >= 1) continue;
    if (a === 0) {
      datos[i + 3] = 0;
      continue;
    }
    // El píxel es una mezcla de color y blanco: se le resta el blanco para que
    // el borde no deje un halo claro sobre el pasto.
    for (let canal = 0; canal < 3; canal += 1) {
      const mezcla = datos[i + canal] ?? 255;
      datos[i + canal] = Math.round((mezcla - 255 * (1 - a)) / a);
    }
    datos[i + 3] = Math.round(a * 255);
  }
}

export interface CajaPixeles {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

/** Rectángulo mínimo que envuelve los píxeles visibles (alfa > 8), o `null` si no hay. */
export function cajaOpaca(
  datos: Uint8ClampedArray,
  ancho: number,
  alto: number,
): CajaPixeles | null {
  let minX = ancho;
  let minY = alto;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < alto; y += 1) {
    for (let x = 0; x < ancho; x += 1) {
      if ((datos[(y * ancho + x) * 4 + 3] ?? 0) <= 8) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, ancho: maxX - minX + 1, alto: maxY - minY + 1 };
}

// ---------------------------------------------------------------------------
// Recorte cuadro a cuadro (video)
// ---------------------------------------------------------------------------

/** Tolerancia al blanco para video: el códec ensucia el fondo (253, 254…) y lo hace ruidoso. */
export const TOLERANCIA_BLANCO_VIDEO = 26;

/** Margen de seguridad alrededor del animal en el primer cuadro (colas y orejas que se mueven). */
export const RELLENO_CAJA_VIDEO = 0.06;

/**
 * Espacio de trabajo reutilizable del recorte: se crea una vez y se reusa en
 * cada cuadro, así el bucle de video no genera basura para el recolector.
 */
export interface BufferRecorte {
  /** Marca por píxel: 0 primer plano · 1 fondo · 2 primer anillo · 3 segundo anillo. */
  visitado: Uint8Array;
  /** Cola de la inundación; después guarda, en orden, el fondo y los dos anillos. */
  cola: Int32Array;
}

/** Reserva el espacio para imágenes de hasta `ancho * alto` píxeles. */
export function crearBufferRecorte(ancho: number, alto: number): BufferRecorte {
  const total = Math.max(0, Math.floor(ancho) * Math.floor(alto));
  return { visitado: new Uint8Array(total), cola: new Int32Array(total) };
}

/**
 * Igual que `recortarFondoBlanco` (mismo resultado), pero sin reservar memoria:
 * usa el `buffer` recibido y recorre sólo el fondo y los dos anillos de borde en
 * vez de escanear toda la imagen. Si el buffer es más chico que `ancho * alto`
 * no hace nada (la imagen queda intacta).
 *
 * @param tolerancia distancia máxima al blanco para contar como fondo (26 por defecto).
 */
export function recortarFondoBlancoConBuffer(
  datos: Uint8ClampedArray,
  ancho: number,
  alto: number,
  buffer: BufferRecorte,
  tolerancia: number = TOLERANCIA_BLANCO_VIDEO,
): void {
  const total = ancho * alto;
  if (total === 0 || datos.length < total * 4) return;
  const { visitado, cola } = buffer;
  if (visitado.length < total || cola.length < total) return;

  visitado.fill(0, 0, total);
  let inicio = 0;
  let fin = 0;

  const sembrar = (x: number, y: number) => {
    const p = y * ancho + x;
    if (visitado[p] === 1 || distanciaAlBlanco(datos, p * 4) > tolerancia) return;
    visitado[p] = 1;
    cola[fin] = p;
    fin += 1;
  };

  // 1. Inundación desde los cuatro bordes sobre el blanco (4-conectividad).
  for (let x = 0; x < ancho; x += 1) {
    sembrar(x, 0);
    sembrar(x, alto - 1);
  }
  for (let y = 0; y < alto; y += 1) {
    sembrar(0, y);
    sembrar(ancho - 1, y);
  }
  while (inicio < fin) {
    const p = cola[inicio] ?? 0;
    inicio += 1;
    const x = p % ancho;
    const y = (p - x) / ancho;
    if (x > 0) sembrar(x - 1, y);
    if (x < ancho - 1) sembrar(x + 1, y);
    if (y > 0) sembrar(x, y - 1);
    if (y < alto - 1) sembrar(x, y + 1);
  }
  const finFondo = fin;

  // 2. Anillos: los vecinos (8) de primer plano de cada píxel de fondo forman el
  //    primer anillo; los vecinos de ese anillo, el segundo. Se anexan a la cola.
  const marcarVecinos = (desde: number, hasta: number, nueva: number) => {
    for (let k = desde; k < hasta; k += 1) {
      const p = cola[k] ?? 0;
      const x = p % ancho;
      const y = (p - x) / ancho;
      const yMin = y > 0 ? y - 1 : 0;
      const yMax = y < alto - 1 ? y + 1 : y;
      const xMin = x > 0 ? x - 1 : 0;
      const xMax = x < ancho - 1 ? x + 1 : x;
      for (let ny = yMin; ny <= yMax; ny += 1) {
        for (let nx = xMin; nx <= xMax; nx += 1) {
          const q = ny * ancho + nx;
          if (visitado[q] !== 0) continue;
          visitado[q] = nueva;
          cola[fin] = q;
          fin += 1;
        }
      }
    }
  };
  marcarVecinos(0, finFondo, 2);
  const finAnillo1 = fin;
  marcarVecinos(finFondo, finAnillo1, 3);

  // 3. Fondo → transparente; anillos → alfa gradual y color sin el blanco del fondo.
  for (let k = 0; k < finFondo; k += 1) datos[(cola[k] ?? 0) * 4 + 3] = 0;
  for (let k = finFondo; k < fin; k += 1) {
    const p = cola[k] ?? 0;
    const i = p * 4;
    const distancia = distanciaAlBlanco(datos, i);
    // Blanco "encerrado" que sólo roza el fondo en diagonal: es pelaje, no borde.
    if (distancia <= tolerancia) continue;

    const ancha =
      tolerancia * (visitado[p] === 2 ? ANCHO_DEGRADADO_BORDE : ANCHO_DEGRADADO_SEGUNDO);
    const a = limitar01((distancia - tolerancia) / ancha);
    if (a >= 1) continue;
    if (a === 0) {
      datos[i + 3] = 0;
      continue;
    }
    for (let canal = 0; canal < 3; canal += 1) {
      const mezcla = datos[i + canal] ?? 255;
      datos[i + canal] = Math.round((mezcla - 255 * (1 - a)) / a);
    }
    datos[i + 3] = Math.round(a * 255);
  }
}

/**
 * Caja del animal en el primer cuadro ya recortado, con un margen (6 % por
 * defecto) para que colas y orejas en movimiento no se corten. `null` si no
 * hay nada visible. La caja queda siempre dentro de la imagen.
 */
export function calcularCajaVideo(
  datos: Uint8ClampedArray,
  ancho: number,
  alto: number,
  relleno: number = RELLENO_CAJA_VIDEO,
): { ajustada: CajaPixeles; holgada: CajaPixeles } | null {
  const ajustada = cajaOpaca(datos, ancho, alto);
  if (!ajustada) return null;
  const mx = Math.round(ajustada.ancho * relleno);
  const my = Math.round(ajustada.alto * relleno);
  const x = Math.max(0, ajustada.x - mx);
  const y = Math.max(0, ajustada.y - my);
  const derecha = Math.min(ancho, ajustada.x + ajustada.ancho + mx);
  const abajo = Math.min(alto, ajustada.y + ajustada.alto + my);
  return { ajustada, holgada: { x, y, ancho: derecha - x, alto: abajo - y } };
}
