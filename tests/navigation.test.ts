import { describe, expect, it } from 'vitest';
import { fallbackBackTarget, trackLocation, type NavTrail } from '../src/lib/navigation';

function trailOf(...keys: string[]): NavTrail {
  const trail: NavTrail = { keys: [], index: -1 };
  for (const key of keys) trackLocation(trail, key, 'PUSH');
  return trail;
}

describe('trackLocation', () => {
  it('первая запись не даёт возможности вернуться', () => {
    const trail = trailOf('a');
    expect(trail).toEqual({ keys: ['a'], index: 0 });
  });

  it('переход по вкладкам добавляет запись и разрешает назад', () => {
    const trail = trailOf('a', 'b', 'c');
    expect(trail).toEqual({ keys: ['a', 'b', 'c'], index: 2 });
  });

  it('повторный вызов с тем же ключом идемпотентен (StrictMode)', () => {
    const trail: NavTrail = { keys: [], index: -1 };
    trackLocation(trail, 'a', 'POP');
    trackLocation(trail, 'a', 'POP');
    trackLocation(trail, 'b', 'PUSH');
    trackLocation(trail, 'b', 'PUSH');
    expect(trail).toEqual({ keys: ['a', 'b'], index: 1 });
  });

  it('назад и вперёд двигают указатель по существующему следу', () => {
    const trail = trailOf('a', 'b', 'c');
    trackLocation(trail, 'b', 'POP');
    expect(trail.index).toBe(1);
    trackLocation(trail, 'a', 'POP');
    expect(trail.index).toBe(0);
    trackLocation(trail, 'b', 'POP');
    expect(trail.index).toBe(1);
    trackLocation(trail, 'c', 'POP');
    expect(trail.index).toBe(2);
  });

  it('новый переход после возврата обрезает переднюю часть истории', () => {
    const trail = trailOf('a', 'b', 'c');
    trackLocation(trail, 'a', 'POP');
    trackLocation(trail, 'd', 'PUSH');
    expect(trail).toEqual({ keys: ['a', 'd'], index: 1 });
  });

  it('replace на первом экране не создаёт ложной истории', () => {
    const trail: NavTrail = { keys: [], index: -1 };
    trackLocation(trail, 'a', 'POP');
    trackLocation(trail, 'a2', 'REPLACE');
    expect(trail).toEqual({ keys: ['a2'], index: 0 });
  });

  it('replace в глубине заменяет текущую запись, сохраняя возможность назад', () => {
    const trail = trailOf('a', 'b');
    trackLocation(trail, 'b2', 'REPLACE');
    expect(trail).toEqual({ keys: ['a', 'b2'], index: 1 });
  });
});

describe('fallbackBackTarget', () => {
  it('с главы возвращает на главную', () => {
    expect(fallbackBackTarget('/story/ch01')).toBe('/');
  });

  it('с занятия возвращает на вкладку «Занятия»', () => {
    expect(fallbackBackTarget('/study/potion')).toBe('/story');
    expect(fallbackBackTarget('/study/astrology')).toBe('/story');
    expect(fallbackBackTarget('/study/spells')).toBe('/story');
  });

  it('с остальных экранов возвращает на главную', () => {
    expect(fallbackBackTarget('/story')).toBe('/');
    expect(fallbackBackTarget('/practice')).toBe('/');
    expect(fallbackBackTarget('/wardrobe')).toBe('/');
    expect(fallbackBackTarget('/')).toBe('/');
  });
});
