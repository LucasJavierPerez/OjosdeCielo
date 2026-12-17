import {
  type BufferRecorte,
  type CajaPixeles,
  cajaOpaca,
  calcularCajaVideo,
  crearBufferRecorte,
  recortarFondoBlanco,
  recortarFondoBlancoConBuffer,
} from './recorteFondo.js';

/** Lado mayor máximo al procesar: el recorte es instantáneo y se ve nítido igual. */
const LADO_MAXIMO = 640;
/** Lado mayor máximo del video al recortarlo cuadro a cuadro (cada animal mide ~160–340 px). */
export const LADO_MAXIMO_VIDEO = 360;
/** Cuánto esperar a que un video muestre su primer cuadro antes de probar con el siguiente formato. */
const ESPERA_VIDEO_MS = 10_000;
/** Formatos de video que se prueban, en orden, para cada mascota. */
const EXTENSIONES_VIDEO = ['webm', 'mp4'] as const;

/** Acuarela fija: PNG transparente ya recortado a su contorno. */
export interface MascotaRecortada {
  tipo: 'imagen';
  /** PNG transparente (data URL: el CSP permite `img-src data:`). */
  url: string;
  /** Proporción ancho/alto de la imagen ya recortada a su contorno. */
  proporcion: number;
}

/**
 * Animal en video: se recorta el fondo blanco cuadro a cuadro sobre un canvas
 * (ver `MascotaViva`). La caja se mide una vez, en el primer cuadro.
 */
export interface MascotaVideo {
  tipo: 'video';
  /** Video ya decodificado (mudo, en bucle). Quien lo muestre lo reproduce y lo pausa. */
  video: HTMLVideoElement;
  /** Proporción ancho/alto del animal (sin margen): la misma que tendría su recorte JPG. */
  proporcion: number;
  /** Zona del video (px nativos) que se dibuja: el animal más un margen de seguridad. */
  origen: CajaPixeles;
  /** Tamaño en px del canvas de proceso (el margen incluido, lado mayor ≤ 360). */
  anchoLienzo: number;
  altoLienzo: number;
  /** Posición y tamaño del canvas respecto a la caja del animal, en % (margen incluido). */
  encuadre: { izquierda: number; arriba: number; ancho: number; alto: number };
  /** Espacio de trabajo del recorte, reutilizado en todos los cuadros. */
  buffer: BufferRecorte;
}

export type MascotaCargada = MascotaRecortada | MascotaVideo;

function cargarImagen(url: string): Promise<HTMLImageElement> {
  return new Promise((resolver, rechazar) => {
    const imagen = new Image();
    imagen.decoding = 'async';
    imagen.onload = () => resolver(imagen);
    imagen.onerror = () => rechazar(new Error(`No se pudo cargar ${url}`));
    imagen.src = url;
  });
}

/**
 * Descarga una acuarela, le quita el fondo blanco y la recorta a su contorno.
 * Rechaza si la imagen no existe, no decodifica o no queda nada visible.
 */
export async function cargarMascotaRecortada(url: string): Promise<MascotaRecortada> {
  const imagen = await cargarImagen(url);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.naturalWidth, imagen.naturalHeight));
  const ancho = Math.round(imagen.naturalWidth * escala);
  const alto = Math.round(imagen.naturalHeight * escala);
  if (ancho === 0 || alto === 0) throw new Error(`Imagen vacía: ${url}`);

  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D no disponible');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imagen, 0, 0, ancho, alto);

  const pixeles = ctx.getImageData(0, 0, ancho, alto);
  recortarFondoBlanco(pixeles.data, ancho, alto);
  const caja = cajaOpaca(pixeles.data, ancho, alto);
  // Menos del 2 % visible: no era una acuarela sobre blanco (o es un error de carga).
  if (!caja || caja.ancho * caja.alto < ancho * alto * 0.02) {
    throw new Error(`Nada que recortar en ${url}`);
  }
  ctx.putImageData(pixeles, 0, 0);

  const recorte = document.createElement('canvas');
  recorte.width = caja.ancho;
  recorte.height = caja.alto;
  const ctxRecorte = recorte.getContext('2d');
  if (!ctxRecorte) throw new Error('Canvas 2D no disponible');
  ctxRecorte.drawImage(lienzo, caja.x, caja.y, caja.ancho, caja.alto, 0, 0, caja.ancho, caja.alto);

  return {
    tipo: 'imagen',
    url: recorte.toDataURL('image/png'),
    proporcion: caja.ancho / caja.alto,
  };
}

/**
 * Descarga un video y espera su primer cuadro. Rechaza si el archivo no existe
 * (en el servidor de desarrollo un faltante devuelve `index.html` con 200: eso
 * dispara `error` en el `<video>`), si no es un video válido o si tarda demasiado.
 */
function cargarVideo(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolver, rechazar) => {
    const video = document.createElement('video');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';

    const alCargar = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) terminar(null);
      else terminar(new Error(`Video sin imagen: ${url}`));
    };
    const alFallar = () => terminar(new Error(`No se pudo cargar ${url}`));
    const temporizador = window.setTimeout(
      () => terminar(new Error(`Video demasiado lento: ${url}`)),
      ESPERA_VIDEO_MS,
    );
    const terminar = (error: Error | null) => {
      window.clearTimeout(temporizador);
      video.removeEventListener('loadeddata', alCargar);
      video.removeEventListener('error', alFallar);
      if (error) {
        // Corta la descarga pendiente para no dejar un video colgado en segundo plano.
        video.removeAttribute('src');
        video.load();
        rechazar(error);
      } else {
        resolver(video);
      }
    };

    video.addEventListener('loadeddata', alCargar);
    video.addEventListener('error', alFallar);
    video.src = url;
    video.load();
  });
}

/**
 * Carga un video de mascota y mide al animal en su primer cuadro: le quita el
 * fondo blanco, calcula su caja (con ~6 % de margen para colas y orejas que se
 * mueven) y deja listo el espacio de trabajo del recorte. Rechaza si no hay video
 * válido o si el primer cuadro no tiene nada que recortar.
 */
export async function cargarMascotaVideo(url: string): Promise<MascotaVideo> {
  const video = await cargarVideo(url);
  const nativoAncho = video.videoWidth;
  const nativoAlto = video.videoHeight;
  const escala = Math.min(1, LADO_MAXIMO_VIDEO / Math.max(nativoAncho, nativoAlto));
  const ancho = Math.round(nativoAncho * escala);
  const alto = Math.round(nativoAlto * escala);
  if (ancho === 0 || alto === 0) throw new Error(`Video vacío: ${url}`);

  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D no disponible');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(video, 0, 0, ancho, alto);

  const pixeles = ctx.getImageData(0, 0, ancho, alto);
  const buffer = crearBufferRecorte(ancho, alto);
  recortarFondoBlancoConBuffer(pixeles.data, ancho, alto, buffer);
  const cajas = calcularCajaVideo(pixeles.data, ancho, alto);
  if (!cajas || cajas.ajustada.ancho * cajas.ajustada.alto < ancho * alto * 0.02) {
    throw new Error(`Nada que recortar en ${url}`);
  }

  const { ajustada, holgada } = cajas;
  return {
    tipo: 'video',
    video,
    proporcion: ajustada.ancho / ajustada.alto,
    origen: {
      x: holgada.x / escala,
      y: holgada.y / escala,
      ancho: holgada.ancho / escala,
      alto: holgada.alto / escala,
    },
    anchoLienzo: holgada.ancho,
    altoLienzo: holgada.alto,
    encuadre: {
      izquierda: ((holgada.x - ajustada.x) / ajustada.ancho) * 100,
      arriba: ((holgada.y - ajustada.y) / ajustada.alto) * 100,
      ancho: (holgada.ancho / ajustada.ancho) * 100,
      alto: (holgada.alto / ajustada.alto) * 100,
    },
    buffer,
  };
}

/**
 * Una mascota, de la mejor a la peor fuente: video `.webm`, video `.mp4`, acuarela
 * `.jpg`. Cada una se resuelve por su cuenta, así los videos se pueden ir sumando
 * de a uno. Resuelve `null` si no existe ninguna de las tres.
 */
export async function cargarMascota(id: string): Promise<MascotaCargada | null> {
  for (const extension of EXTENSIONES_VIDEO) {
    try {
      return await cargarMascotaVideo(`/mascotas/${id}.${extension}`);
    } catch {
      // Falta o no se decodifica: se prueba el siguiente formato.
    }
  }
  try {
    return await cargarMascotaRecortada(`/mascotas/${id}.jpg`);
  } catch {
    return null;
  }
}

let pendiente: Promise<(MascotaCargada | null)[] | null> | null = null;

/**
 * Carga las mascotas una sola vez por sesión (volver a la portada no reprocesa).
 * El resultado sigue el orden de `ids`; una mascota que no existe en ningún formato
 * es `null`. Resuelve `null` entero sólo si faltan todas: la portada usa entonces el SVG.
 */
export function cargarMascotas(ids: readonly string[]): Promise<(MascotaCargada | null)[] | null> {
  pendiente ??= Promise.all(ids.map(cargarMascota)).then((mascotas) =>
    mascotas.some((mascota) => mascota !== null) ? mascotas : null,
  );
  return pendiente;
}
