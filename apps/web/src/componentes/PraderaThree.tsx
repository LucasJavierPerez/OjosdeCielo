import { cn } from '@ojosdecielo/ui';
import { useEffect, useRef, useState } from 'react';
import { crearEscena, type EscenaHandle } from '../escena/escenaPrincipal.js';
import { pidioMenosMovimiento, tiemposTransicion } from '../lib/vistas.js';

type Estado = 'cargando' | 'lista' | 'sinWebgl';

const BOTON_GIRO = cn(
  'grid size-[34px] cursor-pointer place-items-center rounded-full border border-marca-600/30 bg-white/45 text-base leading-none text-marca-700/80 transition-colors duration-200',
  'hover:bg-white/85 hover:text-marca-700',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca-600',
  'motion-reduce:hidden',
);

/**
 * La pradera en 3D de la portada (Three.js): un lienzo WebGL a pantalla completa
 * con dos perros y dos gatos, más la pista inferior con los botones de giro.
 *
 * Se carga con `lazy` desde la portada, así que quien entra directo a la landing
 * ni siquiera descarga Three.js. El lienzo se crea y se destruye acá adentro: al
 * desmontar (al entrar a la landing) se libera todo el contexto WebGL, y al volver
 * a la portada la escena nace de cero. Si el navegador no logra iniciar WebGL, no
 * se dibuja nada y la portada queda con su logo y el botón "Entrar".
 */
export default function PraderaThree({ saliendo }: { saliendo: boolean }) {
  const contenedor = useRef<HTMLDivElement>(null);
  const escena = useRef<EscenaHandle | null>(null);
  const [estado, setEstado] = useState<Estado>('cargando');

  useEffect(() => {
    const host = contenedor.current;
    if (!host) return;

    const lienzo = document.createElement('canvas');
    lienzo.className = 'pradera-lienzo';
    lienzo.setAttribute('role', 'img');
    lienzo.setAttribute('aria-label', 'Pradera en 3D con perros y gatos de Ojos de Cielo');
    host.append(lienzo);

    let manejador: EscenaHandle;
    try {
      manejador = crearEscena(lienzo, pidioMenosMovimiento());
    } catch (error) {
      console.error('No se pudo iniciar la escena 3D', error);
      lienzo.remove();
      setEstado('sinWebgl');
      return;
    }
    escena.current = manejador;
    setEstado('lista');
    // El fundido de entrada necesita un cuadro con el lienzo ya transparente.
    const cuadro = requestAnimationFrame(() => {
      lienzo.dataset.lista = 'true';
    });

    return () => {
      cancelAnimationFrame(cuadro);
      escena.current = null;
      manejador.destruir();
      lienzo.remove();
    };
  }, []);

  useEffect(() => {
    if (!saliendo) return;
    escena.current?.entrar(tiemposTransicion('landing', pidioMenosMovimiento()).salida);
  }, [saliendo]);

  return (
    <>
      <div ref={contenedor} className="absolute inset-0 z-0" />
      {estado === 'lista' && (
        <div className="portada-pista pointer-events-none absolute inset-x-0 bottom-[max(14px,env(safe-area-inset-bottom))] z-10 flex justify-center px-3">
          <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full bg-[#faf8f2]/60 px-2.5 py-1.5 text-xs tracking-wide text-slate-600 backdrop-blur-md sm:gap-3.5 sm:text-[13px]">
            <button
              type="button"
              aria-label="Girar a la izquierda"
              onClick={() => escena.current?.girar(-1)}
              className={BOTON_GIRO}
            >
              ←
            </button>
            <p className="text-center">Arrastrá para girar · Tocá el ovillo para jugar</p>
            <button
              type="button"
              aria-label="Girar a la derecha"
              onClick={() => escena.current?.girar(1)}
              className={BOTON_GIRO}
            >
              →
            </button>
          </div>
        </div>
      )}
    </>
  );
}
