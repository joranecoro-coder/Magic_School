import type { HouseSlug, SortingTestContent, WandTestContent } from '../../shared/types';

export interface WeightedResolution<TId extends string> {
  resultId: TId;
  scores: Record<string, number>;
}

function addWeights(target: Record<string, number>, source: Record<string, number>): void {
  for (const [key, value] of Object.entries(source)) {
    target[key] = (target[key] ?? 0) + value;
  }
}

/**
 * Детерминированно выбирает палочку по ответам.
 * При равенстве побеждает палочка, которая раньше указана в content/wands.json.
 */
export function resolveWand(
  test: WandTestContent,
  wandIds: string[],
  answers: Record<string, number>,
): WeightedResolution<string> {
  const scores: Record<string, number> = Object.fromEntries(wandIds.map((id) => [id, 0]));
  for (const question of test.questions) {
    const selected = answers[question.id];
    const option = selected === undefined ? undefined : question.options[selected];
    if (!option) throw new Error(`Нет корректного ответа на вопрос ${question.id}`);
    addWeights(scores, option.wands);
  }
  let resultId = wandIds[0]!;
  let best = -Infinity;
  for (const id of wandIds) {
    const score = scores[id] ?? 0;
    if (score > best) {
      best = score;
      resultId = id;
    }
  }
  return { resultId, scores };
}

/**
 * Детерминированно выбирает дом по ответам.
 * При равенстве побеждает дом с меньшим order в content/houses.json.
 */
export function resolveHouse(
  test: SortingTestContent,
  houseOrder: HouseSlug[],
  answers: Record<string, number>,
): WeightedResolution<HouseSlug> {
  const scores: Record<string, number> = Object.fromEntries(houseOrder.map((slug) => [slug, 0]));
  for (const question of test.questions) {
    const selected = answers[question.id];
    const option = selected === undefined ? undefined : question.options[selected];
    if (!option) throw new Error(`Нет корректного ответа на вопрос ${question.id}`);
    addWeights(scores, option.houses);
  }
  let resultId = houseOrder[0]!;
  let best = -Infinity;
  for (const slug of houseOrder) {
    const score = scores[slug] ?? 0;
    if (score > best) {
      best = score;
      resultId = slug;
    }
  }
  return { resultId, scores };
}

export function toPercentages<TId extends string>(
  ids: TId[],
  scores: Record<string, number>,
): { id: TId; score: number; percent: number }[] {
  const total = ids.reduce((sum, id) => sum + (scores[id] ?? 0), 0);
  return ids.map((id) => {
    const score = scores[id] ?? 0;
    return { id, score, percent: total > 0 ? Math.round((score / total) * 100) : 0 };
  });
}
