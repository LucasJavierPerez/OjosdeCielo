import { cn, Isotipo } from '@ojosdecielo/ui';
import { useState } from 'react';
import { clinica } from '../config/clinica.js';
import { EnlaceBoton } from './Botones.js';
import { Icono } from './Iconos.js';

const ENLACES = [
  { href: '#servicios', texto: 'Servicios' },
  { href: '#app', texto: 'La App' },
  { href: '#equipo', texto: 'Equipo' },
  { href: '#horarios', texto: 'Horarios' },
] as const;

/** `alVolver` regresa a la portada con la misma transición de velo con que se entró. */
export function Navbar({ alVolver }: { alVolver: () => void }) {
  const [abierto, setAbierto] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-stone-50/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <button
          type="button"
          onClick={() => {
            setAbierto(false);
            alVolver();
          }}
          className="flex cursor-pointer items-center gap-3 rounded-lg text-left"
          aria-label={`${clinica.nombre}, volver a la portada`}
        >
          <Isotipo className="h-9" alt="" />
          <span className="hidden leading-tight sm:block">
            <span className="block whitespace-nowrap font-display text-lg font-semibold text-slate-900">
              {clinica.nombreCorto}
            </span>
            <span className="hidden text-[0.7rem] font-medium uppercase tracking-[0.16em] text-stone-500 sm:block">
              Clínica veterinaria
            </span>
          </span>
        </button>

        <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
          {ENLACES.map((enlace) => (
            <a
              key={enlace.href}
              href={enlace.href}
              className="rounded-full px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-white hover:text-marca-700"
            >
              {enlace.texto}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <EnlaceBoton
            href={clinica.app.urlInstalar}
            tamano="chico"
            className="whitespace-nowrap max-sm:px-3.5"
          >
            Instalar la app
          </EnlaceBoton>
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-full text-stone-700 transition hover:bg-white md:hidden"
            aria-expanded={abierto}
            aria-controls="menu-movil"
            aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setAbierto((valor) => !valor)}
          >
            <Icono nombre={abierto ? 'cerrar' : 'menu'} className="size-6" />
          </button>
        </div>
      </div>

      <nav
        id="menu-movil"
        aria-label="Principal (móvil)"
        className={cn('border-t border-stone-200/70 bg-stone-50 md:hidden', !abierto && 'hidden')}
      >
        <ul className="mx-auto flex max-w-6xl flex-col px-5 py-2 sm:px-8">
          {ENLACES.map((enlace) => (
            <li key={enlace.href}>
              <a
                href={enlace.href}
                onClick={() => setAbierto(false)}
                className="block rounded-xl px-3 py-3 text-base font-medium text-stone-800 hover:bg-white"
              >
                {enlace.texto}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
