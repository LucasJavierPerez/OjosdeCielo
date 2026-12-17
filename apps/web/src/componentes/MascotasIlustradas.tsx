import { crearGenerador } from '../lib/pradera.js';

/**
 * Dos perros y dos gatos, pintados a mano en SVG: degradados suaves, luces y
 * sombras difuminadas y trazos cortos de pelaje. Sin contornos negros, sin
 * personas y sin texto.
 *
 * Todo cae dentro de un lienzo de 1280 × 420 con el suelo en y = 392. Los
 * bordes se vuelven orgánicos con un filtro de turbulencia (`acuarela`).
 * Los movimientos —respirar, parpadear, mover la cola, la oreja— son clases de
 * `estilos.css` y se apagan con `prefers-reduced-motion`.
 */

interface Trazo {
  id: string;
  d: string;
}

/** Trazos cortos y curvos de pelo, repartidos dentro de una elipse. */
function trazosPelaje(
  prefijo: string,
  semilla: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  cantidad: number,
  largo: number,
  angulo: number,
): Trazo[] {
  const rnd = crearGenerador(semilla);
  const trazos: Trazo[] = [];
  for (let i = 0; i < cantidad; i += 1) {
    const giro = rnd() * Math.PI * 2;
    const radio = Math.sqrt(rnd());
    const x = cx + Math.cos(giro) * rx * radio;
    const y = cy + Math.sin(giro) * ry * radio;
    const rumbo = angulo + (rnd() - 0.5) * 0.9;
    const longitud = largo * (0.6 + rnd() * 0.7);
    const curva = (rnd() - 0.5) * longitud * 0.3;
    const fx = x + Math.cos(rumbo) * longitud;
    const fy = y + Math.sin(rumbo) * longitud;
    const mx = (x + fx) / 2 - Math.sin(rumbo) * curva;
    const my = (y + fy) / 2 + Math.cos(rumbo) * curva;
    trazos.push({
      id: `${prefijo}-${i}`,
      d: `M${x.toFixed(1)} ${y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${fx.toFixed(1)} ${fy.toFixed(1)}`,
    });
  }
  return trazos;
}

interface Hoja {
  id: string;
  d: string;
  color: string;
  retraso: string;
}

const VERDES_MATA = ['#3d6b3a', '#4c7c3e', '#5b8c3f', '#7fae4c', '#3f7a5c', '#95c157', '#2f5d3a'];

/** Un manojo de pasto alto que tapa a un animal: la hierba "crece" delante de él. */
function crearMata(
  prefijo: string,
  semilla: number,
  centro: number,
  base: number,
  ancho: number,
  alto: number,
  cantidad: number,
): Hoja[] {
  const rnd = crearGenerador(semilla);
  const hojas: Hoja[] = [];
  for (let i = 0; i < cantidad; i += 1) {
    const x = centro + (rnd() - 0.5) * ancho;
    const cerca = 1 - Math.abs(x - centro) / (ancho / 2);
    const h = alto * (0.4 + 0.6 * cerca) * (0.6 + 0.4 * rnd());
    const g = 3 + rnd() * 4;
    const inclinacion = (rnd() - 0.5) * 34 + (x - centro) * 0.12;
    const puntaX = x + inclinacion;
    const puntaY = base - h;
    const color = VERDES_MATA[Math.floor(rnd() * VERDES_MATA.length)] ?? '#4c7c3e';
    hojas.push({
      id: `${prefijo}-${i}`,
      d: `M${(x - g).toFixed(1)} ${base}Q${(x + inclinacion * 0.2 - g * 0.4).toFixed(1)} ${(base - h * 0.6).toFixed(1)} ${puntaX.toFixed(1)} ${puntaY.toFixed(1)}Q${(x + inclinacion * 0.2 + g * 0.4).toFixed(1)} ${(base - h * 0.6).toFixed(1)} ${(x + g).toFixed(1)} ${base}Z`,
      color,
      retraso: `${(-rnd() * 6).toFixed(2)}s`,
    });
  }
  return hojas;
}

// Perro dorado desgreñado, echado y mirando a la derecha.
const D_PERRO1_CUERPO =
  'M62 382C50 330 84 286 146 272C196 262 246 266 280 290C308 310 314 352 310 392L92 392C72 392 64 390 62 382Z';
// Perro blanco con manchas caramelo, sentado de frente.
const D_PERRO2_CUERPO =
  'M408 392C400 340 408 292 424 270C436 256 474 256 486 270C502 292 510 340 502 392Z';
// Gata siamesa hecha un ovillo.
const D_GATA_CUERPO =
  'M668 358C668 312 722 298 790 298C858 298 906 322 906 358C906 384 860 394 790 394C722 394 668 388 668 358Z';

const PELO_PERRO1 = trazosPelaje('p1', 5, 190, 330, 118, 56, 60, 15, -0.5);
const PELO_PERRO1_CABEZA = trazosPelaje('p1c', 9, 326, 236, 40, 36, 26, 11, 0.2);
const PELO_PERRO2 = trazosPelaje('p2', 14, 455, 330, 56, 58, 38, 12, -1.3);
const PELO_GATA = trazosPelaje('g1', 21, 786, 350, 108, 38, 54, 13, -0.15);
const PELO_TIGRE = trazosPelaje('g2', 33, 1040, 340, 50, 48, 40, 11, -1.5);

const MATA_TIGRE = crearMata('mt', 77, 1040, 396, 150, 72, 30);
const MATA_PERRO1 = crearMata('mp', 91, 322, 396, 120, 52, 16);

export function MascotasIlustradas({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1280 420"
      role="img"
      aria-label="Dos perros y dos gatos descansando entre el pasto"
      className={className}
      preserveAspectRatio="xMidYMax meet"
    >
      <defs>
        <filter id="mp-acuarela" x="-6%" y="-6%" width="112%" height="112%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.035"
            numOctaves="2"
            seed="4"
            result="ruido"
          />
          <feDisplacementMap in="SourceGraphic" in2="ruido" scale="5" />
        </filter>
        <filter id="mp-blur2" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
        <filter id="mp-blur6" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id="mp-blur10" x="-40%" y="-60%" width="180%" height="220%">
          <feGaussianBlur stdDeviation="10" />
        </filter>

        <linearGradient id="mp-dorado" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0c874" />
          <stop offset="0.55" stopColor="#dba84e" />
          <stop offset="1" stopColor="#b98138" />
        </linearGradient>
        <radialGradient id="mp-dorado-cabeza" cx="0.4" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f6d68a" />
          <stop offset="1" stopColor="#d49c45" />
        </radialGradient>
        <linearGradient id="mp-oreja-dorada" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c0813a" />
          <stop offset="1" stopColor="#8f5524" />
        </linearGradient>
        <linearGradient id="mp-blanco" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffdf8" />
          <stop offset="1" stopColor="#ece1cf" />
        </linearGradient>
        <radialGradient id="mp-blanco-cabeza" cx="0.45" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#fffefb" />
          <stop offset="1" stopColor="#eee4d3" />
        </radialGradient>
        <linearGradient id="mp-caramelo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e0a35a" />
          <stop offset="1" stopColor="#b8702f" />
        </linearGradient>
        <linearGradient id="mp-panuelo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#86d4c4" />
          <stop offset="1" stopColor="#3f9c8a" />
        </linearGradient>
        <linearGradient id="mp-crema" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf4e4" />
          <stop offset="1" stopColor="#ead7b9" />
        </linearGradient>
        <radialGradient id="mp-mascara" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#5d4034" stopOpacity="0.95" />
          <stop offset="1" stopColor="#5d4034" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mp-atigrado" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#efba7b" />
          <stop offset="1" stopColor="#c98443" />
        </linearGradient>
        <radialGradient id="mp-atigrado-cabeza" cx="0.45" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f3c68a" />
          <stop offset="1" stopColor="#cf8a47" />
        </radialGradient>
        <radialGradient id="mp-ojo-verde" cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#eef08a" />
          <stop offset="1" stopColor="#7fa83f" />
        </radialGradient>

        <clipPath id="mp-clip-perro1">
          <path d={D_PERRO1_CUERPO} />
        </clipPath>
        <clipPath id="mp-clip-perro1-cabeza">
          <ellipse cx="324" cy="232" rx="46" ry="42" />
        </clipPath>
        <clipPath id="mp-clip-perro2">
          <path d={D_PERRO2_CUERPO} />
          <ellipse cx="397" cy="358" rx="40" ry="38" />
          <ellipse cx="513" cy="358" rx="40" ry="38" />
        </clipPath>
        <clipPath id="mp-clip-perro2-cabeza">
          <circle cx="455" cy="220" r="52" />
        </clipPath>
        <clipPath id="mp-clip-gata">
          <path d={D_GATA_CUERPO} />
        </clipPath>
        <clipPath id="mp-clip-tigre">
          <ellipse cx="1040" cy="372" rx="52" ry="46" />
          <ellipse cx="1040" cy="306" rx="48" ry="42" />
        </clipPath>
      </defs>

      {/* ───── Perro dorado desgreñado, echado ───── */}
      <g transform="translate(-14 0)">
        <ellipse
          cx="195"
          cy="392"
          rx="160"
          ry="13"
          fill="#3f5a2f"
          opacity="0.3"
          filter="url(#mp-blur6)"
        />
        <g className="mp-respirar" filter="url(#mp-acuarela)">
          {/* cola */}
          <path
            d="M74 372C44 366 24 336 34 308C40 292 52 292 54 304C54 322 70 336 92 340Z"
            fill="url(#mp-dorado)"
          />
          <path d="M36 312l-8 -10l14 4l2 -12l8 10Z" fill="#f0c874" opacity="0.9" />
          {/* cuerpo */}
          <path d={D_PERRO1_CUERPO} fill="url(#mp-dorado)" />
          <g clipPath="url(#mp-clip-perro1)">
            <ellipse
              cx="128"
              cy="326"
              rx="64"
              ry="46"
              fill="#f6d68a"
              opacity="0.6"
              filter="url(#mp-blur10)"
            />
            <ellipse
              cx="170"
              cy="392"
              rx="120"
              ry="22"
              fill="#a8702f"
              opacity="0.45"
              filter="url(#mp-blur6)"
            />
            <path
              d="M80 392C70 350 108 318 150 330C176 338 184 372 176 392Z"
              fill="#c58f3f"
              opacity="0.55"
              filter="url(#mp-blur2)"
            />
            <ellipse
              cx="292"
              cy="332"
              rx="26"
              ry="42"
              fill="#f8e6bb"
              opacity="0.92"
              filter="url(#mp-blur6)"
            />
            {PELO_PERRO1.map((t, i) => (
              <path
                key={t.id}
                d={t.d}
                fill="none"
                stroke={i % 3 === 0 ? '#f8dc98' : '#b27a35'}
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.5"
              />
            ))}
          </g>
          <ellipse cx="172" cy="388" rx="32" ry="10" fill="#f3dfb1" />
          {/* cuello y cabeza */}
          <path
            d="M262 290C262 262 286 236 312 232L350 262C340 296 316 320 290 322Z"
            fill="url(#mp-dorado)"
          />
          {/* oreja de atrás */}
          <path d="M338 196C350 178 374 184 374 206C368 214 350 216 338 208Z" fill="#a56a2c" />
          <ellipse cx="324" cy="232" rx="46" ry="42" fill="url(#mp-dorado-cabeza)" />
          <g clipPath="url(#mp-clip-perro1-cabeza)">
            {PELO_PERRO1_CABEZA.map((t, i) => (
              <path
                key={t.id}
                d={t.d}
                fill="none"
                stroke={i % 2 === 0 ? '#f8dc98' : '#b27a35'}
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.55"
              />
            ))}
          </g>
          <path d="M310 194l6 -16l6 13l8 -14l4 18Z" fill="#eebd62" />
          {/* hocico y barba */}
          <path
            d="M350 232C380 226 412 240 414 258C412 276 380 284 352 280C336 276 336 244 350 232Z"
            fill="#f3dba6"
          />
          <path d="M356 280l-4 14l10 -8l4 12l8 -12l8 8l2 -14Z" fill="#ebcb8c" />
          <ellipse cx="413" cy="248" rx="10" ry="8" fill="#43302a" />
          <ellipse cx="410" cy="245" rx="3.2" ry="2" fill="#fff" opacity="0.45" />
          <path
            d="M402 266C392 272 380 272 372 266"
            fill="none"
            stroke="#8a5a35"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* ojo cerrado, tranquilo */}
          <path
            d="M326 226C334 233 344 233 350 226"
            fill="none"
            stroke="#4b3025"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <ellipse cx="338" cy="212" rx="7" ry="4" fill="#b9803a" opacity="0.8" />
          {/* oreja caída */}
          <g className="mp-oreja">
            <path
              d="M296 204C272 196 252 226 262 268C282 272 304 248 308 214Z"
              fill="url(#mp-oreja-dorada)"
            />
            <path
              d="M290 214C278 220 272 238 274 256"
              fill="none"
              stroke="#d6a064"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.5"
            />
          </g>
          {/* patas delanteras */}
          <path
            d="M276 366C292 352 346 350 360 372C364 388 346 392 322 392L280 392C270 390 268 376 276 366Z"
            fill="url(#mp-crema)"
          />
          <path
            d="M322 376v14M336 376v14"
            fill="none"
            stroke="#d3b47c"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
        {MATA_PERRO1.map((h) => (
          <path
            key={h.id}
            d={h.d}
            fill={h.color}
            className="mp-hierba"
            style={{ animationDelay: h.retraso }}
          />
        ))}
      </g>

      {/* ───── Perro blanco con manchas caramelo, sentado ───── */}
      <g transform="translate(96 0)">
        <ellipse
          cx="455"
          cy="392"
          rx="112"
          ry="12"
          fill="#3f5a2f"
          opacity="0.3"
          filter="url(#mp-blur6)"
        />
        <g filter="url(#mp-acuarela)">
          {/* cola que se menea */}
          <g className="mp-cola">
            <path
              d="M516 382C550 382 574 362 572 334C570 322 560 324 560 334C560 352 544 366 516 368Z"
              fill="url(#mp-blanco)"
            />
            <path
              d="M572 334C570 322 560 324 560 334C560 340 562 344 566 346C570 344 572 340 572 334Z"
              fill="url(#mp-caramelo)"
            />
          </g>
          {/* patas traseras y torso */}
          <ellipse cx="397" cy="358" rx="40" ry="38" fill="url(#mp-blanco)" />
          <ellipse cx="513" cy="358" rx="40" ry="38" fill="url(#mp-blanco)" />
          <path d={D_PERRO2_CUERPO} fill="url(#mp-blanco)" />
          <g clipPath="url(#mp-clip-perro2)">
            <ellipse
              cx="506"
              cy="340"
              rx="26"
              ry="34"
              fill="url(#mp-caramelo)"
              opacity="0.92"
              filter="url(#mp-blur2)"
            />
            <ellipse
              cx="392"
              cy="376"
              rx="18"
              ry="13"
              fill="url(#mp-caramelo)"
              opacity="0.85"
              filter="url(#mp-blur2)"
            />
            <ellipse
              cx="438"
              cy="302"
              rx="9"
              ry="11"
              fill="url(#mp-caramelo)"
              opacity="0.8"
              filter="url(#mp-blur2)"
            />
            <ellipse
              cx="455"
              cy="392"
              rx="80"
              ry="16"
              fill="#cbbba2"
              opacity="0.5"
              filter="url(#mp-blur6)"
            />
            {PELO_PERRO2.map((t, i) => (
              <path
                key={t.id}
                d={t.d}
                fill="none"
                stroke={i % 2 === 0 ? '#e4d8c4' : '#ffffff'}
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.7"
              />
            ))}
          </g>
          {/* patas delanteras */}
          <path d="M424 306h22v78h-22ZM462 306h22v78h-22Z" fill="url(#mp-blanco)" />
          <path
            d="M455 304v84"
            fill="none"
            stroke="#d8cbb4"
            strokeWidth="3"
            opacity="0.7"
            filter="url(#mp-blur2)"
          />
          <ellipse cx="435" cy="388" rx="18" ry="8" fill="#fffaf0" />
          <ellipse cx="473" cy="388" rx="18" ry="8" fill="#fffaf0" />
          <path
            d="M429 384v7M436 384v7M443 384v7M467 384v7M474 384v7M481 384v7"
            fill="none"
            stroke="#d9cbb2"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.8"
          />
          {/* pañuelo */}
          <path d="M416 268L494 268L455 316Z" fill="url(#mp-panuelo)" />
          <path
            d="M424 272L486 272"
            fill="none"
            stroke="#b8ece0"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.6"
          />
          {/* cabeza ladeada */}
          <g transform="rotate(-5 455 262)">
            <path
              d="M412 188C384 186 366 232 378 268C402 266 420 236 420 198Z"
              fill="url(#mp-caramelo)"
            />
            <path
              d="M498 188C526 186 544 232 532 268C508 266 490 236 490 198Z"
              fill="url(#mp-blanco-cabeza)"
            />
            <path
              d="M510 202C522 214 526 238 522 256"
              fill="none"
              stroke="#d8c3a3"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.6"
            />
            <circle cx="455" cy="220" r="52" fill="url(#mp-blanco-cabeza)" />
            <g clipPath="url(#mp-clip-perro2-cabeza)">
              <ellipse
                cx="478"
                cy="210"
                rx="29"
                ry="31"
                fill="url(#mp-caramelo)"
                opacity="0.95"
                filter="url(#mp-blur2)"
              />
              <ellipse
                cx="455"
                cy="262"
                rx="46"
                ry="12"
                fill="#cdbda3"
                opacity="0.4"
                filter="url(#mp-blur6)"
              />
            </g>
            <ellipse
              cx="418"
              cy="248"
              rx="11"
              ry="7"
              fill="#f2b3a2"
              opacity="0.4"
              filter="url(#mp-blur2)"
            />
            <ellipse
              cx="492"
              cy="248"
              rx="11"
              ry="7"
              fill="#f2b3a2"
              opacity="0.4"
              filter="url(#mp-blur2)"
            />
            <ellipse cx="455" cy="247" rx="28" ry="21" fill="#fff8ec" />
            <ellipse cx="437" cy="200" rx="5" ry="3" fill="#d9954a" opacity="0.9" />
            <g className="mp-parpadeo">
              <ellipse cx="434" cy="219" rx="6.5" ry="8" fill="#2f211c" />
              <circle cx="432" cy="216" r="2" fill="#fff" />
            </g>
            <g className="mp-parpadeo" style={{ animationDelay: '0.06s' }}>
              <ellipse cx="476" cy="219" rx="6.5" ry="8" fill="#2f211c" />
              <circle cx="474" cy="216" r="2" fill="#fff" />
            </g>
            <path
              d="M444 235C444 228 466 228 466 235C466 243 460 247 455 249C450 247 444 243 444 235Z"
              fill="#3a2a24"
            />
            <ellipse cx="452" cy="233" rx="4" ry="2" fill="#fff" opacity="0.4" />
            <path d="M450 262C450 276 460 276 460 262Z" fill="#e98593" />
            <path
              d="M455 250v8M455 258C448 266 438 264 434 258M455 258C462 266 472 264 476 258"
              fill="none"
              stroke="#6e4a3a"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.8"
            />
          </g>
        </g>
      </g>

      {/* ───── Gata siamesa, dormida en ovillo ───── */}
      <g transform="translate(78 0)">
        <ellipse
          cx="790"
          cy="392"
          rx="140"
          ry="12"
          fill="#3f5a2f"
          opacity="0.3"
          filter="url(#mp-blur6)"
        />
        <g filter="url(#mp-acuarela)">
          <g className="mp-respirar" style={{ animationDuration: '4.2s' }}>
            <path d={D_GATA_CUERPO} fill="url(#mp-crema)" />
            <g clipPath="url(#mp-clip-gata)">
              {/* lomo más tostado, como los siameses */}
              <ellipse
                cx="800"
                cy="318"
                rx="92"
                ry="22"
                fill="#d9bd98"
                opacity="0.7"
                filter="url(#mp-blur10)"
              />
              <ellipse
                cx="796"
                cy="326"
                rx="64"
                ry="12"
                fill="#fffaf0"
                opacity="0.75"
                filter="url(#mp-blur6)"
              />
              <ellipse
                cx="790"
                cy="392"
                rx="104"
                ry="14"
                fill="#c9a97f"
                opacity="0.4"
                filter="url(#mp-blur6)"
              />
              <ellipse
                cx="856"
                cy="360"
                rx="46"
                ry="32"
                fill="#e3c9a2"
                opacity="0.5"
                filter="url(#mp-blur10)"
              />
              {PELO_GATA.map((t, i) => (
                <path
                  key={t.id}
                  d={t.d}
                  fill="none"
                  stroke={i % 2 === 0 ? '#d8bd96' : '#fffdf6'}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  opacity="0.5"
                />
              ))}
            </g>
            {/* cola oscura cruzada sobre el lomo */}
            <path
              d="M896 362C922 340 910 304 862 300C834 298 818 304 806 312"
              fill="none"
              stroke="#6f5043"
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d="M896 362C922 340 910 304 862 300"
              fill="none"
              stroke="#8d6a58"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.7"
            />
          </g>
          <ellipse cx="884" cy="387" rx="18" ry="8" fill="#6f5043" />
          {/* cabeza apoyada en las patas */}
          <g transform="rotate(-6 704 352)">
            <path d="M668 336C658 308 668 288 686 300C698 308 704 322 704 334Z" fill="#6f5043" />
            <path
              d="M677 328C673 314 676 306 683 309C688 313 691 322 692 328Z"
              fill="#e9a8a0"
              opacity="0.85"
            />
            <path d="M714 332C714 314 722 292 740 298C754 306 750 330 740 344Z" fill="#6f5043" />
            <path
              d="M725 330C725 318 730 308 736 311C741 316 740 326 735 336Z"
              fill="#e9a8a0"
              opacity="0.85"
            />
            <ellipse cx="704" cy="354" rx="46" ry="37" fill="url(#mp-crema)" />
            <ellipse cx="704" cy="368" rx="32" ry="26" fill="url(#mp-mascara)" />
            <ellipse
              cx="704"
              cy="338"
              rx="22"
              ry="9"
              fill="#b89a82"
              opacity="0.45"
              filter="url(#mp-blur2)"
            />
            <path
              d="M684 350C690 357 698 357 702 350"
              fill="none"
              stroke="#3f2a22"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M712 349C718 356 725 355 730 348"
              fill="none"
              stroke="#3f2a22"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <ellipse cx="698" cy="366" rx="4" ry="3" fill="#e79c9c" />
            <path
              d="M672 366L644 359M672 371L646 376M730 365L760 358M730 370L758 375"
              fill="none"
              stroke="#fffaf0"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.8"
            />
          </g>
          <ellipse cx="686" cy="387" rx="22" ry="9" fill="#6f5043" />
          <ellipse cx="724" cy="390" rx="19" ry="8" fill="#5d4034" />
        </g>
      </g>

      {/* ───── Gato atigrado asomando entre el pasto ───── */}
      <g transform="translate(124 0)">
        <ellipse
          cx="1040"
          cy="393"
          rx="76"
          ry="10"
          fill="#3f5a2f"
          opacity="0.3"
          filter="url(#mp-blur6)"
        />
        <g filter="url(#mp-acuarela)">
          <ellipse cx="1040" cy="372" rx="52" ry="46" fill="url(#mp-atigrado)" />
          <g clipPath="url(#mp-clip-tigre)">
            <ellipse
              cx="1040"
              cy="352"
              rx="26"
              ry="24"
              fill="#f7e8d0"
              opacity="0.95"
              filter="url(#mp-blur6)"
            />
            <path
              d="M994 360q16 4 24 14M1086 360q-16 4 -24 14M1000 384q14 2 22 10M1080 384q-14 2 -22 10"
              fill="none"
              stroke="#8a5428"
              strokeWidth="3.4"
              strokeLinecap="round"
              opacity="0.6"
            />
            {PELO_TIGRE.map((t, i) => (
              <path
                key={t.id}
                d={t.d}
                fill="none"
                stroke={i % 2 === 0 ? '#f5cf98' : '#a8642a'}
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.55"
              />
            ))}
          </g>
          {/* orejas */}
          <g className="mp-oreja" style={{ transformOrigin: '50% 100%' }}>
            <path
              d="M1000 286C992 260 996 240 1006 242C1018 246 1028 262 1030 276Z"
              fill="url(#mp-atigrado-cabeza)"
            />
            <path
              d="M1004 278C1000 262 1002 254 1008 256C1014 260 1018 268 1020 274Z"
              fill="#e9a8a0"
            />
          </g>
          <g>
            <path
              d="M1080 286C1088 260 1084 240 1074 242C1062 246 1052 262 1050 276Z"
              fill="url(#mp-atigrado-cabeza)"
            />
            <path
              d="M1076 278C1080 262 1078 254 1072 256C1066 260 1062 268 1060 274Z"
              fill="#e9a8a0"
            />
          </g>
          {/* cabeza */}
          <ellipse cx="1040" cy="306" rx="48" ry="42" fill="url(#mp-atigrado-cabeza)" />
          <path
            d="M1040 266v16M1028 268l3 14M1052 268l-3 14"
            fill="none"
            stroke="#8a5428"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M996 308q14 2 22 8M996 318q14 0 22 4M1084 308q-14 2 -22 8M1084 318q-14 0 -22 4"
            fill="none"
            stroke="#8a5428"
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity="0.55"
          />
          <ellipse cx="1040" cy="324" rx="21" ry="15" fill="#f9ebd4" />
          {/* ojos grandes y curiosos */}
          <g className="mp-parpadeo" style={{ animationDelay: '1.2s' }}>
            <ellipse cx="1022" cy="302" rx="9.5" ry="10.5" fill="url(#mp-ojo-verde)" />
            <ellipse cx="1020.5" cy="302" rx="3.3" ry="7.4" fill="#2a1d17" />
            <circle cx="1019" cy="297.5" r="2.1" fill="#fff" />
          </g>
          <g className="mp-parpadeo" style={{ animationDelay: '1.26s' }}>
            <ellipse cx="1058" cy="302" rx="9.5" ry="10.5" fill="url(#mp-ojo-verde)" />
            <ellipse cx="1056.5" cy="302" rx="3.3" ry="7.4" fill="#2a1d17" />
            <circle cx="1055" cy="297.5" r="2.1" fill="#fff" />
          </g>
          <path d="M1034 315h12l-6 8Z" fill="#e58d8d" />
          <path
            d="M1040 323v6M1040 329c-5 5 -11 4 -14 0M1040 329c5 5 11 4 14 0"
            fill="none"
            stroke="#7a4a30"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.85"
          />
          <path
            d="M1020 324L982 316M1020 328L984 334M1060 324L1098 316M1060 328L1096 334"
            fill="none"
            stroke="#fff8e8"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.85"
          />
          {/* patitas apoyadas */}
          <ellipse cx="1016" cy="386" rx="15" ry="9" fill="#f6e6cc" />
          <ellipse cx="1064" cy="386" rx="15" ry="9" fill="#f6e6cc" />
        </g>
        {MATA_TIGRE.map((h) => (
          <path
            key={h.id}
            d={h.d}
            fill={h.color}
            className="mp-hierba"
            style={{ animationDelay: h.retraso }}
          />
        ))}
      </g>
    </svg>
  );
}
