import { describe, expect, it } from 'vitest';
import { loadContent } from '../server/content';
import { pickWeighted, rollChest, chestOdds } from '../server/game/loot';
import { resolveHouse, resolveWand, toPercentages } from '../server/game/onboarding';
import { gradePracticeQuiz } from '../server/game/practice';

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
    // Округление каждого из четырёх процентов может дать ±2 к сотне.
    expect(percents.reduce((sum, row) => sum + row.percent, 0)).toBeGreaterThanOrEqual(98);
    expect(percents.reduce((sum, row) => sum + row.percent, 0)).toBeLessThanOrEqual(102);
  });

  it('распределение симметрично: у каждого дома есть выигрышная стратегия', () => {
    const order = content.houses.map((h) => h.slug);
    const winners = new Set<string>();
    // Перебираем 4^9 = 262144 комбинации — полно.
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
    const entries = [{ itemId: 'a', weight: 1 }, { itemId: 'b', weight: 3 }];
    expect(pickWeighted(entries, 0)).toBe('a');
    expect(pickWeighted(entries, 0.2499)).toBe('a');
    expect(pickWeighted(entries, 0.25)).toBe('b');
    expect(pickWeighted(entries, 0.999999)).toBe('b');
  });

  it('варианты ответов перемешиваются, а правильный ответ остаётся верным', async () => {
    const { shuffleChoiceQuestions } = await import('../server/game/quiz-order');
    const source = content.daily[0]!;
    const shuffled = shuffleChoiceQuestions(source.questions, 'daily:2026-12-14');
    expect(shuffled.map((q) => q.id)).toEqual(source.questions.map((q) => q.id));
    for (const [index, question] of shuffled.entries()) {
      const original = source.questions[index]!;
      expect(question.options).toHaveLength(original.options.length);
      expect(question.options[question.correctIndex]).toBe(original.options[original.correctIndex]);
      expect(new Set(question.options).size).toBe(question.options.length);
    }
    // Хотя бы у одного вопроса порядок вариантов отличается от исходного.
    expect(shuffled.some((q, i) => q.options.join('|') !== source.questions[i]!.options.join('|'))).toBe(true);
  });

  it('шансы сундука в сумме дают 100%', () => {
    for (const chest of content.chests) {
      const sum = chestOdds(chest).reduce((acc, entry) => acc + entry.percent, 0);
      expect(sum).toBeCloseTo(100, 8);
    }
  });

  it('гарантия срабатывает на последнем открытии и сбрасывает счётчик', () => {
    const forged = content.chestById.get('forged')!;
    const forced = rollChest(forged, forged.pity!.every - 1, 0.99);
    expect(forced.forcedByPity).toBe(true);
    expect(forced.itemId).toBe('pet-phoenix');
    expect(forced.counterAfter).toBe(0);
  });

  it('счётчик растёт при обычных открытиях и сбрасывается при выпадении цели гарантии', () => {
    const forged = content.chestById.get('forged')!;
    const phoenixIndex = forged.entries.findIndex((entry) => entry.itemId === 'pet-phoenix');
    const total = forged.entries.reduce((sum, entry) => sum + entry.weight, 0);
    const before = forged.entries.slice(0, phoenixIndex).reduce((sum, entry) => sum + entry.weight, 0);
    const hit = rollChest(forged, 5, (before + forged.entries[phoenixIndex]!.weight / 2) / total);
    expect(hit.itemId).toBe('pet-phoenix');
    expect(hit.forcedByPity).toBe(false);
    expect(hit.counterAfter).toBe(0);

    const miss = rollChest(forged, 5, 0.01);
    expect(miss.itemId).not.toBe('pet-phoenix');
    expect(miss.counterAfter).toBe(6);
  });

  it('сундук без гарантии не накапливает счётчик', () => {
    const travel = content.chestById.get('travel')!;
    const roll = rollChest(travel, 99, 0.5);
    expect(roll.forcedByPity).toBe(false);
    expect(roll.counterAfter).toBe(0);
  });
});

describe('подсчёт очков практики', () => {
  it('ежедневная практика: веса 2/3/5 и разбор ответов', () => {
    const quiz = content.daily[0]!;
    const answers: Record<string, number> = {};
    quiz.questions.forEach((q, index) => {
      answers[q.id] = index === 1 ? (q.correctIndex + 1) % q.options.length : q.correctIndex;
    });
    const graded = gradePracticeQuiz({
      kind: 'daily',
      quiz,
      config: content.config,
      quizKey: 'daily:test',
      answers,
      gameDay: '2026-12-14',
      weekKey: 'W2026-12-14',
    });
    expect(graded.result.maxScore).toBe(10);
    expect(graded.result.score).toBe(7); // 2 + 0 + 5
    expect(graded.result.correctCount).toBe(2);
    expect(graded.result.feedback[1]!.isCorrect).toBe(false);
    expect(graded.result.feedback[1]!.explanation.length).toBeGreaterThan(4);
  });

  it('большой практикум: по 2 очка за вопрос', () => {
    const quiz = content.weekly[0]!;
    const answers = Object.fromEntries(quiz.questions.map((q) => [q.id, q.correctIndex]));
    const graded = gradePracticeQuiz({
      kind: 'weekly',
      quiz,
      config: content.config,
      quizKey: 'weekly:test',
      answers,
      gameDay: '2026-12-14',
      weekKey: 'W2026-12-14',
    });
    expect(graded.result.maxScore).toBe(16);
    expect(graded.result.score).toBe(16);
  });
});
