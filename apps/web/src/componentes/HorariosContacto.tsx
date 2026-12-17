import { cn } from '@ojosdecielo/ui';
import { clinica, enlaceLlamada, enlaceWhatsApp } from '../config/clinica.js';
import { formatearHora, momentoLocal } from '../lib/horarios.js';
import { useAhora } from '../lib/useAhora.js';
import { EnlaceBoton } from './Botones.js';
import { EncabezadoSeccion } from './EncabezadoSeccion.js';
import { EstadoApertura } from './EstadoApertura.js';
import { Icono } from './Iconos.js';
import { Revelar } from './Revelar.js';

export function HorariosContacto() {
  const hoy = momentoLocal(useAhora()).dia;

  return (
    <section id="horarios" aria-labelledby="titulo-horarios" className="py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Revelar>
          <EncabezadoSeccion
            id="titulo-horarios"
            sobretitulo="Horarios y contacto"
            titulo="Vení a visitarnos o escribinos"
          >
            Atendemos en dos turnos, de lunes a sábado.
          </EncabezadoSeccion>
        </Revelar>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <Revelar>
            <div className="h-full rounded-3xl bg-white p-6 shadow-suave ring-1 ring-stone-200/70 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="flex items-center gap-2.5 text-lg font-semibold text-slate-900">
                  <Icono nombre="reloj" className="text-marca-700" />
                  Horarios de atención
                </h3>
                <EstadoApertura />
              </div>

              <ul className="mt-6 space-y-3">
                {clinica.horarios.map((bloque) => {
                  const esHoy = bloque.dias.includes(hoy);
                  return (
                    <li
                      key={bloque.id}
                      className={cn(
                        'rounded-2xl px-5 py-4 ring-1 ring-inset',
                        esHoy ? 'bg-marca-50 ring-marca-300' : 'bg-stone-50 ring-stone-200/70',
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold text-slate-900">{bloque.etiqueta}</p>
                        {esHoy && (
                          <span className="rounded-full bg-marca-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                            Hoy
                          </span>
                        )}
                      </div>
                      {bloque.tramos.length === 0 ? (
                        <p className="mt-1 text-stone-600">Cerrado</p>
                      ) : (
                        <p className="mt-1 text-stone-700">
                          {bloque.tramos
                            .map((t) => `${formatearHora(t.desde)} a ${formatearHora(t.hasta)} hs`)
                            .join(' y ')}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </Revelar>

          <Revelar retrasoMs={100}>
            <div className="flex h-full flex-col gap-8 rounded-3xl bg-white p-6 shadow-suave ring-1 ring-stone-200/70 sm:p-8">
              <div>
                <h3 className="flex items-center gap-2.5 text-lg font-semibold text-slate-900">
                  <Icono nombre="pin" className="text-acento-700" />
                  Dónde estamos
                </h3>
                <address className="mt-3 not-italic leading-relaxed text-stone-700">
                  <span className="font-semibold text-slate-900">{clinica.direccion.calle}</span>
                  <br />
                  {clinica.direccion.ciudad} (CP {clinica.direccion.codigoPostal}),{' '}
                  {clinica.direccion.provincia}, {clinica.direccion.pais}
                </address>
                <EnlaceBoton
                  href={clinica.direccion.urlMapa}
                  variante="secundario"
                  icono="pin"
                  externo
                  className="mt-4"
                >
                  Cómo llegar en Google Maps
                </EnlaceBoton>
              </div>

              <div>
                <h3 className="flex items-center gap-2.5 text-lg font-semibold text-slate-900">
                  <Icono nombre="whatsapp" className="text-marca-700" />
                  Escribinos
                </h3>
                <ul className="mt-4 space-y-3">
                  {clinica.telefonos.map((telefono) => (
                    <li
                      key={telefono.whatsapp}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-stone-50 px-5 py-3 ring-1 ring-inset ring-stone-200/70"
                    >
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                          {telefono.etiqueta}
                        </p>
                        <a
                          href={enlaceLlamada(telefono)}
                          className="text-lg font-semibold text-slate-900 hover:text-marca-700"
                        >
                          {telefono.visible}
                        </a>
                      </div>
                      <EnlaceBoton
                        href={enlaceWhatsApp(telefono)}
                        tamano="chico"
                        icono="whatsapp"
                        externo
                        ariaLabel={`Escribir por WhatsApp al ${telefono.visible}`}
                      >
                        WhatsApp
                      </EnlaceBoton>
                    </li>
                  ))}
                </ul>
                <a
                  href={clinica.instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 font-semibold text-acento-700 hover:underline"
                >
                  <Icono nombre="instagram" />
                  {clinica.instagram.usuario}
                  <Icono nombre="externo" className="size-4" />
                </a>
              </div>
            </div>
          </Revelar>
        </div>
      </div>
    </section>
  );
}
