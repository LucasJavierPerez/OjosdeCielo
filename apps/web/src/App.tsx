import { useEffect, useRef } from 'react';
import { DatosEstructurados } from './componentes/DatosEstructurados.js';
import { Equipo } from './componentes/Equipo.js';
import { Footer } from './componentes/Footer.js';
import { Hero } from './componentes/Hero.js';
import { HorariosContacto } from './componentes/HorariosContacto.js';
import { Navbar } from './componentes/Navbar.js';
import { Portada } from './componentes/Portada.js';
import { SeccionAppQR } from './componentes/SeccionAppQR.js';
import { Servicios } from './componentes/Servicios.js';
import { useVistas } from './lib/useVistas.js';
import { HASH_ENTRADA } from './lib/vistas.js';

/**
 * Dos vistas, no un scroll: la portada es una página sola (logo, "Entrar" y el
 * prado) y la landing aparece recién al entrar. Entre una y otra, un velo de
 * amanecer —la neblina dorada de la mañana— cubre el cambio.
 */
export function App() {
  const { vista, fase, ritmo, entrar, volver } = useVistas();
  const esPrimeraVista = useRef(true);

  // Al cambiar de vista: arriba de todo (o a la sección del hash, si la hay) y el
  // foco al nuevo contenido, para que teclado y lectores de pantalla lo sigan.
  useEffect(() => {
    const inicial = esPrimeraVista.current;
    esPrimeraVista.current = false;

    const { hash } = window.location;
    const seccion =
      vista === 'landing' && hash !== HASH_ENTRADA ? document.getElementById(hash.slice(1)) : null;
    if (seccion) seccion.scrollIntoView({ behavior: 'instant' });
    else window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

    if (!inicial) {
      document.getElementById(vista === 'landing' ? 'contenido' : 'portada')?.focus({
        preventScroll: true,
      });
    }
  }, [vista]);

  return (
    <>
      <a
        href="#contenido"
        className="sr-only z-50 rounded-full bg-marca-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Saltar al contenido
      </a>

      {vista === 'portada' ? (
        <Portada saliendo={fase === 'saliendo'} alEntrar={entrar} />
      ) : (
        <div className={fase === 'entrando' ? 'landing-entrando' : undefined}>
          <Navbar alVolver={volver} />
          <main id="contenido" tabIndex={-1} className="outline-none">
            <Hero />
            <Servicios />
            <SeccionAppQR />
            <Equipo />
            <HorariosContacto />
          </main>
          <Footer />
        </div>
      )}

      <DatosEstructurados />
      <div aria-hidden="true" data-fase={fase} data-ritmo={ritmo} className="velo" />
    </>
  );
}
