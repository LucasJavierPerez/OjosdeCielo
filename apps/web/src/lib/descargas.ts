import { type MatrizQr, ZONA_SILENCIO } from './qr.js';

/** Pantalla en blanco de un lienzo fuera de pantalla. */
function crearLienzo(
  ancho: number,
  alto: number,
): { lienzo: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error('El navegador no permite dibujar en un canvas');
  return { lienzo, ctx };
}

function aBlob(lienzo: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolver, rechazar) => {
    lienzo.toBlob((blob) => {
      if (blob) resolver(blob);
      else rechazar(new Error('No se pudo generar el PNG'));
    }, 'image/png');
  });
}

function cargarImagen(src: string): Promise<HTMLImageElement> {
  return new Promise((resolver, rechazar) => {
    const imagen = new Image();
    imagen.onload = () => resolver(imagen);
    imagen.onerror = () => rechazar(new Error(`No se pudo cargar ${src}`));
    imagen.src = src;
  });
}

/** Dispara la descarga de un archivo generado en el navegador. */
export function descargarBlob(blob: Blob, nombreArchivo: string): void {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  // Revocar en el mismo tick puede cortar la descarga en Safari.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Dibuja el QR módulo por módulo, con coordenadas enteras y sin suavizado:
 * cada cuadradito sale con borde duro, que es lo que necesita una cámara.
 * `lado` es el tamaño total en píxeles, zona de silencio incluida.
 */
function dibujarQr(
  ctx: CanvasRenderingContext2D,
  matriz: MatrizQr,
  x: number,
  y: number,
  lado: number,
): void {
  const modulos = matriz.tamano + ZONA_SILENCIO * 2;
  const celda = Math.floor(lado / modulos);
  const usado = celda * modulos;
  const origenX = x + Math.floor((lado - usado) / 2) + ZONA_SILENCIO * celda;
  const origenY = y + Math.floor((lado - usado) / 2) + ZONA_SILENCIO * celda;

  ctx.fillStyle = '#000000';
  for (let fila = 0; fila < matriz.tamano; fila++) {
    for (let columna = 0; columna < matriz.tamano; columna++) {
      if (matriz.esOscuro(fila, columna)) {
        ctx.fillRect(origenX + columna * celda, origenY + fila * celda, celda, celda);
      }
    }
  }
}

/** QR solo, sobre blanco, para pegar en un flyer o en una historia. 1024 × 1024. */
export async function generarQrPng(matriz: MatrizQr): Promise<Blob> {
  const lado = 1024;
  const { lienzo, ctx } = crearLienzo(lado, lado);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, lado, lado);
  dibujarQr(ctx, matriz, 0, 0, lado);
  return aBlob(lienzo);
}

const MARCA = '#008573';
const MARCA_SUAVE = '#e3f4f0';
const ACENTO = '#8c1d61';
const TINTA = '#0f172a';
const SERIF = 'ui-serif, "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
const SANS =
  'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/** A5 (148 × 210 mm) a 300 dpi. */
const CARTEL_ANCHO = 1748;
const CARTEL_ALTO = 2480;

export interface DatosCartel {
  readonly matriz: MatrizQr;
  /** Dirección escrita debajo de los pasos, sin protocolo. */
  readonly textoUrl: string;
  readonly titulo: string;
  readonly pasos: readonly [string, string];
  readonly eslogan: string;
  readonly nombreClinica: string;
  readonly rutaLogo: string;
}

function rectRedondeado(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ancho: number,
  alto: number,
  radio: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, ancho, alto, radio);
}

/** Fija la fuente reduciendo el tamaño hasta que el texto entre en `anchoMax`. */
function ajustarFuente(
  ctx: CanvasRenderingContext2D,
  texto: string,
  peso: string,
  tamanoInicial: number,
  familia: string,
  anchoMax: number,
  estilo = '',
): number {
  let tamano = tamanoInicial;
  ctx.font = `${estilo} ${peso} ${tamano}px ${familia}`.trim();
  while (ctx.measureText(texto).width > anchoMax && tamano > 24) {
    tamano -= 2;
    ctx.font = `${estilo} ${peso} ${tamano}px ${familia}`.trim();
  }
  return tamano;
}

/**
 * Cartel A5 listo para imprimir: logo, título, QR, pasos, dirección y eslogan.
 * Se dibuja en un canvas fuera de pantalla; el logo es del mismo origen, así
 * que el canvas no queda "contaminado" y `toBlob` funciona.
 */
export async function generarCartelPng(datos: DatosCartel): Promise<Blob> {
  const logo = await cargarImagen(datos.rutaLogo);
  const { lienzo, ctx } = crearLienzo(CARTEL_ANCHO, CARTEL_ALTO);
  const centro = CARTEL_ANCHO / 2;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CARTEL_ANCHO, CARTEL_ALTO);

  // Marco
  ctx.lineWidth = 10;
  ctx.strokeStyle = MARCA;
  rectRedondeado(ctx, 60, 60, CARTEL_ANCHO - 120, CARTEL_ALTO - 120, 72);
  ctx.stroke();

  // Logo
  const altoLogo = 560;
  const anchoLogo = Math.round((altoLogo * logo.naturalWidth) / logo.naturalHeight);
  ctx.drawImage(logo, centro - anchoLogo / 2, 140, anchoLogo, altoLogo);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Título
  ctx.fillStyle = TINTA;
  ajustarFuente(ctx, datos.titulo, '700', 124, SERIF, CARTEL_ANCHO - 280);
  ctx.fillText(datos.titulo, centro, 830);

  // QR sobre una tarjeta con borde
  const tarjeta = 840;
  const tarjetaX = centro - tarjeta / 2;
  const tarjetaY = 940;
  ctx.fillStyle = '#ffffff';
  rectRedondeado(ctx, tarjetaX, tarjetaY, tarjeta, tarjeta, 56);
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = MARCA_SUAVE;
  ctx.stroke();
  dibujarQr(ctx, datos.matriz, tarjetaX + 20, tarjetaY + 20, tarjeta - 40);

  // Pasos: los dos arrancan en el mismo borde izquierdo, y el bloque va centrado.
  const filaPasos = [1890, 1985];
  const radioCirculo = 36;
  const separacion = 28;
  ctx.font = `600 56px ${SANS}`;
  const anchoMaxPaso = Math.max(...datos.pasos.map((paso) => ctx.measureText(paso).width));
  const inicio = centro - (radioCirculo * 2 + separacion + anchoMaxPaso) / 2;
  datos.pasos.forEach((paso, indice) => {
    const y = filaPasos[indice] ?? 1890;

    ctx.fillStyle = ACENTO;
    ctx.beginPath();
    ctx.arc(inicio + radioCirculo, y, radioCirculo, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = `700 44px ${SANS}`;
    ctx.fillText(String(indice + 1), inicio + radioCirculo, y + 2);

    ctx.fillStyle = TINTA;
    ctx.textAlign = 'left';
    ctx.font = `600 56px ${SANS}`;
    ctx.fillText(paso, inicio + radioCirculo * 2 + separacion, y + 2);
  });

  // Dirección en una píldora
  ctx.textAlign = 'center';
  const anchoMaxUrl = CARTEL_ANCHO - 360;
  const tamanoUrl = ajustarFuente(ctx, datos.textoUrl, '700', 54, SANS, anchoMaxUrl);
  const anchoUrl = ctx.measureText(datos.textoUrl).width + 100;
  ctx.fillStyle = MARCA_SUAVE;
  rectRedondeado(ctx, centro - anchoUrl / 2, 2105 - 55, anchoUrl, 110, 55);
  ctx.fill();
  ctx.fillStyle = MARCA;
  ctx.font = `700 ${tamanoUrl}px ${SANS}`;
  ctx.fillText(datos.textoUrl, centro, 2107);

  // Eslogan
  ctx.fillStyle = ACENTO;
  ajustarFuente(ctx, datos.eslogan, '400', 62, SERIF, CARTEL_ANCHO - 300, 'italic');
  ctx.fillText(datos.eslogan, centro, 2290);

  return aBlob(lienzo);
}
