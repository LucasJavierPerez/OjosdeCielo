import { cn } from '@ojosdecielo/ui';
import type { ReactNode } from 'react';

/** Cabecera común de cada sección: sobretítulo, título serif y bajada. */
export function EncabezadoSeccion({
  id,
  sobretitulo,
  titulo,
  children,
  centrado = false,
}: {
  id: string;
  sobretitulo: string;
  titulo: ReactNode;
  children?: ReactNode;
  centrado?: boolean;
}) {
  return (
    <header className={cn('max-w-2xl', centrado && 'mx-auto text-center')}>
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-acento-700">
        {sobretitulo}
      </p>
      <h2
        id={id}
        className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-4xl"
      >
        {titulo}
      </h2>
      {children && <p className="mt-4 text-lg leading-relaxed text-stone-600">{children}</p>}
    </header>
  );
}
