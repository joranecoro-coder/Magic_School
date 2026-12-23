import { describe, expect, it } from 'vitest';
import { formatCountdown, tasksAfter, withCount } from '../src/lib/format';

describe('форматирование интерфейса', () => {
  it('таймер обновления показывает часы и минуты, а под конец — минуты и секунды', () => {
    expect(formatCountdown(0)).toBe('0:00');
    expect(formatCountdown(45_000)).toBe('0:45');
    expect(formatCountdown(7 * 60_000 + 42_000)).toBe('7:42');
    expect(formatCountdown(2 * 3600_000 + 7 * 60_000 + 42_000)).toBe('02:07');
    expect(formatCountdown(25 * 3600_000 + 3 * 60_000)).toBe('1 д 01:03');
  });

  it('склоняет практики и предметы', () => {
    expect(tasksAfter(1)).toBe('1 задания');
    expect(tasksAfter(3)).toBe('3 заданий');
    expect(tasksAfter(5)).toBe('5 заданий');
    expect(withCount(2, 'очко', 'очка', 'очков')).toBe('2 очка');
    expect(withCount(5, 'очко', 'очка', 'очков')).toBe('5 очков');
  });
});
