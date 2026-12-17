import { useEffect, useState } from 'react';

/**
 * La hora actual, refrescada cada tanto y al volver a la pestaña. Sin esto, el
 * cartel de "Abierto ahora" quedaría congelado en el momento en que se cargó
 * la página.
 */
export function useAhora(intervaloMs = 30_000): Date {
  const [ahora, setAhora] = useState(() => new Date());

  useEffect(() => {
    const actualizar = () => setAhora(new Date());
    const id = window.setInterval(actualizar, intervaloMs);
    const alVolver = () => {
      if (document.visibilityState === 'visible') actualizar();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [intervaloMs]);

  return ahora;
}
