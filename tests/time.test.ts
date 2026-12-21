import { describe, expect, it } from 'vitest';
import {
  addDays,
  cycleIndex,
  dayNumber,
  gameDay,
  isNextDay,
  nextDayResetAt,
  studySlotInfo,
  weekInfo,
  weekKeyForDay,
  weekStartDay,
  weeklyCycleIndex,
} from '../server/time';

describe('игровое время', () => {
  it('переводит UTC в игровой день по Москве через полночь', () => {
    expect(gameDay(new Date('2026-12-19T20:59:59Z'), 'Europe/Moscow')).toBe('2026-12-19');
    expect(gameDay(new Date('2026-12-19T21:00:00Z'), 'Europe/Moscow')).toBe('2026-12-20');
  });

  it('считает понедельник началом недели', () => {
    expect(weekStartDay('2026-12-14')).toBe('2026-12-14'); // понедельник
    expect(weekStartDay('2026-12-19')).toBe('2026-12-14'); // суббота
    expect(weekStartDay('2026-12-20')).toBe('2026-12-14'); // воскресенье
    expect(weekStartDay('2026-12-21')).toBe('2026-12-21'); // следующий понедельник
    expect(weekKeyForDay('2026-12-19')).toBe('W2026-12-14');
  });

  it('возвращает границы недели', () => {
    const info = weekInfo(new Date('2026-12-16T12:00:00Z'), 'Europe/Moscow');
    expect(info).toEqual({
      gameDay: '2026-12-16',
      weekKey: 'W2026-12-14',
      weekStart: '2026-12-14',
      weekEnd: '2026-12-20',
    });
  });

  it('считает момент обновления заданий — ближайшую полночь по Москве', () => {
    expect(nextDayResetAt(new Date('2026-12-19T09:00:00Z'), 'Europe/Moscow').toISOString()).toBe('2026-12-19T21:00:00.000Z');
    expect(nextDayResetAt(new Date('2026-12-19T20:59:59Z'), 'Europe/Moscow').toISOString()).toBe('2026-12-19T21:00:00.000Z');
    expect(nextDayResetAt(new Date('2026-12-19T21:00:00Z'), 'Europe/Moscow').toISOString()).toBe('2026-12-20T21:00:00.000Z');
  });

  it('делит сутки на три пары занятий по 8 часов (Москва)', () => {
    const second = studySlotInfo(new Date('2026-12-14T09:00:00Z'), 'Europe/Moscow', 8);
    expect(second).toMatchObject({
      slot: 1,
      totalSlots: 3,
      key: 'study:2026-12-14:1',
      startsAt: '2026-12-14T05:00:00.000Z',
      endsAt: '2026-12-14T13:00:00.000Z',
      gameDay: '2026-12-14',
      weekKey: 'W2026-12-14',
    });

    const third = studySlotInfo(new Date('2026-12-14T13:00:00Z'), 'Europe/Moscow', 8);
    expect(third).toMatchObject({ slot: 2, startsAt: '2026-12-14T13:00:00.000Z', endsAt: '2026-12-14T21:00:00.000Z' });

    const firstNextDay = studySlotInfo(new Date('2026-12-14T21:30:00Z'), 'Europe/Moscow', 8);
    expect(firstNextDay).toMatchObject({
      slot: 0,
      key: 'study:2026-12-15:0',
      gameDay: '2026-12-15',
      startsAt: '2026-12-14T21:00:00.000Z',
      endsAt: '2026-12-15T05:00:00.000Z',
    });
  });

  it('складывает дни и проверяет соседство', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(dayNumber('2027-01-01') - dayNumber('2026-12-31')).toBe(1);
    expect(isNextDay('2026-12-31', '2027-01-01')).toBe(true);
    expect(isNextDay('2026-12-30', '2027-01-01')).toBe(false);
    expect(isNextDay('2027-01-01', '2026-12-31')).toBe(false);
  });

  it('циклически выбирает наборы вопросов', () => {
    expect(cycleIndex('2026-01-01', 14)).toBe(0);
    expect(cycleIndex('2026-01-02', 14)).toBe(1);
    expect(cycleIndex('2026-01-15', 14)).toBe(0);
    expect(cycleIndex('2025-12-31', 14)).toBe(13);
    expect(weeklyCycleIndex('W2026-01-05', 2)).toBe(0);
    expect(weeklyCycleIndex('W2026-01-12', 2)).toBe(1);
    expect(weeklyCycleIndex('W2026-01-19', 2)).toBe(0);
  });
});
