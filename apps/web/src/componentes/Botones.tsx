import { cn } from '@ojosdecielo/ui';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icono, type NombreIconoCompleto } from './Iconos.js';

type Variante = 'primario' | 'secundario' | 'suave';
type Tamano = 'normal' | 'chico';

export function clasesBoton(variante: Variante = 'primario', tamano: Tamano = 'normal'): string {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition',
    'duration-200 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60',
    tamano === 'normal' ? 'px-6 py-3.5 text-base' : 'px-4 py-2 text-sm',
    variante === 'primario' &&
      'bg-marca-600 text-white shadow-suave hover:bg-marca-700 hover:shadow-flotante',
    variante === 'secundario' &&
      'bg-white text-slate-900 ring-1 ring-inset ring-stone-300 hover:text-marca-700 hover:ring-marca-600',
    variante === 'suave' && 'bg-marca-50 text-marca-800 hover:bg-marca-100',
  );
}

interface PropsEnlace {
  href: string;
  children: ReactNode;
  variante?: Variante;
  tamano?: Tamano;
  icono?: NombreIconoCompleto;
  /** Abre en otra pestaña (Maps, WhatsApp, Instagram). La app propia abre en la misma. */
  externo?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function EnlaceBoton({
  href,
  children,
  variante,
  tamano,
  icono,
  externo = false,
  className,
  ariaLabel,
}: PropsEnlace) {
  return (
    <a
      href={href}
      className={cn(clasesBoton(variante, tamano), className)}
      aria-label={ariaLabel}
      {...(externo ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {icono && <Icono nombre={icono} />}
      {children}
    </a>
  );
}

interface PropsAccion extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  variante?: Variante;
  tamano?: Tamano;
  icono?: NombreIconoCompleto;
  className?: string;
}

export function BotonAccion({
  variante,
  tamano,
  icono,
  className,
  children,
  type = 'button',
  ...resto
}: PropsAccion) {
  return (
    <button type={type} className={cn(clasesBoton(variante, tamano), className)} {...resto}>
      {icono && <Icono nombre={icono} />}
      {children}
    </button>
  );
}
