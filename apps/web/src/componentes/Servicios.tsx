import { clinica } from '../config/clinica.js';
import { EncabezadoSeccion } from './EncabezadoSeccion.js';
import { Icono } from './Iconos.js';
import { Revelar } from './Revelar.js';

export function Servicios() {
  return (
    <section id="servicios" aria-labelledby="titulo-servicios" className="py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Revelar>
          <EncabezadoSeccion
            id="titulo-servicios"
            sobretitulo="Servicios"
            titulo="Todo para cuidar a tu mascota, en un solo lugar"
          >
            Desde la consulta hasta el alimento de todos los días, en Sobremonte 1245.
          </EncabezadoSeccion>
        </Revelar>

        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {clinica.servicios.map((servicio, indice) => (
            <li key={servicio.id}>
              <Revelar retrasoMs={(indice % 3) * 80} className="h-full">
                <article className="group h-full rounded-3xl bg-white p-7 shadow-suave ring-1 ring-stone-200/70 transition duration-300 hover:-translate-y-1 hover:ring-marca-300">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-marca-50 text-marca-700 transition group-hover:bg-marca-600 group-hover:text-white">
                    <Icono nombre={servicio.icono} className="size-6" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-slate-900">{servicio.titulo}</h3>
                  <p className="mt-2 leading-relaxed text-stone-600">{servicio.descripcion}</p>
                </article>
              </Revelar>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
