import { normalizarUrlBase } from '../lib/url.js';

/**
 * Todo lo que es de la clínica vive en este archivo: datos verificados y
 * direcciones que cambian según el entorno. Mudar el dominio en Railway es
 * cambiar una variable (`VITE_URL_APP`) y volver a compilar; no hay que tocar
 * componentes.
 *
 * Las `VITE_*` se hornean en el bundle durante el build (no son de runtime).
 */

const URL_APP_POR_DEFECTO = 'https://app.ojosdecielo.com.ar';
const URL_WEB_POR_DEFECTO = 'https://ojosdecielo.com.ar';

const urlApp = normalizarUrlBase(import.meta.env.VITE_URL_APP) ?? URL_APP_POR_DEFECTO;
const urlPanel = normalizarUrlBase(import.meta.env.VITE_URL_PANEL);

/** 0 = domingo … 6 = sábado, igual que `Date#getDay`. */
export type DiaSemana = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Un tramo de atención dentro de un día. Horas en formato 24 h `HH:MM`. */
export interface Tramo {
  readonly desde: string;
  readonly hasta: string;
}

/** Días que comparten horario. Sin tramos, la clínica está cerrada esos días. */
export interface BloqueHorario {
  readonly id: string;
  readonly etiqueta: string;
  readonly dias: readonly DiaSemana[];
  readonly tramos: readonly Tramo[];
}

export type NombreIcono =
  | 'estetoscopio'
  | 'casa'
  | 'pastilla'
  | 'cuenco'
  | 'bolsa'
  | 'latido'
  | 'libreta'
  | 'campana'
  | 'calendario'
  | 'receta'
  | 'qr';

export interface Servicio {
  readonly id: string;
  readonly titulo: string;
  readonly descripcion: string;
  readonly icono: NombreIcono;
}

export interface Profesional {
  readonly nombre: string;
  readonly titulo: string;
  readonly matricula: string;
}

export interface Telefono {
  readonly etiqueta: string;
  /** Cómo se muestra. */
  readonly visible: string;
  /** Formato internacional sin `+` ni espacios, el que pide wa.me. */
  readonly whatsapp: string;
}

export interface FuncionApp {
  readonly titulo: string;
  readonly descripcion: string;
  readonly icono: NombreIcono;
}

const HORARIOS: readonly BloqueHorario[] = [
  {
    id: 'semana',
    etiqueta: 'Lunes a viernes',
    dias: [1, 2, 3, 4, 5],
    tramos: [
      { desde: '08:30', hasta: '13:00' },
      { desde: '16:30', hasta: '20:30' },
    ],
  },
  {
    id: 'sabado',
    etiqueta: 'Sábados',
    dias: [6],
    tramos: [
      { desde: '09:30', hasta: '12:30' },
      { desde: '17:30', hasta: '20:00' },
    ],
  },
  { id: 'domingo', etiqueta: 'Domingos', dias: [0], tramos: [] },
];

const SERVICIOS: readonly Servicio[] = [
  {
    id: 'clinica-general',
    titulo: 'Clínica general',
    descripcion: 'Consultas y controles para acompañar la salud de tu mascota en cada etapa.',
    icono: 'estetoscopio',
  },
  {
    id: 'domicilio',
    titulo: 'Atención domiciliaria',
    descripcion: 'Atención veterinaria en tu casa. Consultanos disponibilidad por WhatsApp.',
    icono: 'casa',
  },
  {
    id: 'farmacia',
    titulo: 'Farmacia veterinaria',
    descripcion: 'Medicamentos y productos de farmacia veterinaria, en la misma clínica.',
    icono: 'pastilla',
  },
  {
    id: 'alimento',
    titulo: 'Alimento balanceado',
    descripcion: 'Alimento balanceado para el día a día, para que lo retires cuando vengas.',
    icono: 'cuenco',
  },
  {
    id: 'petshop',
    titulo: 'Petshop',
    descripcion: 'Productos y accesorios para el cuidado diario de tu mascota.',
    icono: 'bolsa',
  },
  {
    id: 'internacion',
    titulo: 'Internación y seguimiento clínico',
    descripcion:
      'Cuando tu mascota necesita quedarse, la seguimos de cerca y lo dejamos registrado.',
    icono: 'latido',
  },
];

const FUNCIONES_APP: readonly FuncionApp[] = [
  {
    titulo: 'Libreta de salud digital',
    descripcion: 'Historia clínica con peso, vacunas, desparasitaciones y medicación.',
    icono: 'libreta',
  },
  {
    titulo: 'Recordatorios automáticos',
    descripcion: 'Te avisamos de vacunas y turnos para que no se te pase ninguno.',
    icono: 'campana',
  },
  {
    titulo: 'Turnos y consultas',
    descripcion: 'Coordiná y consultá con la clínica desde el celular.',
    icono: 'calendario',
  },
  {
    titulo: 'Recetas digitales verificables',
    descripcion: 'Tenés las recetas a mano y se pueden verificar.',
    icono: 'receta',
  },
  {
    titulo: 'Identidad QR por mascota',
    descripcion: 'Un QR propio para cada mascota, pensado para casos de extravío.',
    icono: 'qr',
  },
  {
    titulo: 'Tienda de alimento y farmacia',
    descripcion: 'Pedí alimento y productos de farmacia desde la app.',
    icono: 'bolsa',
  },
];

export const clinica = {
  nombre: 'Clínica Veterinaria Ojos de Cielo',
  nombreCorto: 'Ojos de Cielo',
  eslogan: 'Cuidamos a quienes te acompañan siempre.',
  direccion: {
    calle: 'Sobremonte 1245',
    ciudad: 'Río Cuarto',
    provincia: 'Córdoba',
    pais: 'Argentina',
    codigoPostal: '5800',
    completa: 'Sobremonte 1245, Río Cuarto, Córdoba',
    urlMapa:
      'https://www.google.com/maps/search/?api=1&query=Sobremonte+1245,+R%C3%ADo+Cuarto,+C%C3%B3rdoba,+Argentina',
  },
  telefonos: [
    { etiqueta: 'Principal', visible: '358 571-8223', whatsapp: '5493585718223' },
    { etiqueta: 'Alternativo', visible: '358 562-1487', whatsapp: '5493585621487' },
  ] satisfies readonly Telefono[],
  instagram: {
    usuario: '@veterinaria.ojosdecielo',
    url: 'https://www.instagram.com/veterinaria.ojosdecielo/',
  },
  equipo: [
    { nombre: 'Juan Manuel Soria', titulo: 'MV.', matricula: '5124' },
    { nombre: 'Julieta Balmaceda', titulo: 'MV.', matricula: '5039' },
  ] satisfies readonly Profesional[],
  horarios: HORARIOS,
  servicios: SERVICIOS,
  funcionesApp: FUNCIONES_APP,
  urlWeb: URL_WEB_POR_DEFECTO,
  app: {
    url: urlApp,
    urlInstalar: `${urlApp}/instalar`,
    urlIngresar: `${urlApp}/ingresar`,
  },
  /** Sólo existe si `VITE_URL_PANEL` está definida. */
  urlPanel,
} as const;

/** Mensaje inicial al abrir WhatsApp desde la web. */
export const MENSAJE_WHATSAPP = '¡Hola! Quisiera hacer una consulta.';

export function enlaceWhatsApp(telefono: Telefono): string {
  return `https://wa.me/${telefono.whatsapp}?text=${encodeURIComponent(MENSAJE_WHATSAPP)}`;
}

export function enlaceLlamada(telefono: Telefono): string {
  return `tel:+${telefono.whatsapp}`;
}
