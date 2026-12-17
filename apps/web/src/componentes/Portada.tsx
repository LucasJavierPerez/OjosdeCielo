import { cn, LogoCompleto } from '@ojosdecielo/ui';
import { clinica } from '../config/clinica.js';
import { Icono } from './Iconos.js';
import { PraderaMascotas } from './PraderaMascotas.js';

/** Nubes de amanecer: sólo degradados CSS, quietas a la vista y a la deriva si hay movimiento. */
function CielosDeAmanecer() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-2/3 bg-gradient-to-b from-[#f6efe3] to-transparent" />
      <div className="nube nube-1 absolute -left-[12%] top-[6%] h-64 w-[44rem] max-w-[90vw]" />
      <div className="nube nube-2 absolute -right-[10%] top-[14%] h-56 w-[40rem] max-w-[84vw]" />
      <div className="nube nube-3 absolute left-[22%] top-[34%] h-48 w-[36rem] max-w-[80vw]" />
    </div>
  );
}

/**
 * Entrada poética al sitio, en una sola pantalla: el logo, el botón "Entrar" y,
 * abajo, un prado vivo con dos perros y dos gatos. Nada más.
 *
 * Mientras `saliendo` es verdadero, el prado avanza despacio (una ráfaga cálida
 * levanta polen, pétalos y mariposas) y el logo con el botón se elevan y se
 * desvanecen (ver `.portada-*` en estilos.css), justo cuando el velo de amanecer
 * de la app empieza a cubrirlo todo.
 */
export function Portada({ saliendo, alEntrar }: { saliendo: boolean; alEntrar: () => void }) {
  return (
    <section
      id="portada"
      aria-label="Bienvenida a Ojos de Cielo"
      tabIndex={-1}
      data-saliendo={saliendo}
      className="portada relative isolate flex h-dvh min-h-[580px] flex-col overflow-hidden bg-[#faf8f2] outline-none"
    >
      <CielosDeAmanecer />

      <div className="portada-centro safe-top relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-6 text-center">
        <LogoCompleto
          className="entrada w-full max-w-[230px] sm:max-w-[280px]"
          alt={clinica.nombre}
        />
        <button
          type="button"
          onClick={alEntrar}
          disabled={saliendo}
          className={cn(
            'entrada group mt-7 inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-slate-900 px-9 py-3.5 text-base font-semibold text-white shadow-suave transition duration-200 [animation-delay:200ms] sm:mt-8',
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

      <div className="portada-pradera relative z-0 shrink-0">
        <PraderaMascotas saliendo={saliendo} className="-mb-2" />
      </div>
    </section>
  );
}
