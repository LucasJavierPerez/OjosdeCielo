import { cn, LogoCompleto } from '@ojosdecielo/ui';
import { lazy, Suspense } from 'react';
import { clinica } from '../config/clinica.js';
import { Icono } from './Iconos.js';

// Three.js pesa: sólo se descarga al abrir la portada, nunca al entrar directo a la landing.
const PraderaThree = lazy(() => import('./PraderaThree.js'));

/**
 * Entrada poética al sitio, en una sola pantalla: la pradera en 3D de fondo, el
 * logo con el botón "Entrar" arriba y una pista casi muda abajo. Nada más.
 *
 * Mientras `saliendo` es verdadero, la cámara avanza rasante sobre el pasto (una
 * ráfaga cálida levanta polen, pétalos y mariposas) y el logo con el botón se
 * elevan y se desvanecen (ver `.portada-*` en estilos.css), justo cuando el velo
 * de amanecer de la app empieza a cubrirlo todo.
 */
export function Portada({ saliendo, alEntrar }: { saliendo: boolean; alEntrar: () => void }) {
  return (
    <section
      id="portada"
      aria-label="Bienvenida a Ojos de Cielo"
      tabIndex={-1}
      data-saliendo={saliendo}
      className="portada relative isolate h-dvh overflow-hidden bg-[#faf8f2] outline-none"
    >
      <Suspense fallback={null}>
        <PraderaThree saliendo={saliendo} />
      </Suspense>
      <div aria-hidden="true" className="resplandor pointer-events-none absolute inset-0 z-[1]" />

      <div className="portada-centro safe-top pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center px-6 pt-[clamp(14px,4.5vh,48px)] text-center">
        <LogoCompleto
          className="entrada h-[clamp(96px,20vh,190px)] w-auto max-w-[78vw] select-none"
          alt={clinica.nombre}
        />
        <button
          type="button"
          onClick={alEntrar}
          disabled={saliendo}
          className={cn(
            'entrada group pointer-events-auto mt-[clamp(8px,1.8vh,18px)] inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-slate-900 px-9 py-3.5 text-base font-semibold text-white shadow-suave transition duration-200 [animation-delay:200ms]',
            'hover:bg-marca-700 hover:shadow-flotante active:scale-[0.98]',
            'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-marca-600',
          )}
        >
          Entrar
          <Icono
            nombre="flecha"
            className="size-5 transition-transform duration-200 group-hover:translate-x-1"
          />
        </button>
      </div>
    </section>
  );
}
