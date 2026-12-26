import { describe, expect, it } from 'vitest';
import { loadContent } from '../server/content';
import { pickWeighted, rollChest, chestOdds } from '../server/game/loot';
import { resolveHouse, resolveWand, toPercentages } from '../server/game/onboarding';

const content = loadContent();

describe('испытание палочки и распределение', () => {
  it('палочка выбирается детерминированно, веса всех вариантов учитываются', () => {
    const answers = Object.fromEntries(content.onboarding.wand.questions.map((q) => [q.id, 0]));
    const first = resolveWand(content.onboarding.wand, content.wands.map((w) => w.id), answers);
    const second = resolveWand(content.onboarding.wand, content.wands.map((w) => w.id), answers);
    expect(first.resultId).toBe(second.resultId);
    expect(Object.values(first.scores).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    expect(content.wands.some((w) => w.id === first.resultId)).toBe(true);
  });

  it('разные стратегии ответов приводят к разным палочкам', () => {
    const ids = content.wands.map((w) => w.id);
    const results = new Set<string>();
    for (let optionIndex = 0; optionIndex < 4; optionIndex += 1) {
      const answers = Object.fromEntries(content.onboarding.wand.questions.map((q) => [q.id, optionIndex]));
      results.add(resolveWand(content.onboarding.wand, ids, answers).resultId);
    }
    expect(results.size).toBeGreaterThan(1);
  });

  it('распределение выбирает дом и считает проценты', () => {
    const order = content.houses.map((h) => h.slug);
    const answers = Object.fromEntries(content.onboarding.sorting.questions.map((q) => [q.id, 0]));
    const resolution = resolveHouse(content.onboarding.sorting, order, answers);
    expect(order).toContain(resolution.resultId);
    const percents = toPercentages(order, resolution.scores);
    expect(percents.reduce((sum, row) => sum + row.percent, 0)).toBeGreaterThanOrEqual(98);
    expect(percents.reduce((sum, row) => sum + row.percent, 0)).toBeLessThanOrEqual(102);
  });

  it('распределение симметрично: у каждого дома есть выигрышная стратегия', () => {
    const order = content.houses.map((h) => h.slug);
    const winners = new Set<string>();
    const total = 4 ** content.onboarding.sorting.questions.length;
    for (let mask = 0; mask < total; mask += 1) {
      let value = mask;
      const answers: Record<string, number> = {};
      for (const question of content.onboarding.sorting.questions) {
        answers[question.id] = value % 4;
        value = Math.floor(value / 4);
      }
      winners.add(resolveHouse(content.onboarding.sorting, order, answers).resultId);
    }
    expect([...winners].sort()).toEqual([...order].sort());
  });

  it('нельзя выбрать палочку без ответа', () => {
    expect(() => resolveWand(content.onboarding.wand, content.wands.map((w) => w.id), {})).toThrow();
  });
});

describe('сундуки и гарантия', () => {
  it('взвешенный выбор уважает границы', () => {
    const entries = [
      { itemId: 'a', weight: 1 },
      { itemId: 'b', weight: 3 },
    ];
    expect(pickWeighted(entries, 0).itemId).toBe('a');
    expect(pickWeighted(entries, 0.2499).itemId).toBe('a');
    expect(pickWeighted(entries, 0.25).itemId).toBe('b');
    expect(pickWeighted(entries, 0.999999).itemId).toBe('b');
  });

  it('шансы сундука в сумме дают 100%', () => {
    for (const chest of content.chests) {
      const sum = chestOdds(chest).reduce((acc, entry) => acc + entry.percent, 0);
      expect(sum).toBeCloseTo(100, 3);
    }
  });

  it('Звёздный сундук: 5-й бросок гарантирует mythic и сбрасывает счётчик', () => {
    const star = content.chestById.get('star')!;
    const forced = rollChest(star, 4, content, 0.99, 0.99);
    expect(forced.forcedByPity).toBe(true);
    expect(forced.rarity).toBe('mythic');
    expect(content.itemById.get(forced.itemId)?.rarity).toBe('mythic');
    expect(forced.counterAfter).toBe(0);
  });

  it('счётчик растёт при elite и сбрасывается при mythic раньше гарантии', () => {
    const star = content.chestById.get('star')!;
    const elite = rollChest(star, 2, content, 0.1, 0.1);
    expect(elite.rarity).toBe('elite');
    expect(elite.forcedByPity).toBe(false);
    expect(elite.counterAfter).toBe(3);

    const mythic = rollChest(star, 2, content, 0.9, 0.1);
    expect(mythic.rarity).toBe('mythic');
    expect(mythic.forcedByPity).toBe(false);
    expect(mythic.counterAfter).toBe(0);
  });

  it('сундук без гарантии не накапливает счётчик', () => {
    const travel = content.chestById.get('travel')!;
    const roll = rollChest(travel, 99, content, 0.5, 0.5);
    expect(roll.forcedByPity).toBe(false);
    expect(roll.counterAfter).toBe(0);
  });

  it('неоткрытые предметы одной редкости выпадают в 3 раза чаще уже открытых', () => {
    const travel = content.chestById.get('travel')!;
    const common = content.items.filter((item) => item.rarity === 'common');
    const first = common[0]!;
    const second = common[1]!;
    const owned = new Set([first.id]);

    // Вес первого (уже открытого) — 1, остальных 15 — по 3; всего 46.
    expect(rollChest(travel, 0, content, 0, 0, owned).itemId).toBe(first.id);
    expect(rollChest(travel, 0, content, 0, 0.02, owned).itemId).toBe(first.id);
    expect(rollChest(travel, 0, content, 0, 0.03, owned).itemId).toBe(second.id);

    // Если открыты все, кроме последнего: его вес 3 против 15 открытых по 1.
    const last = common[common.length - 1]!;
    const allButLast = new Set(common.slice(0, -1).map((item) => item.id));
    expect(rollChest(travel, 0, content, 0, 0.82, allButLast).itemId).not.toBe(last.id);
    expect(rollChest(travel, 0, content, 0, 0.84, allButLast).itemId).toBe(last.id);
  });
});
