import QRCode from 'qrcode';

/** Matriz de módulos de un QR ya resuelta, independiente de dónde se dibuje. */
export interface MatrizQr {
  /** Módulos por lado, sin zona de silencio. */
  readonly tamano: number;
  readonly esOscuro: (fila: number, columna: number) => boolean;
}

/** Módulos en blanco que exige el estándar alrededor del código. */
export const ZONA_SILENCIO = 4;

/**
 * Nivel M y no H: la URL es corta, así que el código queda con pocos módulos y
 * cada uno sale más grande al imprimir. Escanea mejor de lejos y en un cartel
 * pegado en una vidriera.
 */
export function crearMatrizQr(texto: string): MatrizQr {
  const { size, data } = QRCode.create(texto, { errorCorrectionLevel: 'M' }).modules;
  return {
    tamano: size,
    esOscuro: (fila, columna) => data[fila * size + columna] === 1,
  };
}

/**
 * Trazado SVG de los módulos oscuros: una barra por cada tramo horizontal
 * contiguo. Es vectorial, así que el QR se ve nítido a cualquier tamaño.
 */
export function trazadoQr(matriz: MatrizQr): string {
  const partes: string[] = [];
  for (let fila = 0; fila < matriz.tamano; fila++) {
    let columna = 0;
    while (columna < matriz.tamano) {
      if (!matriz.esOscuro(fila, columna)) {
        columna++;
        continue;
      }
      const inicio = columna;
      while (columna < matriz.tamano && matriz.esOscuro(fila, columna)) columna++;
      partes.push(`M${inicio} ${fila}h${columna - inicio}v1h-${columna - inicio}z`);
    }
  }
  return partes.join('');
}
