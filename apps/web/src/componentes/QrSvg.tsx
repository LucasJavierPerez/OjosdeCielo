import { cn } from '@ojosdecielo/ui';
import { useMemo } from 'react';
import { type MatrizQr, trazadoQr, ZONA_SILENCIO } from '../lib/qr.js';

/**
 * El QR como SVG vectorial: nítido a cualquier tamaño y sin pedir nada a la
 * red (el CSP no permite imágenes de otros orígenes). Incluye su zona de
 * silencio blanca, necesaria para que la cámara lo reconozca.
 */
export function QrSvg({
  matriz,
  etiqueta,
  className,
}: {
  matriz: MatrizQr;
  etiqueta: string;
  className?: string;
}) {
  const trazado = useMemo(() => trazadoQr(matriz), [matriz]);
  const lado = matriz.tamano + ZONA_SILENCIO * 2;

  return (
    <svg
      viewBox={`${-ZONA_SILENCIO} ${-ZONA_SILENCIO} ${lado} ${lado}`}
      role="img"
      aria-label={etiqueta}
      shapeRendering="crispEdges"
      className={cn('block aspect-square h-auto w-full bg-white', className)}
    >
      <title>{etiqueta}</title>
      <path d={trazado} fill="#000000" />
    </svg>
  );
}
