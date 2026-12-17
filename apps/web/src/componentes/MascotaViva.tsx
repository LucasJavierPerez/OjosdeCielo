import { useEffect, useRef } from 'react';
import type { MascotaVideo } from '../lib/cargarMascotas.js';
import { recortarFondoBlancoConBuffer } from '../lib/recorteFondo.js';

/**
 * Animal en video, con el fondo blanco quitado en tiempo real: cada cuadro nuevo
 * del `<video>` se dibuja en un canvas y se recorta con un buffer reutilizable
 * (sin reservar memoria propia), así el animal respira, parpadea y mueve las
 * orejas por encima del pasto de fondo y por debajo del de frente.
 *
 * - Sólo se procesa cuando el cuadro cambió (~24 fps del video, no 60 del monitor).
 * - Con `prefers-reduced-motion`, la pestaña oculta o el animal fuera de vista el
 *   video queda en pausa: no gasta CPU ni batería. Con menos movimiento se pinta
 *   un único cuadro recortado.
 * - El canvas ocupa la caja del animal más su margen de seguridad: el botón que lo
 *   contiene mide lo mismo que el recorte JPG, así que el animal calza igual.
 *
 * Los canvas son decoración sin contenido alternativo (el botón padre ya tiene
 * `aria-label`), por eso no llevan `aria-hidden` ni `role`: Biome los rechaza en `<canvas>`.
 */
export function MascotaViva({ mascota, className }: { mascota: MascotaVideo; className?: string }) {
  const lienzoRef = useRef<HTMLCanvasElement>(null);
  const anfitrionRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const lienzo = lienzoRef.current;
    const anfitrion = anfitrionRef.current;
    if (!lienzo || !anfitrion) return;
    const ctx = lienzo.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const { video, origen, anchoLienzo, altoLienzo, buffer } = mascota;
    const consultaMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
    const estado = {
      visible: true,
      reducido: consultaMovimiento.matches,
      /** `currentTime` del último cuadro pintado. */
      ultimoTiempo: -1,
      /** Identificador del próximo cuadro pedido (0: ninguno). */
      pedido: 0,
    };
    const conCallbackDeCuadro = typeof video.requestVideoFrameCallback === 'function';

    // Algunos navegadores móviles frenan los videos fuera del documento: va escondido, adentro.
    video.setAttribute('aria-hidden', 'true');
    video.tabIndex = -1;
    Object.assign(video.style, {
      position: 'absolute',
      width: '1px',
      height: '1px',
      opacity: '0',
      pointerEvents: 'none',
    });
    anfitrion.append(video);

    const pintar = () => {
      if (video.readyState < 2) return;
      estado.ultimoTiempo = video.currentTime;
      ctx.drawImage(
        video,
        origen.x,
        origen.y,
        origen.ancho,
        origen.alto,
        0,
        0,
        anchoLienzo,
        altoLienzo,
      );
      const pixeles = ctx.getImageData(0, 0, anchoLienzo, altoLienzo);
      recortarFondoBlancoConBuffer(pixeles.data, anchoLienzo, altoLienzo, buffer);
      ctx.putImageData(pixeles, 0, 0);
    };

    const alCuadro = () => {
      estado.pedido = 0;
      if (video.paused) return;
      if (video.currentTime !== estado.ultimoTiempo) pintar();
      pedirCuadro();
    };
    const pedirCuadro = () => {
      if (estado.pedido !== 0) return;
      estado.pedido = conCallbackDeCuadro
        ? video.requestVideoFrameCallback(alCuadro)
        : requestAnimationFrame(alCuadro);
    };
    const cancelarCuadro = () => {
      if (estado.pedido === 0) return;
      if (conCallbackDeCuadro) video.cancelVideoFrameCallback(estado.pedido);
      else cancelAnimationFrame(estado.pedido);
      estado.pedido = 0;
    };

    const sincronizar = () => {
      if (!estado.reducido && estado.visible && !document.hidden) {
        if (video.paused) {
          video.play().catch(() => {
            // Sin permiso de reproducción: queda el último cuadro pintado, quieto.
          });
        }
        pedirCuadro();
        return;
      }
      cancelarCuadro();
      video.pause();
    };

    // Con menos movimiento: el primer cuadro, recortado y quieto.
    const alBuscar = () => {
      if (video.paused) pintar();
    };
    const alCambiarMovimiento = () => {
      estado.reducido = consultaMovimiento.matches;
      if (estado.reducido && video.currentTime !== 0) video.currentTime = 0;
      sincronizar();
      if (estado.reducido) pintar();
    };
    const alCambiarVisibilidad = () => sincronizar();
    const observadorVista = new IntersectionObserver(([entrada]) => {
      estado.visible = entrada?.isIntersecting ?? true;
      sincronizar();
    });

    video.addEventListener('seeked', alBuscar);
    consultaMovimiento.addEventListener('change', alCambiarMovimiento);
    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    observadorVista.observe(lienzo);

    if (estado.reducido && video.currentTime !== 0) video.currentTime = 0;
    pintar();
    sincronizar();

    return () => {
      cancelarCuadro();
      video.pause();
      video.removeEventListener('seeked', alBuscar);
      consultaMovimiento.removeEventListener('change', alCambiarMovimiento);
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      observadorVista.disconnect();
      video.remove();
    };
  }, [mascota]);

  const { encuadre } = mascota;
  return (
    <span
      ref={anfitrionRef}
      style={{ aspectRatio: mascota.proporcion }}
      className="relative block w-full"
    >
      <canvas
        ref={lienzoRef}
        width={mascota.anchoLienzo}
        height={mascota.altoLienzo}
        draggable={false}
        style={{
          left: `${encuadre.izquierda}%`,
          top: `${encuadre.arriba}%`,
          width: `${encuadre.ancho}%`,
          height: `${encuadre.alto}%`,
        }}
        className={className}
      />
    </span>
  );
}
