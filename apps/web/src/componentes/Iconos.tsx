import { cn } from '@ojosdecielo/ui';
import type { ReactNode } from 'react';
import type { NombreIcono } from '../config/clinica.js';

export type NombreIconoCompleto =
  | NombreIcono
  | 'whatsapp'
  | 'instagram'
  | 'pin'
  | 'reloj'
  | 'telefono'
  | 'descarga'
  | 'flecha'
  | 'check'
  | 'menu'
  | 'cerrar'
  | 'patita'
  | 'externo'
  | 'escudo'
  | 'impresora'
  | 'imagen'
  | 'celular';

const TELEFONO =
  'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z';

/** Trazos de cada ícono sobre una grilla de 24 px, con el mismo grosor y remates. */
const TRAZOS: Record<NombreIconoCompleto, ReactNode> = {
  estetoscopio: (
    <>
      <path d="M11 2v2M5 2v2M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1" />
      <path d="M8 15a6 6 0 0 0 12 0v-3" />
      <circle cx="20" cy="10" r="2" />
    </>
  ),
  casa: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
      <path d="M12 17.4s-2.9-1.7-2.9-3.7a1.65 1.65 0 0 1 2.9-1.05 1.65 1.65 0 0 1 2.9 1.05c0 2-2.9 3.7-2.9 3.7z" />
    </>
  ),
  pastilla: (
    <>
      <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7z" />
      <path d="m8.5 8.5 7 7" />
    </>
  ),
  cuenco: (
    <>
      <path d="M3 12.5h18l-1.6 5.1a3 3 0 0 1-2.9 2.4h-9a3 3 0 0 1-2.9-2.4L3 12.5z" />
      <path d="M8 9.2h.01M12 7h.01M16 9.2h.01" strokeWidth="2.6" />
    </>
  ),
  bolsa: (
    <>
      <path d="M5 8h14l-1 12.2a1 1 0 0 1-1 .8H7a1 1 0 0 1-1-.8L5 8z" />
      <path d="M9 8V7a3 3 0 0 1 6 0v1" />
    </>
  ),
  latido: (
    <>
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z" />
      <path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27" />
    </>
  ),
  libreta: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      <path d="M13 7.5v5M10.5 10h5" />
    </>
  ),
  campana: (
    <>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </>
  ),
  calendario: (
    <>
      <rect x="3" y="4.5" width="18" height="16.5" rx="3" />
      <path d="M8 3v3M16 3v3M3 10h18" />
    </>
  ),
  receta: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="m9 15 2 2 4-4" />
    </>
  ),
  qr: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17.5 20.5H21V17" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z" />
      <g transform="translate(6.3 6.3) scale(0.5)">
        <path d={TELEFONO} />
      </g>
    </>
  ),
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.4 6.6h.01" strokeWidth="2.4" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 0 1 16 0z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  reloj: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  telefono: <path d={TELEFONO} />,
  descarga: (
    <>
      <path d="M12 3v12M7 10.5l5 5 5-5M5 21h14" />
    </>
  ),
  flecha: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  cerrar: <path d="M6 6l12 12M18 6 6 18" />,
  patita: (
    <>
      <circle cx="6.5" cy="11" r="1.8" />
      <circle cx="10" cy="6.6" r="1.8" />
      <circle cx="14" cy="6.6" r="1.8" />
      <circle cx="17.5" cy="11" r="1.8" />
      <path d="M12 12.5c-2.8 0-5 2.6-5 4.6 0 1.5 1.2 2.4 2.7 2.4.9 0 1.6-.4 2.3-.4s1.4.4 2.3.4c1.5 0 2.7-.9 2.7-2.4 0-2-2.2-4.6-5-4.6z" />
    </>
  ),
  externo: <path d="M7 17 17 7M8 7h9v9" />,
  escudo: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </>
  ),
  impresora: (
    <>
      <path d="M6 9V3h12v6" />
      <path d="M6 17H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2" />
      <path d="M6 14h12v7H6z" />
    </>
  ),
  imagen: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <circle cx="9" cy="9" r="1.6" />
      <path d="m21 15-5-5L5 21" />
    </>
  ),
  celular: (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2.5" />
      <path d="M11 18h2" />
    </>
  ),
};

/** Ícono decorativo: el texto que lo acompaña es el que se lee. */
export function Icono({ nombre, className }: { nombre: NombreIconoCompleto; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cn('size-5 shrink-0', className)}
    >
      {TRAZOS[nombre]}
    </svg>
  );
}
