import { clinica } from '../config/clinica.js';
import { tramosDelDia } from '../lib/horarios.js';

const DIAS_SCHEMA = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

/**
 * Datos estructurados (schema.org) para buscadores, armados con la misma
 * configuración que el resto de la página, para que nunca se desincronicen.
 */
export function DatosEstructurados() {
  const horarios = clinica.horarios.flatMap((bloque) =>
    bloque.dias.flatMap((dia) =>
      tramosDelDia(dia).map((tramo) => ({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: DIAS_SCHEMA[dia],
        opens: tramo.desde,
        closes: tramo.hasta,
      })),
    ),
  );

  const datos = {
    '@context': 'https://schema.org',
    '@type': 'VeterinaryCare',
    name: clinica.nombre,
    url: clinica.urlWeb,
    slogan: clinica.eslogan,
    telephone: clinica.telefonos.map((t) => `+${t.whatsapp}`),
    address: {
      '@type': 'PostalAddress',
      streetAddress: clinica.direccion.calle,
      addressLocality: clinica.direccion.ciudad,
      addressRegion: clinica.direccion.provincia,
      postalCode: clinica.direccion.codigoPostal,
      addressCountry: 'AR',
    },
    hasMap: clinica.direccion.urlMapa,
    sameAs: [clinica.instagram.url],
    openingHoursSpecification: horarios,
  };

  return <script type="application/ld+json">{JSON.stringify(datos)}</script>;
}
