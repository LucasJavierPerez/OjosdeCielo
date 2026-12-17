import { cn } from '@ojosdecielo/ui';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { cargarMascotas, type MascotaCargada } from '../lib/cargarMascotas.js';
import {
  avanzarChispa,
  type Capa,
  type Chispa,
  clamp,
  crearCapa,
  crearChispas,
  crearManchas,
  crearMariposas,
  crearMotas,
  crearPetalos,
  type Mota,
  posicionMariposa,
  VERDES_FONDO,
  VERDES_FRENTE,
} from '../lib/pradera.js';
import { dibujarCapaFondo, dibujarCapaFrente, dibujarSuelo } from '../lib/praderaDibujo.js';
import { MascotasIlustradas } from './MascotasIlustradas.js';
import { MascotaViva } from './MascotaViva.js';

/** Instante congelado para el cuadro único de quien pidió menos movimiento. */
const INSTANTE_ESTATICO_MS = 2600;

/** Un animal en reposo no está quieto: cada uno respira y se mueve a su manera (ver `.mp-*` en estilos.css). */
type Movimiento = 'dorado' | 'manchado' | 'gata' | 'atigrado';

/**
 * Las cuatro acuarelas, de izquierda a derecha. Se posicionan sobre un escenario
 * con la proporción del prado (1280×420):
 * - `centro`: posición horizontal del centro, en % del escenario.
 * - `base`: distancia de las patas al borde inferior, en %. Más alto = más lejos,
 *   y el pasto de frente las tapa de más a menos según esa profundidad.
 * - `ancho`: ancho del animal ya recortado, en % del escenario. Los perros son
 *   más grandes que los gatos.
 * - `viento`: cuántos px se mece con la brisa; lo lejano se mueve menos.
 * - `movimiento`: su manera de estar vivo (respiración, ladeo, espera atenta…).
 * - `ladeo`: grados máximos que se inclina hacia el puntero cuando éste se acerca.
 * - `zetas`: si duerme, suelta "z" suaves por encima del cuerpo.
 */
const MASCOTAS = [
  {
    id: 'perro-dorado',
    alt: 'Perro dorado echado entre el pasto',
    centro: 20,
    base: 9,
    ancho: 26,
    viento: 3.5,
    movimiento: 'dorado',
    ladeo: 0,
    zetas: false,
  },
  {
    id: 'perro-manchado',
    alt: 'Perro manchado con pañuelo verde agua, recostado',
    centro: 41,
    base: 3,
    ancho: 21,
    viento: 5,
    movimiento: 'manchado',
    ladeo: 2.4,
    zetas: false,
  },
  {
    id: 'gata-siamesa',
    alt: 'Gata siamesa durmiendo hecha un ovillo',
    centro: 61,
    base: 5,
    ancho: 15,
    viento: 4.5,
    movimiento: 'gata',
    ladeo: 0,
    zetas: true,
  },
  {
    id: 'gato-atigrado',
    alt: 'Gato atigrado sentado, asomándose entre el pasto',
    centro: 80,
    base: 10,
    ancho: 12.5,
    viento: 3,
    movimiento: 'atigrado',
    ladeo: 0,
    zetas: false,
  },
] as const satisfies readonly {
  id: string;
  alt: string;
  centro: number;
  base: number;
  ancho: number;
  viento: number;
  movimiento: Movimiento;
  ladeo: number;
  zetas: boolean;
}[];

/** Demora entre caricias de una misma mascota, para que no se acumulen. */
const ENFRIAMIENTO_CARICIA_MS = 650;
/** Distancia (px) a la que el puntero asusta a una mariposa y la hace subir. */
const RADIO_HUIDA_MARIPOSA = 96;

/** Cada "z" de la gata nace un rato después de la anterior. */
const RETRASOS_ZETAS: readonly number[] = [0, 1.7, 3.4];

const IDS_MASCOTAS: readonly string[] = MASCOTAS.map((m) => m.id);

function contexto2d(lienzo: HTMLCanvasElement): CanvasRenderingContext2D | null {
  return lienzo.getContext('2d');
}

/**
 * Prado vivo de la portada: pasto de fondo, mascotas y pasto de frente, en ese
 * orden, para que la hierba envuelva a los animales por detrás y por delante.
 *
 * - El pasto va en dos canvas 2D a `devicePixelRatio` (máx. 2). La acuarela del
 *   suelo se pinta una vez en un lienzo fuera de pantalla.
 * - El puntero (movimiento o arrastre horizontal) empuja el viento y desplaza
 *   los tres planos a distinta velocidad; cerca de una mariposa la hace subir, y
 *   el perro manchado se inclina hacia él.
 * - Cada mascota es un video (`/mascotas/<id>.webm` o `.mp4`, con el fondo blanco
 *   quitado cuadro a cuadro) o, si falta, su acuarela `.jpg`; ver `cargarMascotas`.
 * - Tocar a una mascota la alegra: un saltito y un puñado de chispas suben con la brisa.
 * - Con `saliendo`, una ráfaga cálida levanta el polen y las mariposas hacia el cielo.
 * - El bucle de `requestAnimationFrame` sólo corre si el prado está a la vista,
 *   la pestaña está activa y la persona no pidió menos movimiento. En ese caso
 *   se pinta un único cuadro y no hay bucle.
 */
export function PraderaMascotas({
  className,
  saliendo = false,
}: {
  className?: string;
  /** Verdadero mientras la portada se despide: una ráfaga levanta polen, pétalos y mariposas. */
  saliendo?: boolean;
}) {
  // `undefined`: cargando · `null`: no hay video ni foto de ninguna, se usa el SVG · lista:
  // cada mascota es un video, una acuarela, o `null` si no tiene ninguna de las dos.
  const [mascotas, setMascotas] = useState<(MascotaCargada | null)[] | null | undefined>(undefined);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const fondoRef = useRef<HTMLCanvasElement>(null);
  const frenteRef = useRef<HTMLCanvasElement>(null);
  const escenarioRef = useRef<HTMLDivElement>(null);
  const fotosRef = useRef<(HTMLDivElement | null)[]>([]);
  const vidasRef = useRef<(HTMLButtonElement | null)[]>([]);
  // Puente entre el JSX y el efecto del lienzo, que es quien conoce el estado del prado.
  const accionesRef = useRef({
    acariciar: (_indice: number): void => {},
    surgir: (): void => {},
  });

  useEffect(() => {
    let vigente = true;
    cargarMascotas(IDS_MASCOTAS).then((cargadas) => {
      if (vigente) setMascotas(cargadas);
    });
    return () => {
      vigente = false;
    };
  }, []);

  useEffect(() => {
    const contenedor = contenedorRef.current;
    const lienzoFondo = fondoRef.current;
    const lienzoFrente = frenteRef.current;
    const escenario = escenarioRef.current;
    if (!contenedor || !lienzoFondo || !lienzoFrente || !escenario) return;

    const ctxFondo = contexto2d(lienzoFondo);
    const ctxFrente = contexto2d(lienzoFrente);
    if (!ctxFondo || !ctxFrente) return;

    const suelo = document.createElement('canvas');
    const ctxSuelo = contexto2d(suelo);
    if (!ctxSuelo) return;

    const consultaMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
    const viento = { objetivo: 0, rafaga: 0, actual: 0, arrastrando: false, ultimoX: 0 };
    const estado = {
      ancho: 0,
      alto: 0,
      visible: true,
      reducido: consultaMovimiento.matches,
      cuadro: 0,
      ultimoTiempo: 0,
      /** La portada se despide: la ráfaga sostiene el viento y levanta el aire. */
      surgiendo: false,
      /** 0…1, suavizado: cuánto de la ráfaga de salida está activa. */
      surge: 0,
      semillaChispas: 101,
    };
    // Puntero en coordenadas del prado; lejos mientras no haya uno encima.
    const puntero = { x: -1e4, y: -1e4 };
    const mariposas = crearMariposas(5).map((mariposa) => ({
      mariposa,
      huida: 0,
      posicion: posicionMariposa(mariposa, INSTANTE_ESTATICO_MS, 1, 1, 0),
    }));
    const inclinaciones = MASCOTAS.map(() => ({ actual: 0, meta: 0 }));
    const ultimaCaricia = MASCOTAS.map(() => Number.NEGATIVE_INFINITY);
    const chispas: Chispa[] = [];
    let capaFondo: Capa = { briznas: [], flores: [], espigas: [] };
    let capaFrente: Capa = capaFondo;
    let motas: Mota[] = [];

    const escribirInclinaciones = () => {
      for (const [indice, inclinacion] of inclinaciones.entries()) {
        fotosRef.current[indice]?.style.setProperty('--ladeo', inclinacion.actual.toFixed(3));
      }
    };

    const pintar = (tiempo: number, brisa: number) => {
      for (const entrada of mariposas) {
        entrada.posicion = posicionMariposa(
          entrada.mariposa,
          tiempo,
          estado.ancho,
          estado.alto,
          Math.max(entrada.huida * 0.35, estado.surge),
        );
      }
      dibujarCapaFondo(ctxFondo, capaFondo, suelo, estado.ancho, estado.alto, tiempo, brisa);
      dibujarCapaFrente(
        ctxFrente,
        capaFrente,
        { motas, mariposas, chispas, surge: estado.surge },
        estado.ancho,
        estado.alto,
        tiempo,
        brisa,
      );
      escenario.style.transform = `translate3d(calc(-50% + ${(brisa * 5).toFixed(2)}px), 0, 0)`;
      // Cada mascota lee estas variables según su profundidad (ver `.mp-foto`).
      escenario.style.setProperty('--brisa', brisa.toFixed(3));
      escenario.style.setProperty('--brisa-abs', Math.abs(brisa).toFixed(3));
      escribirInclinaciones();
    };

    const dimensionar = () => {
      const ancho = contenedor.clientWidth;
      const alto = contenedor.clientHeight;
      if (ancho === 0 || alto === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      estado.ancho = ancho;
      estado.alto = alto;

      for (const lienzo of [lienzoFondo, lienzoFrente, suelo]) {
        lienzo.width = Math.round(ancho * dpr);
        lienzo.height = Math.round(alto * dpr);
      }
      for (const ctx of [ctxFondo, ctxFrente, ctxSuelo]) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      dibujarSuelo(ctxSuelo, ancho, alto, crearManchas(ancho, alto, 7));
      capaFondo = crearCapa({
        ancho,
        alto,
        semilla: 11,
        densidad: 0.32,
        baseDesde: 0.5,
        baseHasta: 0.82,
        altoDesde: 0.13,
        altoHasta: 0.46,
        anchoDesde: 1.1,
        anchoHasta: 2.8,
        paleta: VERDES_FONDO,
        flores: 9,
        espigas: 11,
      });
      capaFrente = crearCapa({
        ancho,
        alto,
        semilla: 23,
        densidad: 0.34,
        baseDesde: 0.88,
        baseHasta: 1.04,
        altoDesde: 0.05,
        altoHasta: 0.25,
        anchoDesde: 2,
        anchoHasta: 6.4,
        paleta: VERDES_FRENTE,
        flores: 26,
        espigas: 0,
      });
      motas = crearMotas(ancho, alto, 41, Math.round(ancho / 85));
      pintar(estado.reducido ? INSTANTE_ESTATICO_MS : performance.now(), viento.actual);
    };

    const cuadro = (tiempo: number) => {
      estado.cuadro = requestAnimationFrame(cuadro);
      const dt = estado.ultimoTiempo === 0 ? 16 : Math.min(tiempo - estado.ultimoTiempo, 64);
      estado.ultimoTiempo = tiempo;

      // La ráfaga de salida llega despacio (~260 ms) y se queda mientras dure la despedida.
      estado.surge += ((estado.surgiendo ? 1 : 0) - estado.surge) * (1 - Math.exp(-dt / 260));
      viento.rafaga *= 0.965;
      const meta = clamp(viento.objetivo * 0.4 + viento.rafaga + estado.surge * 0.9, -1, 1);
      viento.actual += (meta - viento.actual) * (1 - Math.exp(-dt / 280));

      // Las mariposas se alejan del puntero con calma y regresan más despacio todavía.
      for (const entrada of mariposas) {
        const cerca =
          Math.hypot(puntero.x - entrada.posicion.x, puntero.y - entrada.posicion.y) <
          RADIO_HUIDA_MARIPOSA;
        const ritmo = cerca ? 240 : 1300;
        entrada.huida += ((cerca ? 1 : 0) - entrada.huida) * (1 - Math.exp(-dt / ritmo));
      }

      for (const inclinacion of inclinaciones) {
        inclinacion.actual += (inclinacion.meta - inclinacion.actual) * (1 - Math.exp(-dt / 420));
      }

      let vivas = 0;
      for (const chispa of chispas) {
        if (avanzarChispa(chispa, dt, viento.actual)) {
          chispas[vivas] = chispa;
          vivas += 1;
        }
      }
      chispas.length = vivas;

      pintar(tiempo, viento.actual);
    };

    const arrancar = () => {
      if (estado.cuadro !== 0 || estado.reducido || !estado.visible || document.hidden) return;
      estado.ultimoTiempo = 0;
      estado.cuadro = requestAnimationFrame(cuadro);
    };

    const detener = () => {
      if (estado.cuadro === 0) return;
      cancelAnimationFrame(estado.cuadro);
      estado.cuadro = 0;
    };

    /** Hacia dónde mira cada mascota con `ladeo`: el puntero, si anda cerca de ella. */
    const apuntarInclinaciones = (clientX: number | null) => {
      for (const [indice, ficha] of MASCOTAS.entries()) {
        const inclinacion = inclinaciones[indice];
        const foto = fotosRef.current[indice];
        if (!inclinacion || !foto || ficha.ladeo === 0) continue;
        if (clientX === null) {
          inclinacion.meta = 0;
          continue;
        }
        const caja = foto.getBoundingClientRect();
        const dx = clientX - (caja.left + caja.width / 2);
        const alcance = caja.width * 3.4;
        inclinacion.meta =
          Math.abs(dx) < alcance ? clamp(dx / (caja.width * 1.2), -1, 1) * ficha.ladeo : 0;
      }
    };

    const alMoverPuntero = (evento: PointerEvent) => {
      viento.objetivo = clamp((evento.clientX / window.innerWidth) * 2 - 1, -1, 1);
      if (viento.arrastrando) {
        viento.rafaga = clamp(viento.rafaga + (evento.clientX - viento.ultimoX) * 0.012, -1.6, 1.6);
      }
      viento.ultimoX = evento.clientX;
      const caja = contenedor.getBoundingClientRect();
      puntero.x = evento.clientX - caja.left;
      puntero.y = evento.clientY - caja.top;
      apuntarInclinaciones(evento.clientX);
    };
    const alPresionar = (evento: PointerEvent) => {
      viento.arrastrando = true;
      viento.ultimoX = evento.clientX;
    };
    const alSoltar = (evento: PointerEvent) => {
      viento.arrastrando = false;
      // Un dedo que se levanta ya no está cerca de nadie.
      if (evento.pointerType === 'touch') {
        puntero.x = -1e4;
        puntero.y = -1e4;
        apuntarInclinaciones(null);
      }
    };
    const alSalirPuntero = () => {
      puntero.x = -1e4;
      puntero.y = -1e4;
      apuntarInclinaciones(null);
    };

    const alCambiarMovimiento = () => {
      estado.reducido = consultaMovimiento.matches;
      if (estado.reducido) {
        detener();
        viento.actual = 0;
        estado.surge = 0;
        estado.surgiendo = false;
        chispas.length = 0;
        for (const entrada of mariposas) entrada.huida = 0;
        for (const inclinacion of inclinaciones) {
          inclinacion.actual = 0;
          inclinacion.meta = 0;
        }
        pintar(INSTANTE_ESTATICO_MS, 0);
      } else {
        arrancar();
      }
    };

    const alCambiarVisibilidad = () => {
      if (document.hidden) detener();
      else arrancar();
    };

    accionesRef.current = {
      acariciar: (indice) => {
        const foto = fotosRef.current[indice];
        const vida = vidasRef.current[indice];
        if (estado.reducido || !foto || !vida) return;
        const ahora = performance.now();
        if (ahora - (ultimaCaricia[indice] ?? Number.NEGATIVE_INFINITY) < ENFRIAMIENTO_CARICIA_MS) {
          return;
        }
        ultimaCaricia[indice] = ahora;

        // Reinicia la animación aunque la caricia anterior no haya terminado.
        vida.classList.remove('mp-feliz');
        void vida.offsetWidth;
        vida.classList.add('mp-feliz');

        const caja = foto.getBoundingClientRect();
        const base = contenedor.getBoundingClientRect();
        estado.semillaChispas += 1;
        chispas.push(
          ...crearChispas(
            caja.left - base.left + caja.width / 2,
            caja.top - base.top + caja.height * 0.14,
            estado.semillaChispas,
          ),
        );
        arrancar();
      },
      surgir: () => {
        if (estado.reducido) return;
        estado.surgiendo = true;
        viento.rafaga = clamp(viento.rafaga + 0.9, -1.6, 1.6);
        estado.semillaChispas += 1;
        chispas.push(
          ...crearPetalos(
            estado.ancho,
            estado.alto,
            estado.semillaChispas,
            Math.min(30, 12 + Math.round(estado.ancho / 110)),
          ),
        );
        arrancar();
      },
    };

    const observadorTamano = new ResizeObserver(dimensionar);
    observadorTamano.observe(contenedor);
    const observadorVista = new IntersectionObserver(([entrada]) => {
      estado.visible = entrada?.isIntersecting ?? true;
      if (estado.visible) arrancar();
      else detener();
    });
    observadorVista.observe(contenedor);

    window.addEventListener('pointermove', alMoverPuntero, { passive: true });
    window.addEventListener('pointerup', alSoltar);
    window.addEventListener('pointercancel', alSoltar);
    document.documentElement.addEventListener('pointerleave', alSalirPuntero);
    contenedor.addEventListener('pointerdown', alPresionar);
    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    consultaMovimiento.addEventListener('change', alCambiarMovimiento);

    dimensionar();
    arrancar();

    return () => {
      detener();
      accionesRef.current = { acariciar: () => {}, surgir: () => {} };
      observadorTamano.disconnect();
      observadorVista.disconnect();
      window.removeEventListener('pointermove', alMoverPuntero);
      window.removeEventListener('pointerup', alSoltar);
      window.removeEventListener('pointercancel', alSoltar);
      document.documentElement.removeEventListener('pointerleave', alSalirPuntero);
      contenedor.removeEventListener('pointerdown', alPresionar);
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      consultaMovimiento.removeEventListener('change', alCambiarMovimiento);
    };
  }, []);

  // La portada se despide: una ráfaga cálida levanta polen, pétalos y mariposas.
  useEffect(() => {
    if (saliendo) accionesRef.current.surgir();
  }, [saliendo]);

  return (
    <div
      ref={contenedorRef}
      className={cn(
        'pradera-mascara relative h-[clamp(19rem,44vh,30rem)] max-sm:h-[clamp(16rem,36vh,20rem)] w-full touch-pan-y select-none',
        className,
      )}
    >
      {/* Los canvas son decoración sin contenido alternativo: no se anuncian. Biome
          rechaza `aria-hidden` y `role` en `<canvas>`, así que no llevan ninguno. */}
      <canvas ref={fondoRef} className="absolute inset-0 size-full" />
      <div
        ref={escenarioRef}
        style={{ transform: 'translate3d(-50%, 0, 0)' }}
        className={cn(
          'absolute bottom-[2%] left-1/2',
          mascotas === null
            ? 'h-[92%] max-sm:left-[40%] max-sm:h-auto max-sm:w-[190vw]'
            : 'aspect-[1280/420] h-[92%] max-sm:bottom-[9%] max-sm:h-auto max-sm:w-[150vw] max-sm:[--abre:0.7]',
        )}
      >
        {mascotas === null && (
          <MascotasIlustradas className="mp-asomar block h-full w-auto max-w-none max-sm:h-auto max-sm:w-full" />
        )}
        {mascotas?.map((mascota, indice) => {
          const ficha = MASCOTAS[indice];
          if (!ficha || !mascota) return null;
          return (
            <div
              key={ficha.id}
              ref={(elemento) => {
                fotosRef.current[indice] = elemento;
              }}
              style={
                {
                  left: `calc(50% + ${ficha.centro - 50} * 1% * var(--abre, 1))`,
                  bottom: `${ficha.base}%`,
                  width: `${ficha.ancho}%`,
                  '--viento': ficha.viento,
                } as CSSProperties
              }
              className="mp-foto mp-asomar absolute"
            >
              {/* La sombra de musgo va debajo: así el animal queda hundido en la tierra. */}
              <span
                aria-hidden="true"
                className={cn('mp-sombra', ficha.movimiento === 'gata' && 'mp-sombra-aliento')}
              />
              <button
                type="button"
                ref={(elemento) => {
                  vidasRef.current[indice] = elemento;
                }}
                aria-label={`Acariciar: ${ficha.alt}`}
                onClick={() => accionesRef.current.acariciar(indice)}
                onAnimationEnd={(evento) => {
                  if (evento.animationName === 'feliz') {
                    evento.currentTarget.classList.remove('mp-feliz');
                  }
                }}
                className="mp-vida relative block w-full cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca-600"
              >
                {mascota.tipo === 'video' ? (
                  // El video ya se mueve solo: sin la respiración artificial de `mp-animal-*`.
                  <MascotaViva mascota={mascota} className="mp-animal absolute block" />
                ) : (
                  <img
                    src={mascota.url}
                    alt=""
                    draggable={false}
                    style={{ aspectRatio: mascota.proporcion, animationDelay: `${-indice * 1.7}s` }}
                    className={cn('mp-animal block h-auto w-full', `mp-animal-${ficha.movimiento}`)}
                  />
                )}
              </button>
              {ficha.zetas && (
                <span aria-hidden="true" className="mp-zetas pointer-events-none">
                  {RETRASOS_ZETAS.map((retraso) => (
                    <span
                      key={retraso}
                      style={{ animationDelay: `${retraso}s` }}
                      className="mp-zeta"
                    >
                      z
                    </span>
                  ))}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <canvas ref={frenteRef} className="pointer-events-none absolute inset-0 size-full" />
    </div>
  );
}
