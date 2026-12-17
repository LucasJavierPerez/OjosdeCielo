import { cn } from '@ojosdecielo/ui';
import { estadoClinica } from '../lib/horarios.js';
import { useAhora } from '../lib/useAhora.js';

/** Píldora "Abierto ahora / Cerrado" calculada con la hora de Argentina. */
export function EstadoApertura({ className }: { className?: string }) {
  const estado = estadoClinica(useAhora());

  return (
    <p
      className={cn(
        'inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-inset',
        estado.abierta
          ? 'bg-marca-50 text-marca-800 ring-marca-200'
          : 'bg-stone-100 text-stone-700 ring-stone-200',
        className,
      )}
    >
      <span className="relative flex size-2.5" aria-hidden="true">
        {estado.abierta && (
          <span className="absolute inline-flex size-full rounded-full bg-marca-500 opacity-60 motion-safe:animate-ping" />
        )}
        <span
          className={cn(
            'relative inline-flex size-2.5 rounded-full',
            estado.abierta ? 'bg-marca-600' : 'bg-stone-400',
          )}
        />
      </span>
      {estado.texto}
    </p>
  );
}
