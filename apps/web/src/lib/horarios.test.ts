import { describe, expect, it } from 'vitest';
import type { BloqueHorario } from '../config/clinica.js';
import {
  estadoClinica,
  formatearHora,
  momentoLocal,
  NOMBRES_DIA,
  tramosDelDia,
} from './horarios.js';

/**
 * Argentina es UTC−3 todo el año. Se arma el instante con el offset explícito
 * para que los tests den lo mismo corran donde corran (CI en UTC, laptop en −03).
 *
 * Semana de referencia: lunes 2026-12-14 … domingo 2026-12-20.
 */
const LUNES = '2026-12-14';
const MARTES = '2026-12-15';
const VIERNES = '2026-12-18';
const SABADO = '2026-12-19';
const DOMINGO = '2026-12-20';

function arg(fecha: string, hora: string): Date {
  return new Date(`${fecha}T${hora}:00-03:00`);
}

function texto(fecha: string, hora: string): string {
  return estadoClinica(arg(fecha, hora)).texto;
}

describe('momentoLocal', () => {
  it('resuelve día y minuto en Buenos Aires', () => {
    expect(momentoLocal(arg(LUNES, '08:30'))).toEqual({ dia: 1, minutos: 8 * 60 + 30 });
    expect(momentoLocal(arg(DOMINGO, '23:59'))).toEqual({ dia: 0, minutos: 23 * 60 + 59 });
  });

  it('la medianoche es 0 y no 24', () => {
    expect(momentoLocal(arg(MARTES, '00:00'))).toEqual({ dia: 2, minutos: 0 });
  });

  it('no usa el día de UTC: sábado 23:30 en Argentina ya es domingo en UTC', () => {
    expect(arg(SABADO, '23:30').toISOString().slice(0, 10)).toBe(DOMINGO);
    expect(momentoLocal(arg(SABADO, '23:30')).dia).toBe(6);
  });
});

describe('formatearHora', () => {
  it('quita el cero inicial de la hora', () => {
    expect(formatearHora('08:30')).toBe('8:30');
    expect(formatearHora('16:30')).toBe('16:30');
    expect(formatearHora('09:00')).toBe('9:00');
  });
});

describe('tramosDelDia', () => {
  it('devuelve los dos tramos de un día de semana y ninguno el domingo', () => {
    expect(tramosDelDia(3)).toEqual([
      { desde: '08:30', hasta: '13:00' },
      { desde: '16:30', hasta: '20:30' },
    ]);
    expect(tramosDelDia(0)).toEqual([]);
  });
});

describe('estadoClinica · lunes a viernes', () => {
  it('antes de abrir por la mañana', () => {
    expect(texto(LUNES, '03:00')).toBe('Cerrado · abre hoy a las 8:30');
    expect(texto(LUNES, '08:29')).toBe('Cerrado · abre hoy a las 8:30');
  });

  it('abre a las 8:30 en punto', () => {
    expect(texto(LUNES, '08:30')).toBe('Abierto ahora · hasta las 13:00');
  });

  it('abierto durante la mañana', () => {
    expect(texto(MARTES, '11:15')).toBe('Abierto ahora · hasta las 13:00');
    expect(texto(MARTES, '12:59')).toBe('Abierto ahora · hasta las 13:00');
  });

  it('cierra a las 13:00 en punto y el mediodía está cerrado', () => {
    expect(texto(LUNES, '13:00')).toBe('Cerrado · abre hoy a las 16:30');
    expect(texto(LUNES, '14:45')).toBe('Cerrado · abre hoy a las 16:30');
    expect(texto(LUNES, '16:29')).toBe('Cerrado · abre hoy a las 16:30');
  });

  it('reabre a las 16:30 en punto', () => {
    expect(texto(LUNES, '16:30')).toBe('Abierto ahora · hasta las 20:30');
  });

  it('abierto durante la tarde', () => {
    expect(texto(MARTES, '18:00')).toBe('Abierto ahora · hasta las 20:30');
    expect(texto(MARTES, '20:29')).toBe('Abierto ahora · hasta las 20:30');
  });

  it('cierra a las 20:30 en punto y abre mañana por la mañana', () => {
    expect(texto(LUNES, '20:30')).toBe('Cerrado · abre martes a las 8:30');
    expect(texto(LUNES, '23:59')).toBe('Cerrado · abre martes a las 8:30');
  });

  it('el viernes de noche el próximo día de atención es el sábado', () => {
    expect(texto(VIERNES, '20:30')).toBe('Cerrado · abre sábado a las 9:30');
  });

  it('informa la estructura además del texto', () => {
    const estado = estadoClinica(arg(LUNES, '10:00'));
    expect(estado).toMatchObject({ abierta: true, cierraA: '13:00' });

    const cerrado = estadoClinica(arg(LUNES, '14:00'));
    expect(cerrado).toMatchObject({
      abierta: false,
      proxima: { dia: 1, esHoy: true, hora: '16:30' },
    });
  });
});

describe('estadoClinica · sábados', () => {
  it('antes de abrir', () => {
    expect(texto(SABADO, '09:29')).toBe('Cerrado · abre hoy a las 9:30');
  });

  it('abre a las 9:30 y cierra a las 12:30', () => {
    expect(texto(SABADO, '09:30')).toBe('Abierto ahora · hasta las 12:30');
    expect(texto(SABADO, '12:29')).toBe('Abierto ahora · hasta las 12:30');
    expect(texto(SABADO, '12:30')).toBe('Cerrado · abre hoy a las 17:30');
  });

  it('reabre a las 17:30 y cierra a las 20:00', () => {
    expect(texto(SABADO, '17:29')).toBe('Cerrado · abre hoy a las 17:30');
    expect(texto(SABADO, '17:30')).toBe('Abierto ahora · hasta las 20:00');
    expect(texto(SABADO, '19:59')).toBe('Abierto ahora · hasta las 20:00');
  });

  it('después de las 20:00 salta el domingo y abre el lunes', () => {
    expect(texto(SABADO, '20:00')).toBe('Cerrado · abre lunes a las 8:30');
    expect(texto(SABADO, '23:59')).toBe('Cerrado · abre lunes a las 8:30');
  });
});

describe('estadoClinica · domingos', () => {
  it('todo el domingo está cerrado y abre el lunes', () => {
    for (const hora of ['00:00', '08:30', '12:00', '17:00', '23:59']) {
      expect(texto(DOMINGO, hora)).toBe('Cerrado · abre lunes a las 8:30');
    }
  });
});

describe('estadoClinica · zona horaria', () => {
  it('usa Argentina aunque UTC ya esté en otro día (sábado 23:30 = domingo 02:30Z)', () => {
    expect(texto(SABADO, '23:30')).toBe('Cerrado · abre lunes a las 8:30');
  });

  it('domingo 22:00 en Argentina es lunes 01:00 en UTC, y sigue cerrado', () => {
    const instante = arg(DOMINGO, '22:00');
    expect(instante.toISOString()).toBe('2026-12-21T01:00:00.000Z');
    expect(estadoClinica(instante).texto).toBe('Cerrado · abre lunes a las 8:30');
  });

  it('lunes 08:30 en Argentina son las 11:30Z y ya está abierto', () => {
    const instante = new Date('2026-12-14T11:30:00Z');
    expect(estadoClinica(instante).texto).toBe('Abierto ahora · hasta las 13:00');
  });

  it('lunes 02:00 UTC es domingo 23:00 en Argentina: sigue cerrado hasta el lunes', () => {
    const instante = new Date('2026-12-14T02:00:00Z');
    expect(momentoLocal(instante).dia).toBe(0);
    expect(estadoClinica(instante).texto).toBe('Cerrado · abre lunes a las 8:30');
  });

  it('lunes 07:00 UTC es lunes 04:00 en Argentina: todavía no abrió', () => {
    expect(estadoClinica(new Date('2026-12-14T07:00:00Z')).texto).toBe(
      'Cerrado · abre hoy a las 8:30',
    );
  });
});

describe('estadoClinica · horario propio', () => {
  it('sin ningún tramo en la semana devuelve "Cerrado" a secas', () => {
    const cerrada: readonly BloqueHorario[] = [
      { id: 'todos', etiqueta: 'Todos', dias: [0, 1, 2, 3, 4, 5, 6], tramos: [] },
    ];
    const estado = estadoClinica(arg(LUNES, '10:00'), cerrada);
    expect(estado).toEqual({ abierta: false, proxima: null, texto: 'Cerrado' });
  });

  it('un único día de atención vuelve a abrir el mismo día de la semana siguiente', () => {
    const soloMartes: readonly BloqueHorario[] = [
      { id: 'martes', etiqueta: 'Martes', dias: [2], tramos: [{ desde: '10:00', hasta: '12:00' }] },
    ];
    expect(estadoClinica(arg(MARTES, '12:00'), soloMartes).texto).toBe(
      'Cerrado · abre martes a las 10:00',
    );
  });
});

describe('NOMBRES_DIA', () => {
  it('está alineado con Date#getDay (0 = domingo)', () => {
    expect(NOMBRES_DIA[0]).toBe('domingo');
    expect(NOMBRES_DIA[6]).toBe('sábado');
  });
});
