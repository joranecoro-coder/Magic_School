/**
 * Детерминированное перемешивание вариантов ответов.
 * Один и тот же ключ (например, quiz key / день / неделя) и id вопроса
 * дают одинаковый порядок при выдаче задания и при проверке ответа.
 */

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** order[displayedIndex] = originalIndex. */
export function seededOptionOrder(count: number, seed: string, questionId: string): number[] {
  const rng = mulberry32(hashSeed(`${seed}|${questionId}`));
  const order = Array.from({ length: count }, (_, index) => index);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [order[index], order[swapIndex]] = [order[swapIndex]!, order[index]!];
  }
  return order;
}

/** Перемешивает варианты вопросов с правильным ответом, пересчитывая correctIndex. */
export function shuffleChoiceQuestions<T extends { id: string; options: string[]; correctIndex: number }>(
  questions: T[],
  seed: string,
): T[] {
  return questions.map((question) => {
    const order = seededOptionOrder(question.options.length, seed, question.id);
    const correctIndex = order.indexOf(question.correctIndex);
    return {
      ...question,
      options: order.map((index) => question.options[index]!),
      correctIndex: correctIndex >= 0 ? correctIndex : 0,
    };
  });
}

/** Перемешивает варианты взвешенных вопросов онбординга (тексты + веса). */
export function shuffleWeightedQuestions<T extends { id: string; options: unknown[] }>(questions: T[], seed: string): T[] {
  return questions.map((question) => {
    const order = seededOptionOrder(question.options.length, seed, question.id);
    return {
      ...question,
      options: order.map((index) => question.options[index]),
    };
  });
}
