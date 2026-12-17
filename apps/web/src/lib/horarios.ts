import { type BloqueHorario, clinica, type DiaSemana, type Tramo } from '../config/clinica.js';

/** Zona de la clínica. Argentina no usa horario de verano, pero igual se resuelve con Intl. */
export const ZONA_HORARIA = 'America/Argentina/Buenos_Aires';

export const NOMBRES_DIA = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
] as const;

/** Un instante visto desde la zona de la clínica. */
export interface MomentoLocal {
  readonly dia: DiaSemana;
  /** Minutos desde la medianoche local. */
  readonly minutos: number;
}

export interface ProximaApertura {
  readonly dia: DiaSemana;
  readonly esHoy: boolean;
  /** Hora de apertura, `HH:MM`. */
  readonly hora: string;
}

export type EstadoClinica =
  | {
      readonly abierta: true;
      /** Hora de cierre del tramo actual, `HH:MM`. */
      readonly cierraA: string;
      readonly texto: string;
    }
  | {
      readonly abierta: false;
      readonly proxima: ProximaApertura | null;
      readonly texto: string;
    };

const DIAS_POR_ABREVIATURA: Readonly<Record<string, DiaSemana>> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

// `hourCycle: 'h23'` y no `hour12: false`: éste último devuelve "24" a la
// medianoche en algunos motores.
const formateador = new Intl.DateTimeFormat('en-US', {
  timeZone: ZONA_HORARIA,
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/**
 * Día de la semana y minuto del día **en Argentina**, sin importar la zona del
 * navegador. Nunca `getHours()` ni `toISOString()`: son hora local del
 * visitante y UTC, respectivamente (AGENTS.md, regla 10).
 */
export function momentoLocal(instante: Date): MomentoLocal {
  let dia: DiaSemana | undefined;
  let hora: number | undefined;
  let minuto: number | undefined;

  for (const parte of formateador.formatToParts(instante)) {
    if (parte.type === 'weekday') dia = DIAS_POR_ABREVIATURA[parte.value];
    if (parte.type === 'hour') hora = Number(parte.value) % 24;
    if (parte.type === 'minute') minuto = Number(parte.value);
  }

  if (dia === undefined || hora === undefined || minuto === undefined) {
    throw new Error(`No se pudo resolver la hora de ${ZONA_HORARIA}`);
  }
  return { dia, minutos: hora * 60 + minuto };
}

/** `HH:MM` → minutos desde la medianoche. */
function aMinutos(hhmm: string): number {
  const [hora = '0', minuto = '0'] = hhmm.split(':');
  return Number(hora) * 60 + Number(minuto);
}

/** `08:30` → `8:30`. Es como se escribe en el flyer de la clínica. */
export function formatearHora(hhmm: string): string {
  const [hora = '0', minuto = '00'] = hhmm.split(':');
  return `${Number(hora)}:${minuto}`;
}

/** Tramos de un día, ordenados por hora de apertura. */
export function tramosDelDia(
  dia: DiaSemana,
  bloques: readonly BloqueHorario[] = clinica.horarios,
): readonly Tramo[] {
  const bloque = bloques.find((b) => b.dias.includes(dia));
  if (!bloque) return [];
  return [...bloque.tramos].sort((a, b) => aMinutos(a.desde) - aMinutos(b.desde));
}

/** Primer tramo que abre después de `desdeMinuto` hoy, o el primero de los próximos 7 días. */
function buscarProximaApertura(
  actual: MomentoLocal,
  bloques: readonly BloqueHorario[],
): ProximaApertura | null {
  for (let adelanto = 0; adelanto <= 7; adelanto++) {
    const dia = ((actual.dia + adelanto) % 7) as DiaSemana;
    const tramos = tramosDelDia(dia, bloques);
    const tramo =
      adelanto === 0 ? tramos.find((t) => aMinutos(t.desde) > actual.minutos) : tramos[0];
    if (tramo) return { dia, esHoy: adelanto === 0, hora: tramo.desde };
  }
  return null;
}

/**
 * Si la clínica está abierta ahora y qué decir al respecto. El inicio de cada
 * tramo es inclusivo y el final exclusivo: a las 13:00 en punto ya está cerrado.
 */
export function estadoClinica(
  ahora: Date = new Date(),
  bloques: readonly BloqueHorario[] = clinica.horarios,
): EstadoClinica {
  const actual = momentoLocal(ahora);

  const tramoActual = tramosDelDia(actual.dia, bloques).find(
    (t) => aMinutos(t.desde) <= actual.minutos && actual.minutos < aMinutos(t.hasta),
  );
  if (tramoActual) {
    return {
      abierta: true,
      cierraA: tramoActual.hasta,
      texto: `Abierto ahora · hasta las ${formatearHora(tramoActual.hasta)}`,
    };
  }

  const proxima = buscarProximaApertura(actual, bloques);
  if (!proxima) return { abierta: false, proxima: null, texto: 'Cerrado' };

  const cuando = proxima.esHoy ? 'hoy' : NOMBRES_DIA[proxima.dia];
  return {
    abierta: false,
    proxima,
    texto: `Cerrado · abre ${cuando} a las ${formatearHora(proxima.hora)}`,
  };
}
