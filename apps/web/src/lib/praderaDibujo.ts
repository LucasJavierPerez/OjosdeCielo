import {
  type Brizna,
  type Capa,
  type Chispa,
  type Espiga,
  type Flor,
  type Mancha,
  type Mariposa,
  type Mota,
  opacidadChispa,
  type PosicionMariposa,
  viento,
} from './pradera.js';

/** Acuarela del suelo: se pinta una sola vez en un lienzo aparte. */
export function dibujarSuelo(
  ctx: CanvasRenderingContext2D,
  ancho: number,
  alto: number,
  manchas: readonly Mancha[],
): void {
  ctx.clearRect(0, 0, ancho, alto);
  for (const mancha of manchas) {
    const [r, g, b] = mancha.rgb;
    ctx.save();
    ctx.translate(mancha.x, mancha.y);
    ctx.scale(1, mancha.ry / mancha.rx);
    const degradado = ctx.createRadialGradient(0, 0, 0, 0, 0, mancha.rx);
    degradado.addColorStop(0, `rgba(${r},${g},${b},${mancha.alfa})`);
    degradado.addColorStop(0.55, `rgba(${r},${g},${b},${mancha.alfa * 0.55})`);
    degradado.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = degradado;
    ctx.beginPath();
    ctx.arc(0, 0, mancha.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function dibujarBrizna(ctx: CanvasRenderingContext2D, b: Brizna, t: number, brisa: number): void {
  const v = viento(b.x, t, brisa) + Math.sin(t * 0.0021 + b.fase) * 0.09;
  const flexion = v * b.alto * 0.3 * b.flexibilidad;
  const puntaX = b.x + b.inclinacion * b.alto + flexion;
  const puntaY = b.base - b.alto * (1 - Math.min(Math.abs(v), 1.3) * 0.05);
  const controlX = b.x + b.inclinacion * b.alto * 0.3 + flexion * 0.22;
  const controlY = b.base - b.alto * 0.58;
  const mitad = b.ancho / 2;

  ctx.fillStyle = b.color;
  ctx.beginPath();
  ctx.moveTo(b.x - mitad, b.base);
  ctx.quadraticCurveTo(controlX - b.ancho * 0.34, controlY, puntaX, puntaY);
  ctx.quadraticCurveTo(controlX + b.ancho * 0.34, controlY, b.x + mitad, b.base);
  ctx.closePath();
  ctx.fill();
}

function dibujarEspiga(ctx: CanvasRenderingContext2D, e: Espiga, t: number, brisa: number): void {
  const v = viento(e.x, t, brisa) + Math.sin(t * 0.0018 + e.fase) * 0.08;
  const flexion = v * e.alto * 0.26;
  const puntaX = e.x + flexion;
  const puntaY = e.base - e.alto * (1 - Math.min(Math.abs(v), 1.3) * 0.04);
  const controlX = e.x + flexion * 0.18;
  const controlY = e.base - e.alto * 0.55;

  ctx.strokeStyle = '#8da57a';
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(e.x, e.base);
  ctx.quadraticCurveTo(controlX, controlY, puntaX, puntaY);
  ctx.stroke();

  // La espiga sigue la dirección del tramo final del tallo.
  const angulo = Math.atan2(puntaY - controlY, puntaX - controlX);
  ctx.save();
  ctx.translate(puntaX, puntaY);
  ctx.rotate(angulo);
  ctx.fillStyle = e.color;
  ctx.beginPath();
  ctx.ellipse(e.largo * 0.45, 0, e.largo * 0.55, 1.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = e.color;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i < 4; i += 1) {
    const posicion = e.largo * (0.25 + i * 0.22);
    ctx.moveTo(posicion, 0);
    ctx.lineTo(posicion + 3.2, -3.4);
    ctx.moveTo(posicion, 0);
    ctx.lineTo(posicion + 3.2, 3.4);
  }
  ctx.stroke();
  ctx.restore();
}

function dibujarFlor(ctx: CanvasRenderingContext2D, f: Flor, t: number, brisa: number): void {
  const v = viento(f.x, t, brisa) + Math.sin(t * 0.0024 + f.fase) * 0.1;
  const flexion = v * f.alto * 0.24;
  const cabezaX = f.x + flexion;
  const cabezaY = f.base - f.alto * (1 - Math.min(Math.abs(v), 1.3) * 0.04);
  const controlX = f.x + flexion * 0.2;
  const controlY = f.base - f.alto * 0.55;

  ctx.strokeStyle = '#4d7a3d';
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(f.x, f.base);
  ctx.quadraticCurveTo(controlX, controlY, cabezaX, cabezaY);
  ctx.stroke();

  const r = f.radio;
  ctx.save();
  ctx.translate(cabezaX, cabezaY);
  ctx.rotate(Math.atan2(cabezaY - controlY, cabezaX - controlX) + Math.PI / 2);
  ctx.fillStyle = f.color;

  if (f.tipo === 'puntito') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.tipo === 'pompon') {
    for (const [dx, dy, escala] of POMPON) {
      ctx.beginPath();
      ctx.arc(dx * r, dy * r, r * escala, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const petalos = f.tipo === 'margarita' ? 8 : 5;
    const largo = f.tipo === 'margarita' ? r * 1.15 : r;
    const grueso = f.tipo === 'margarita' ? r * 0.3 : r * 0.58;
    for (let i = 0; i < petalos; i += 1) {
      ctx.save();
      ctx.rotate((i / petalos) * Math.PI * 2);
      ctx.beginPath();
      ctx.ellipse(0, -largo * 0.7, grueso, largo * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.fillStyle = f.centro;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1, r * 0.34), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const POMPON: readonly (readonly [number, number, number])[] = [
  [0, -0.5, 0.62],
  [-0.6, 0.3, 0.55],
  [0.6, 0.3, 0.55],
  [0, 0.15, 0.5],
];

function dibujarMota(
  ctx: CanvasRenderingContext2D,
  m: Mota,
  t: number,
  ancho: number,
  alto: number,
  brisa: number,
  surge: number,
): void {
  const recorrido = ancho + 80;
  const avance = (m.x + (t / 1000) * m.vel * (1 + surge * 2.4) + brisa * 26) % recorrido;
  const x = (avance < 0 ? avance + recorrido : avance) - 40;
  // Con la ráfaga de "Entrar", el polen sube hacia la luz.
  const sube = surge * alto * (0.3 + m.tam * 0.09);
  const y = m.y + Math.sin(t * 0.0007 + m.fase) * 12 + Math.sin(t * 0.0019 + m.fase * 2) * 3 - sube;

  if (m.dorada) {
    // Polen dorado: un núcleo cálido con un halo que titila despacio.
    const brillo = 0.55 + 0.45 * Math.sin(t * 0.0021 + m.fase * 3);
    const radio = m.tam * (3.4 + brillo * 1.2);
    const halo = ctx.createRadialGradient(x, y, 0, x, y, radio);
    halo.addColorStop(0, `rgba(255,236,170,${(0.55 * brillo + 0.2).toFixed(3)})`);
    halo.addColorStop(0.4, `rgba(247,213,120,${(0.22 * brillo).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(247,213,120,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, radio, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,248,214,0.95)';
    ctx.beginPath();
    ctx.arc(x, y, m.tam * 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  ctx.globalAlpha = 0.8;
  ctx.fillStyle = '#fffdf4';
  ctx.strokeStyle = 'rgba(255,253,244,0.8)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.arc(x, y, m.tam * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angulo = -Math.PI / 2 + (i - 2.5) * 0.42;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angulo) * m.tam * 3.2, y + Math.sin(angulo) * m.tam * 3.2 - m.tam);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** Tinta de acuarela seca con la que se delinean alas, antenas y cuerpo. */
const TINTA = '#8c6d5c';

function dibujarAla(
  ctx: CanvasRenderingContext2D,
  m: Mariposa,
  lado: 1 | -1,
  abierta: number,
  superior: boolean,
): void {
  const tam = m.tam * (superior ? 1 : 0.72);
  const ancho = tam * abierta * lado;
  const alto = tam * (superior ? 0.95 : 0.8);
  const desvio = superior ? -tam * 0.42 : tam * 0.5;

  const pintura = ctx.createRadialGradient(ancho * 0.3, desvio, 0, ancho * 0.5, desvio, tam * 0.95);
  pintura.addColorStop(0, m.paleta.alaClara);
  pintura.addColorStop(0.62, m.paleta.ala);
  pintura.addColorStop(1, m.paleta.ala);
  ctx.fillStyle = pintura;
  ctx.strokeStyle = 'rgba(140,109,92,0.5)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(0, desvio * 0.15);
  ctx.bezierCurveTo(
    ancho * 0.45,
    desvio - alto * 0.7,
    ancho * 1.15,
    desvio - alto * 0.35,
    ancho,
    desvio + alto * 0.1,
  );
  ctx.bezierCurveTo(
    ancho * 0.95,
    desvio + alto * 0.62,
    ancho * 0.4,
    desvio + alto * 0.55,
    0,
    desvio * 0.15,
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Una mancha de color en el borde, como un toque de pincel mojado.
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = m.paleta.mancha;
  ctx.beginPath();
  ctx.ellipse(
    ancho * 0.78,
    desvio + alto * 0.02,
    Math.max(0.6, Math.abs(ancho) * 0.11),
    tam * 0.1,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** Mariposa de acuarela vista de arriba: cuatro alas que se abren y cierran sobre el cuerpo. */
function dibujarMariposa(ctx: CanvasRenderingContext2D, m: Mariposa, pos: PosicionMariposa): void {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(pos.angulo);
  for (const lado of [-1, 1] as const) {
    dibujarAla(ctx, m, lado, pos.aleteo, false);
    dibujarAla(ctx, m, lado, pos.aleteo, true);
  }
  ctx.strokeStyle = TINTA;
  ctx.fillStyle = TINTA;
  ctx.lineWidth = 0.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(0, 0, m.tam * 0.07, m.tam * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -m.tam * 0.3);
  ctx.quadraticCurveTo(-m.tam * 0.14, -m.tam * 0.6, -m.tam * 0.3, -m.tam * 0.62);
  ctx.moveTo(0, -m.tam * 0.3);
  ctx.quadraticCurveTo(m.tam * 0.14, -m.tam * 0.6, m.tam * 0.3, -m.tam * 0.62);
  ctx.stroke();
  ctx.restore();
}

function dibujarCorazon(ctx: CanvasRenderingContext2D, tam: number): void {
  ctx.beginPath();
  ctx.moveTo(0, tam * 0.35);
  ctx.bezierCurveTo(-tam * 1.1, -tam * 0.35, -tam * 0.55, -tam * 1, 0, -tam * 0.4);
  ctx.bezierCurveTo(tam * 0.55, -tam * 1, tam * 1.1, -tam * 0.35, 0, tam * 0.35);
  ctx.closePath();
  ctx.fill();
}

function dibujarChispa(ctx: CanvasRenderingContext2D, c: Chispa): void {
  const alfa = opacidadChispa(c);
  if (alfa <= 0) return;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.globalAlpha = alfa * 0.85;
  ctx.fillStyle = c.color;
  ctx.strokeStyle = c.color;

  if (c.tipo === 'corazon') {
    ctx.rotate(Math.sin(c.edad * 0.003 + c.fase) * 0.25);
    dibujarCorazon(ctx, c.tam);
  } else if (c.tipo === 'petalo') {
    ctx.rotate(c.fase + (c.edad / 1000) * c.giro);
    ctx.beginPath();
    ctx.ellipse(0, 0, c.tam, c.tam * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.tipo === 'vilano') {
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(0, 0, c.tam * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const angulo = -Math.PI / 2 + (i - 2.5) * 0.42;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angulo) * c.tam * 3.4, Math.sin(angulo) * c.tam * 3.4 - c.tam);
    }
    ctx.stroke();
  } else {
    // Destello de cuatro puntas, con un halo tibio.
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, c.tam * 3);
    halo.addColorStop(0, 'rgba(255,240,180,0.55)');
    halo.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, c.tam * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.color;
    ctx.rotate(c.fase + (c.edad / 1000) * c.giro * 0.4);
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const radio = i % 2 === 0 ? c.tam * 1.7 : c.tam * 0.5;
      const angulo = (i / 8) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(angulo) * radio, Math.sin(angulo) * radio);
      else ctx.lineTo(Math.cos(angulo) * radio, Math.sin(angulo) * radio);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Pasto del fondo: más claro, más fino y velado, como visto a través del aire. */
export function dibujarCapaFondo(
  ctx: CanvasRenderingContext2D,
  capa: Capa,
  suelo: CanvasImageSource,
  ancho: number,
  alto: number,
  t: number,
  brisa: number,
): void {
  ctx.clearRect(0, 0, ancho, alto);
  ctx.save();
  ctx.translate(-brisa * 4, 0);
  ctx.drawImage(suelo, 0, 0, ancho, alto);
  for (const espiga of capa.espigas) dibujarEspiga(ctx, espiga, t, brisa);
  for (const brizna of capa.briznas) dibujarBrizna(ctx, brizna, t, brisa);
  for (const flor of capa.flores) dibujarFlor(ctx, flor, t, brisa);
  ctx.restore();

  // Perspectiva atmosférica: un velo del color del papel empuja todo hacia atrás.
  ctx.fillStyle = 'rgba(250,248,242,0.2)';
  ctx.fillRect(0, 0, ancho, alto);
}

/** Todo lo que se mueve por el aire del prado y se pinta sobre el pasto de frente. */
export interface Aire {
  motas: readonly Mota[];
  mariposas: readonly { mariposa: Mariposa; posicion: PosicionMariposa }[];
  chispas: readonly Chispa[];
  /** 0…1: la ráfaga de "Entrar" levanta el polen. */
  surge: number;
}

/** Pasto del frente, flores, mariposas y semillas: se pinta por encima de las mascotas. */
export function dibujarCapaFrente(
  ctx: CanvasRenderingContext2D,
  capa: Capa,
  aire: Aire,
  ancho: number,
  alto: number,
  t: number,
  brisa: number,
): void {
  ctx.clearRect(0, 0, ancho, alto);
  ctx.save();
  ctx.translate(brisa * 9, 0);
  for (const brizna of capa.briznas) dibujarBrizna(ctx, brizna, t, brisa);
  for (const flor of capa.flores) dibujarFlor(ctx, flor, t, brisa);
  ctx.restore();
  for (const { mariposa, posicion } of aire.mariposas) dibujarMariposa(ctx, mariposa, posicion);
  for (const mota of aire.motas) dibujarMota(ctx, mota, t, ancho, alto, brisa, aire.surge);
  for (const chispa of aire.chispas) dibujarChispa(ctx, chispa);
}
