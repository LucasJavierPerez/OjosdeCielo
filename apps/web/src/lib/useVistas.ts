import { useCallback, useEffect, useRef, useState } from 'react';
import {
  HASH_ENTRADA,
  type Ritmo,
  tiemposTransicion,
  type Vista,
  vistaDesdeHash,
} from './vistas.js';

/**
 * - `quieta`: nada en curso.
 * - `saliendo`: el velo de amanecer florece sobre la vista que se va.
 * - `entrando`: la vista nueva sube y el velo se disipa.
 */
export type Fase = 'quieta' | 'saliendo' | 'entrando';

function pidioMenosMovimiento(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function urlLimpia(): string {
  return `${window.location.pathname}${window.location.search}`;
}

/**
 * Maneja las dos vistas del sitio y la transición entre ellas.
 *
 * - La vista inicial sale del hash: los enlaces profundos abren la landing.
 * - `entrar` y `volver` empujan una entrada al historial, así que "atrás" y
 *   "adelante" del navegador recorren las mismas dos vistas con la misma
 *   transición.
 * - Entrar es lento y luminoso (~1,45 s); volver, más ligero (~1 s). Ver `tiemposTransicion`.
 * - Si el hash cambia mientras hay una transición en curso, se alcanza la vista
 *   correcta apenas termina.
 */
export function useVistas() {
  const [vista, setVista] = useState<Vista>(() => vistaDesdeHash(window.location.hash));
  const [fase, setFase] = useState<Fase>('quieta');
  const [ritmo, setRitmo] = useState<Ritmo>('lento');
  const vistaActual = useRef(vista);
  const ocupado = useRef(false);
  const temporizadores = useRef<number[]>([]);

  const programar = useCallback((accion: () => void, ms: number) => {
    temporizadores.current.push(window.setTimeout(accion, ms));
  }, []);

  const transitar = useCallback(
    (destino: Vista, actualizarUrl: boolean) => {
      if (ocupado.current || destino === vistaActual.current) return;
      ocupado.current = true;
      const tiempos = tiemposTransicion(destino, pidioMenosMovimiento());

      setRitmo(tiempos.ritmo);
      setFase('saliendo');
      programar(() => {
        if (actualizarUrl) {
          const direccion = destino === 'landing' ? HASH_ENTRADA : urlLimpia();
          window.history.pushState(null, '', direccion);
        }
        vistaActual.current = destino;
        setVista(destino);
        setFase('entrando');
        programar(() => {
          setFase('quieta');
          ocupado.current = false;
        }, tiempos.entrada);
      }, tiempos.salida);
    },
    [programar],
  );

  const entrar = useCallback(() => transitar('landing', true), [transitar]);
  const volver = useCallback(() => transitar('portada', true), [transitar]);

  // Atrás/adelante o un hash editado a mano: la URL ya cambió, sólo se transita.
  useEffect(() => {
    const alCambiarUrl = () => transitar(vistaDesdeHash(window.location.hash), false);
    window.addEventListener('popstate', alCambiarUrl);
    window.addEventListener('hashchange', alCambiarUrl);
    return () => {
      window.removeEventListener('popstate', alCambiarUrl);
      window.removeEventListener('hashchange', alCambiarUrl);
    };
  }, [transitar]);

  // Un cambio de URL durante la transición se ignoró: se alcanza al quedar quieta.
  useEffect(() => {
    if (fase === 'quieta') transitar(vistaDesdeHash(window.location.hash), false);
  }, [fase, transitar]);

  useEffect(() => {
    const pendientes = temporizadores.current;
    return () => {
      for (const id of pendientes) window.clearTimeout(id);
    };
  }, []);

  return { vista, fase, ritmo, entrar, volver };
}
