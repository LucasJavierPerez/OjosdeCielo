import { useMemo, useState } from 'react';
import { clinica } from '../config/clinica.js';
import { descargarBlob, generarCartelPng, generarQrPng } from '../lib/descargas.js';
import { crearMatrizQr } from '../lib/qr.js';
import { sinProtocolo } from '../lib/url.js';
import { BotonAccion, EnlaceBoton } from './Botones.js';
import { EncabezadoSeccion } from './EncabezadoSeccion.js';
import { Icono } from './Iconos.js';
import { QrSvg } from './QrSvg.js';
import { Revelar } from './Revelar.js';

type Descarga = 'cartel' | 'qr';

const NOMBRE_CARTEL = 'qr-app-ojos-de-cielo.png';
const NOMBRE_QR = 'qr-solo-ojos-de-cielo.png';

export function SeccionAppQR() {
  const { urlInstalar, urlIngresar } = clinica.app;
  const matriz = useMemo(() => crearMatrizQr(urlInstalar), [urlInstalar]);
  const [generando, setGenerando] = useState<Descarga | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function descargar(tipo: Descarga) {
    setError(null);
    setGenerando(tipo);
    try {
      if (tipo === 'cartel') {
        const blob = await generarCartelPng({
          matriz,
          textoUrl: sinProtocolo(urlInstalar),
          titulo: 'Descargá nuestra app',
          pasos: ['Escaneá con la cámara', 'Instalá en tu celular'],
          eslogan: clinica.eslogan,
          nombreClinica: clinica.nombre,
          rutaLogo: '/marca/logo.png',
        });
        descargarBlob(blob, NOMBRE_CARTEL);
      } else {
        descargarBlob(await generarQrPng(matriz), NOMBRE_QR);
      }
    } catch (causa) {
      console.error(causa);
      setError('No pudimos generar el archivo. Probá de nuevo en unos segundos.');
    } finally {
      setGenerando(null);
    }
  }

  return (
    <section id="app" aria-labelledby="titulo-app" className="px-3 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-marca-50 via-white to-acento-50 px-5 py-16 ring-1 ring-marca-200/70 sm:px-10 sm:py-20 lg:px-14">
        <div className="grid items-start gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <div>
            <Revelar>
              <EncabezadoSeccion
                id="titulo-app"
                sobretitulo="La app para tutores"
                titulo="La salud de tu mascota, siempre a mano"
              >
                Instalala en tu celular: no hace falta bajar nada de una tienda de aplicaciones.
              </EncabezadoSeccion>
            </Revelar>

            <ul className="mt-10 grid gap-x-6 gap-y-6 sm:grid-cols-2">
              {clinica.funcionesApp.map((funcion, indice) => (
                <li key={funcion.titulo}>
                  <Revelar retrasoMs={(indice % 2) * 80}>
                    <div className="flex gap-4">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white text-marca-700 shadow-suave ring-1 ring-stone-200/70">
                        <Icono nombre={funcion.icono} className="size-5" />
                      </span>
                      <div>
                        <h3 className="font-semibold text-slate-900">{funcion.titulo}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-stone-600">
                          {funcion.descripcion}
                        </p>
                      </div>
                    </div>
                  </Revelar>
                </li>
              ))}
            </ul>
          </div>

          <Revelar retrasoMs={120}>
            <div className="rounded-[2rem] bg-white p-6 shadow-flotante ring-1 ring-stone-200/70 sm:p-8">
              <div className="mx-auto w-full max-w-[17rem] rounded-3xl bg-white p-3 ring-1 ring-stone-200">
                <QrSvg
                  matriz={matriz}
                  etiqueta={`Código QR que lleva a ${sinProtocolo(urlInstalar)}`}
                />
              </div>
              <p className="mt-5 text-center font-display text-xl font-semibold text-slate-900">
                Escaneá con la cámara de tu celular
              </p>
              <p className="mt-1 break-all text-center text-sm text-stone-500">
                {sinProtocolo(urlInstalar)}
              </p>

              <div className="mt-6 flex flex-col gap-3">
                <EnlaceBoton href={urlInstalar} icono="descarga">
                  Instalar la app
                </EnlaceBoton>
                <EnlaceBoton href={urlIngresar} variante="secundario">
                  Ingresar a mi cuenta
                </EnlaceBoton>
              </div>

              <p className="mt-4 text-center text-xs leading-relaxed text-stone-500">
                En iPhone, abrila desde Safari y elegí «Agregar a pantalla de inicio».
              </p>

              <div className="mt-6 border-t border-stone-200 pt-6">
                <p className="text-sm font-semibold text-slate-900">Para imprimir o compartir</p>
                <p className="mt-1 text-sm text-stone-600">
                  Llevá el QR a la vidriera, a un flyer o a tus historias.
                </p>
                <div className="mt-4 flex flex-col gap-2.5">
                  <BotonAccion
                    variante="suave"
                    icono="impresora"
                    disabled={generando !== null}
                    onClick={() => descargar('cartel')}
                  >
                    {generando === 'cartel' ? 'Generando cartel…' : 'Descargar cartel QR (PNG)'}
                  </BotonAccion>
                  <BotonAccion
                    variante="suave"
                    icono="imagen"
                    disabled={generando !== null}
                    onClick={() => descargar('qr')}
                  >
                    {generando === 'qr' ? 'Generando QR…' : 'Descargar solo QR (PNG)'}
                  </BotonAccion>
                </div>
                {error && (
                  <p role="alert" className="mt-3 text-sm font-medium text-error">
                    {error}
                  </p>
                )}
              </div>
            </div>
          </Revelar>
        </div>
      </div>
    </section>
  );
}
