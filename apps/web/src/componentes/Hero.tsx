import { LogoCompleto } from '@ojosdecielo/ui';
import { useMemo } from 'react';
import { clinica, enlaceWhatsApp } from '../config/clinica.js';
import { crearMatrizQr } from '../lib/qr.js';
import { EnlaceBoton } from './Botones.js';
import { EstadoApertura } from './EstadoApertura.js';
import { Icono } from './Iconos.js';
import { QrSvg } from './QrSvg.js';

const RESUMEN_APP = clinica.funcionesApp.slice(0, 4);

export function Hero() {
  const matriz = useMemo(() => crearMatrizQr(clinica.app.urlInstalar), []);
  const [principal] = clinica.telefonos;

  return (
    <section id="inicio" aria-labelledby="titulo-inicio" className="relative overflow-hidden">
      {/* Manchas de color de fondo: decorativas, detrás de todo. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-32 -top-24 size-[28rem] rounded-full bg-marca-200/50 blur-3xl" />
        <div className="absolute -right-24 top-40 size-[26rem] rounded-full bg-acento-100/60 blur-3xl" />
      </div>

      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10 lg:pb-28 lg:pt-20">
        <div>
          <div className="entrada flex flex-wrap items-center gap-3">
            <EstadoApertura />
            <a
              href={clinica.direccion.urlMapa}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-stone-700 ring-1 ring-inset ring-stone-200 transition hover:text-marca-700 hover:ring-marca-600"
            >
              <Icono nombre="pin" className="size-4 text-acento-700" />
              {clinica.direccion.calle} · {clinica.direccion.ciudad}
            </a>
          </div>

          <h1
            id="titulo-inicio"
            className="entrada mt-7 font-display text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-slate-900 [animation-delay:80ms] sm:text-6xl"
          >
            Cuidamos a quienes te acompañan{' '}
            <em className="whitespace-nowrap font-medium italic text-acento-700">siempre.</em>
          </h1>

          <p className="entrada mt-6 max-w-xl text-lg leading-relaxed text-stone-600 [animation-delay:160ms]">
            {clinica.nombre}, en {clinica.direccion.ciudad}. Atención clínica, farmacia y petshop en
            la clínica, y la salud de tu mascota en el celular con nuestra app.
          </p>

          <div className="entrada mt-9 flex flex-col gap-3 [animation-delay:240ms] sm:flex-row">
            <EnlaceBoton href={clinica.app.urlInstalar} icono="descarga">
              Instalar la app
            </EnlaceBoton>
            {principal && (
              <EnlaceBoton
                href={enlaceWhatsApp(principal)}
                variante="secundario"
                icono="whatsapp"
                externo
              >
                Escribinos por WhatsApp
              </EnlaceBoton>
            )}
          </div>
        </div>

        <div className="entrada relative mx-auto w-full max-w-md [animation-delay:200ms] lg:max-w-none">
          <div className="rounded-[2.25rem] bg-gradient-to-b from-marca-100 via-marca-50 to-white px-6 pb-24 pt-10 ring-1 ring-inset ring-marca-200/70">
            <LogoCompleto className="flotar mx-auto w-44 max-w-none sm:w-52" />
          </div>

          <div className="relative -mt-16 px-3 sm:px-6">
            <div className="rounded-3xl bg-white p-5 shadow-flotante ring-1 ring-stone-200/70">
              <h2 className="text-sm font-semibold text-slate-900">Lo que tenés en la app</h2>
              <ul className="mt-3 space-y-2.5">
                {RESUMEN_APP.map((funcion) => (
                  <li
                    key={funcion.titulo}
                    className="flex items-center gap-3 text-sm text-stone-700"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-marca-50 text-marca-700">
                      <Icono nombre={funcion.icono} className="size-[1.1rem]" />
                    </span>
                    {funcion.titulo}
                  </li>
                ))}
              </ul>

              <a
                href="#app"
                className="mt-4 flex items-center gap-4 rounded-2xl bg-stone-50 p-3 ring-1 ring-inset ring-stone-200/70 transition hover:ring-marca-600"
              >
                <QrSvg
                  matriz={matriz}
                  etiqueta="Código QR para instalar la app"
                  className="size-20 shrink-0 rounded-lg ring-1 ring-stone-200"
                />
                <span className="text-sm leading-snug">
                  <span className="block font-semibold text-slate-900">
                    Escaneá e instalá en tu celular
                  </span>
                  <span className="mt-0.5 inline-flex items-center gap-1 font-medium text-marca-700">
                    Ver el QR para imprimir
                    <Icono nombre="flecha" className="size-4" />
                  </span>
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
