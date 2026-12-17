import { cn } from '@ojosdecielo/ui';
import { type ReactNode, useEffect, useRef, useState } from 'react';

/**
 * Aparece suavemente al entrar en pantalla. Si el navegador no soporta
 * IntersectionObserver o la persona pidió menos movimiento, se muestra de
 * entrada, sin transición.
 */
export function Revelar({
  children,
  className,
  retrasoMs = 0,
}: {
  children: ReactNode;
  className?: string;
  retrasoMs?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const elemento = ref.current;
    if (!elemento) return;

    const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (sinMovimiento || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada?.isIntersecting) {
          setVisible(true);
          observador.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible ? `${retrasoMs}ms` : '0ms' }}
      className={cn(
        'transition duration-700 ease-out',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        className,
      )}
    >
      {children}
    </div>
  );
}
