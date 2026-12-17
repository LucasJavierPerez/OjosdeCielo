import { clinica } from '../config/clinica.js';
import { EncabezadoSeccion } from './EncabezadoSeccion.js';
import { Icono } from './Iconos.js';
import { Revelar } from './Revelar.js';

/** Iniciales de un nombre: "Juan Manuel Soria" → "JS". */
function iniciales(nombre: string): string {
  const palabras = nombre.split(' ').filter(Boolean);
  const primera = palabras[0]?.[0] ?? '';
  const ultima = palabras.length > 1 ? (palabras[palabras.length - 1]?.[0] ?? '') : '';
  return `${primera}${ultima}`.toUpperCase();
}

export function Equipo() {
  return (
    <section id="equipo" aria-labelledby="titulo-equipo" className="py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Revelar>
          <EncabezadoSeccion
            id="titulo-equipo"
            sobretitulo="Equipo veterinario"
            titulo="Quienes cuidan a tu mascota"
          >
            Profesionales matriculados que atienden en la clínica.
          </EncabezadoSeccion>
        </Revelar>

        <ul className="mt-12 grid gap-5 sm:grid-cols-2">
          {clinica.equipo.map((profesional, indice) => (
            <li key={profesional.matricula}>
              <Revelar retrasoMs={indice * 100} className="h-full">
                <article className="flex h-full items-center gap-5 rounded-3xl bg-white p-6 shadow-suave ring-1 ring-stone-200/70 sm:p-7">
                  <span
                    aria-hidden="true"
                    className="flex size-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-marca-100 to-marca-300 font-display text-2xl font-semibold text-marca-900 ring-4 ring-white"
                  >
                    {iniciales(profesional.nombre)}
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-semibold text-slate-900">
                      <span className="text-acento-700">{profesional.titulo}</span>{' '}
                      {profesional.nombre}
                    </h3>
                    <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-stone-100 px-3 py-1 text-sm font-medium text-stone-700">
                      <Icono nombre="escudo" className="size-4 text-marca-700" />
                      MP {profesional.matricula}
                    </p>
                  </div>
                </article>
              </Revelar>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
