import { Isotipo } from '@ojosdecielo/ui';
import { clinica } from '../config/clinica.js';

export function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 sm:px-8 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <div className="flex items-center gap-3">
            <Isotipo className="h-10" alt="" />
            <p className="font-display text-lg font-semibold text-slate-900">{clinica.nombre}</p>
          </div>
          <p className="mt-4 font-display italic text-acento-700">{clinica.eslogan}</p>
          <p className="mt-4 text-sm text-stone-600">
            {clinica.direccion.calle}, {clinica.direccion.ciudad}, {clinica.direccion.provincia}
          </p>
        </div>

        <nav aria-label="Pie de página" className="grid grid-cols-2 gap-x-12 gap-y-2 text-sm">
          <a className="text-stone-700 hover:text-marca-700" href="#servicios">
            Servicios
          </a>
          <a className="text-stone-700 hover:text-marca-700" href={clinica.app.urlInstalar}>
            Instalar la app
          </a>
          <a className="text-stone-700 hover:text-marca-700" href="#equipo">
            Equipo
          </a>
          <a className="text-stone-700 hover:text-marca-700" href={clinica.app.urlIngresar}>
            Ingresar a mi cuenta
          </a>
          <a className="text-stone-700 hover:text-marca-700" href="#horarios">
            Horarios
          </a>
          <a
            className="text-stone-700 hover:text-marca-700"
            href={clinica.instagram.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram
          </a>
        </nav>
      </div>

      {clinica.urlPanel && (
        <div className="border-t border-stone-100">
          <p className="mx-auto max-w-6xl px-5 py-4 text-xs text-stone-400 sm:px-8">
            <a href={clinica.urlPanel} className="hover:text-stone-600 hover:underline">
              Acceso equipo
            </a>
          </p>
        </div>
      )}
    </footer>
  );
}
