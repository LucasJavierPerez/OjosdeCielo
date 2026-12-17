import * as THREE from 'three';
import { crearAzar, en } from './utilidades.js';

/** Texturas procedurales pintadas a mano (acuarela / gouache) sobre canvas. */

function lienzo(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible');
  return [c, ctx];
}

function comoTextura(c: HTMLCanvasElement, repetir = false): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repetir) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  return t;
}

function trazosPelaje(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  n: number,
  azar: () => number,
): void {
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = azar() * w;
    const y = azar() * h;
    const ang = Math.PI / 2 + (azar() - 0.5) * 0.7;
    const largo = 6 + azar() * 16;
    ctx.strokeStyle =
      azar() < 0.5
        ? `rgba(255,244,214,${0.06 + azar() * 0.1})`
        : `rgba(70,36,12,${0.05 + azar() * 0.09})`;
    ctx.lineWidth = 1 + azar() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * largo, y + Math.sin(ang) * largo);
    ctx.stroke();
  }
}

export function texturaPelaje(base: string, semilla = 1): THREE.CanvasTexture {
  const azar = crearAzar(semilla);
  const [c, ctx] = lienzo(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  // manchas suaves de acuarela
  for (let i = 0; i < 26; i++) {
    const g = ctx.createRadialGradient(
      azar() * 256,
      azar() * 256,
      2,
      azar() * 256,
      azar() * 256,
      50 + azar() * 40,
    );
    g.addColorStop(0, azar() < 0.5 ? 'rgba(255,240,205,0.18)' : 'rgba(90,50,15,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  trazosPelaje(ctx, 256, 256, 2600, azar);
  return comoTextura(c, true);
}

export function texturaTabby(): THREE.CanvasTexture {
  const azar = crearAzar(7);
  const [c, ctx] = lienzo(512, 256);
  ctx.fillStyle = '#d9a35e';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 30; i++) {
    const g = ctx.createRadialGradient(
      azar() * 512,
      azar() * 256,
      2,
      azar() * 512,
      azar() * 256,
      60,
    );
    g.addColorStop(0, azar() < 0.5 ? 'rgba(255,230,180,0.2)' : 'rgba(120,70,25,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
  }
  // rayas verticales onduladas
  ctx.lineCap = 'round';
  for (let i = 0; i < 20; i++) {
    const x = (i / 20) * 512 + (azar() - 0.5) * 12;
    ctx.strokeStyle = `rgba(86,50,22,${0.55 + azar() * 0.3})`;
    ctx.lineWidth = 8 + azar() * 9;
    ctx.beginPath();
    ctx.moveTo(x, 10 + azar() * 30);
    ctx.bezierCurveTo(x + 14, 80, x - 14, 150, x + (azar() - 0.5) * 20, 220 + azar() * 30);
    ctx.stroke();
  }
  trazosPelaje(ctx, 512, 256, 2200, azar);
  return comoTextura(c, true);
}

export function texturaColaTabby(): THREE.CanvasTexture {
  const [c, ctx] = lienzo(64, 256);
  ctx.fillStyle = '#d9a35e';
  ctx.fillRect(0, 0, 64, 256);
  ctx.fillStyle = 'rgba(86,50,22,0.85)';
  for (let y = 18; y < 240; y += 34) ctx.fillRect(0, y, 64, 14);
  ctx.fillStyle = '#4e2f18';
  ctx.fillRect(0, 0, 64, 20);
  return comoTextura(c, true);
}

export function texturaManchada(): THREE.CanvasTexture {
  const azar = crearAzar(21);
  const [c, ctx] = lienzo(512, 256);
  ctx.fillStyle = '#f7efe0';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 16; i++) {
    const x = azar() * 512;
    const y = 20 + azar() * 216;
    const r = 22 + azar() * 40;
    const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
    g.addColorStop(0, 'rgba(196,128,62,0.95)');
    g.addColorStop(0.75, 'rgba(206,140,72,0.85)');
    g.addColorStop(1, 'rgba(206,140,72,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      r * (0.8 + azar() * 0.5),
      r * (0.6 + azar() * 0.5),
      azar() * 3,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  trazosPelaje(ctx, 512, 256, 2000, azar);
  return comoTextura(c, true);
}

export function texturaSiamesa(): THREE.CanvasTexture {
  const azar = crearAzar(33);
  const [c, ctx] = lienzo(256, 256);
  ctx.fillStyle = '#f1e2c6';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 24; i++) {
    const g = ctx.createRadialGradient(
      azar() * 256,
      azar() * 256,
      2,
      azar() * 256,
      azar() * 256,
      60,
    );
    g.addColorStop(0, azar() < 0.5 ? 'rgba(255,248,232,0.3)' : 'rgba(176,140,98,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  trazosPelaje(ctx, 256, 256, 1800, azar);
  return comoTextura(c, true);
}

export function texturaLana(): THREE.CanvasTexture {
  const azar = crearAzar(5);
  const [c, ctx] = lienzo(512, 256);
  ctx.fillStyle = '#9e2a6b';
  ctx.fillRect(0, 0, 512, 256);
  ctx.lineCap = 'round';
  const tonos = ['#b53a82', '#7d1b52', '#c9559a', '#8c1d61', '#d77ab5'];
  for (let i = 0; i < 700; i++) {
    const x = azar() * 512;
    const y = azar() * 256;
    ctx.strokeStyle = en(tonos, Math.floor(azar() * tonos.length));
    ctx.globalAlpha = 0.35 + azar() * 0.4;
    ctx.lineWidth = 3 + azar() * 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const dir = azar() < 0.5 ? 1 : -1;
    ctx.bezierCurveTo(
      x + 40 * dir,
      y - 20,
      x + 70 * dir,
      y + 25,
      x + 110 * dir,
      y + (azar() - 0.5) * 30,
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return comoTextura(c, true);
}

export function texturaPano(): THREE.CanvasTexture {
  const azar = crearAzar(9);
  const [c, ctx] = lienzo(128, 128);
  ctx.fillStyle = '#52b8a6';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  for (let i = -128; i < 256; i += 12) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.arc(azar() * 128, azar() * 128, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  return comoTextura(c, true);
}

/** Textura del suelo: manchas de musgo, tierra cálida y luz solar. */
export function texturaSuelo(): THREE.CanvasTexture {
  const azar = crearAzar(77);
  const [c, ctx] = lienzo(1024, 1024);
  ctx.fillStyle = '#7f9a4c';
  ctx.fillRect(0, 0, 1024, 1024);
  const tonos = [
    'rgba(96,128,58,0.22)',
    'rgba(146,160,72,0.2)',
    'rgba(176,170,88,0.17)',
    'rgba(120,98,58,0.13)',
    'rgba(196,210,120,0.16)',
    'rgba(80,112,70,0.2)',
  ];
  for (let i = 0; i < 280; i++) {
    const x = azar() * 1024;
    const y = azar() * 1024;
    const r = 40 + azar() * 130;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, en(tonos, Math.floor(azar() * tonos.length)));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return comoTextura(c);
}

/** Letra "z" pastel para la gata dormida. */
export function texturaZ(color: string): THREE.CanvasTexture {
  const [c, ctx] = lienzo(128, 128);
  ctx.font = 'italic 700 96px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.strokeText('z', 64, 70);
  ctx.fillStyle = color;
  ctx.fillText('z', 64, 70);
  return comoTextura(c);
}

/** Ala de mariposa con borde oscuro y puntos claros. */
export function texturaAla(a: string, b: string, borde: string): THREE.CanvasTexture {
  const [c, ctx] = lienzo(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  // ala derecha: la base queda en el borde izquierdo (x=0, y=64)
  const forma = new Path2D();
  forma.moveTo(2, 64);
  forma.bezierCurveTo(10, 6, 96, -6, 124, 24);
  forma.bezierCurveTo(130, 54, 90, 70, 60, 70);
  forma.bezierCurveTo(100, 84, 112, 118, 82, 124);
  forma.bezierCurveTo(40, 130, 6, 100, 2, 64);
  forma.closePath();
  ctx.fillStyle = borde;
  ctx.fill(forma);
  ctx.save();
  ctx.clip(forma);
  const g = ctx.createRadialGradient(10, 64, 4, 10, 64, 120);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  ctx.fillStyle = g;
  ctx.translate(64, 64);
  ctx.scale(0.86, 0.84);
  ctx.translate(-64, -64);
  ctx.fill(forma);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  const brillos: readonly (readonly [number, number, number])[] = [
    [100, 28, 4],
    [114, 40, 3],
    [84, 108, 3.5],
  ];
  for (const [x, y, r] of brillos) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = comoTextura(c);
  return t;
}

/** Sombra blanda circular (alfa radial) para apoyar personajes en el suelo. */
export function texturaSombra(): THREE.CanvasTexture {
  const [c, ctx] = lienzo(128, 128);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(48,52,22,0.55)');
  g.addColorStop(0.55, 'rgba(48,52,22,0.28)');
  g.addColorStop(1, 'rgba(48,52,22,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return comoTextura(c);
}

/** Nube / resplandor suave. */
export function texturaNube(r: number, g: number, b: number): THREE.CanvasTexture {
  const [c, ctx] = lienzo(256, 128);
  for (let i = 0; i < 7; i++) {
    const x = 50 + i * 26;
    const y = 64 + Math.sin(i * 2.1) * 12;
    const rad = 34 + ((i * 17) % 22);
    const gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${r},${g},${b},0.42)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 256, 128);
  }
  return comoTextura(c);
}
