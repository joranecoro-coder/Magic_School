import type {
  HerbologyTask,
  PotionTask,
  SpellTask,
  StudyResult,
  StudySubject,
  StudyTask,
} from '../../shared/types';
import type { AppContent } from '../content';

export const STUDY_SUBJECTS: StudySubject[] = ['spells', 'potion', 'herbology'];

export function studyTaskKey(sessionKey: string, subject: StudySubject): string {
  return `${sessionKey}:${subject}`;
}

/** Быстрый детерминированный хэш строки (FNV-1a) — из него строится сид задания. */
function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Генератор псевдослучайных чисел: одно и то же задание на GET и на submit. */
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

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex]!, result[index]!];
  }
  return result;
}

function buildSpellTask(content: AppContent, playerId: number, sessionKey: string, maxPoints: number): SpellTask {
  const config = content.study.spells;
  const rng = mulberry32(hashSeed(`${playerId}|${sessionKey}|spells`));
  const sequence = [];
  for (let index = 0; index < config.sequenceLength; index += 1) {
    const pickIndex = Math.floor(rng() * config.runes.length);
    let rune = config.runes[pickIndex]!;
    const previous = sequence[sequence.length - 1];
    if (previous && rune.id === previous.id && config.runes.length > 1) {
      rune = config.runes[(pickIndex + 1) % config.runes.length]!;
    }
    sequence.push(rune);
  }
  return {
    subject: 'spells',
    taskKey: studyTaskKey(sessionKey, 'spells'),
    title: 'Связка рун',
    maxPoints,
    showMs: config.showMs,
    timeLimitSec: config.timeLimitSec,
    runes: config.runes,
    sequence,
  };
}

function buildPotionTask(content: AppContent, playerId: number, sessionKey: string, maxPoints: number): PotionTask {
  const config = content.study.potion;
  const rng = mulberry32(hashSeed(`${playerId}|${sessionKey}|potion`));
  const recipe = config.recipes[Math.floor(rng() * config.recipes.length)]!;
  const recipeIngredients = shuffle(config.ingredients, rng).slice(0, config.recipeLength);
  const recipeIds = new Set(recipeIngredients.map((ingredient) => ingredient.id));
  const decoys = shuffle(
    config.ingredients.filter((ingredient) => !recipeIds.has(ingredient.id)),
    rng,
  ).slice(0, Math.max(0, config.boardSize - config.recipeLength));
  const board = shuffle([...recipeIngredients, ...decoys], rng);
  return {
    subject: 'potion',
    taskKey: studyTaskKey(sessionKey, 'potion'),
    title: recipe.name,
    maxPoints,
    showMs: config.showMs,
    collectSec: config.collectSec,
    stirSec: config.stirSec,
    recipeName: recipe.name,
    recipeDescription: recipe.description,
    recipe: recipeIngredients,
    board,
  };
}

function buildHerbologyTask(content: AppContent, playerId: number, sessionKey: string, maxPoints: number): HerbologyTask {
  const config = content.study.herbology;
  const rng = mulberry32(hashSeed(`${playerId}|${sessionKey}|herbology`));
  const picked = shuffle(config.plants, rng).slice(0, config.plantCount);
  return {
    subject: 'herbology',
    taskKey: studyTaskKey(sessionKey, 'herbology'),
    title: 'Сбор трав',
    maxPoints,
    timeLimitSec: config.timeLimitSec,
    plantCount: config.plantCount,
    plants: picked.map((plant) => ({
      id: plant.id,
      name: plant.name,
      hint: plant.hint,
      color: plant.color,
      glyph: plant.glyph,
    })),
    baskets: config.baskets,
  };
}

/** Публичное задание занятия: ответы (порядок рун, рецепт, корзины) на клиент не уходят. */
export function buildStudyTask(
  content: AppContent,
  subject: StudySubject,
  playerId: number,
  sessionKey: string,
  maxPoints: number,
): StudyTask {
  if (subject === 'spells') return buildSpellTask(content, playerId, sessionKey, maxPoints);
  if (subject === 'potion') return buildPotionTask(content, playerId, sessionKey, maxPoints);
  return buildHerbologyTask(content, playerId, sessionKey, maxPoints);
}

export interface StudyGradeInput {
  content: AppContent;
  subject: StudySubject;
  playerId: number;
  sessionKey: string;
  maxPoints: number;
  gameDay: string;
  weekKey: string;
  submission: Record<string, unknown>;
}

/**
 * Проверка ответа и начисление очков. Задание заново собирается из того же сида,
 * поэтому клиент не может подменить условия — только прислать свой ответ.
 */
export function gradeStudyTask(input: StudyGradeInput): StudyResult {
  const { content, subject, playerId, sessionKey, maxPoints, gameDay, weekKey, submission } = input;
  const task = buildStudyTask(content, subject, playerId, sessionKey, maxPoints);
  const taskKey = task.taskKey;

  if (task.subject === 'spells') {
    const expected = task.sequence.map((rune) => rune.id);
    const raw = Array.isArray(submission.input) ? submission.input : [];
    const actual = raw.slice(0, expected.length).map((value) => String(value));
    const matches = expected.reduce((count, id, index) => count + (actual[index] === id ? 1 : 0), 0);
    const total = expected.length;
    const score =
      matches === total ? maxPoints : matches >= total - 1 ? Math.max(1, maxPoints - 1) : matches >= total - 2 ? 1 : 0;
    const note =
      matches === total
        ? 'Идеальная связка рун!'
        : matches >= total - 1
          ? 'Почти получилось — одна руна не на месте.'
          : matches >= 1
            ? 'Связка рассыпалась, но начало верное.'
            : 'Руны перепутались. Новые задания появятся после обновления.';
    return {
      subject,
      taskKey,
      title: task.title,
      score,
      maxScore: maxPoints,
      pointsAwarded: score,
      correctCount: matches,
      totalCount: total,
      note,
      gameDay,
      weekKey,
    };
  }

  if (task.subject === 'potion') {
    const expected = task.recipe.map((ingredient) => ingredient.id);
    const raw = Array.isArray(submission.collected) ? submission.collected : [];
    const actual = raw.slice(0, expected.length).map((value) => String(value));
    const matches = expected.reduce((count, id, index) => count + (actual[index] === id ? 1 : 0), 0);
    const stirred = submission.stirred === true;
    const total = expected.length;
    const score = !stirred
      ? 0
      : matches === total
        ? maxPoints
        : matches >= total - 1
          ? Math.max(1, maxPoints - 1)
          : matches >= 2
            ? 1
            : 0;
    const note = !stirred
      ? 'Зелье не помешали — оно осталось сырым.'
      : matches === total
        ? 'Идеальный отвар!'
        : matches >= total - 1
          ? 'Почти идеальный отвар.'
          : matches >= 2
            ? 'Отвар вышел слабоватым.'
            : 'Котёл дымит — рецепт перепутан.';
    return {
      subject,
      taskKey,
      title: task.title,
      score,
      maxScore: maxPoints,
      pointsAwarded: score,
      correctCount: matches,
      totalCount: total,
      note,
      gameDay,
      weekKey,
    };
  }

  const answers = submission.answers && typeof submission.answers === 'object' ? (submission.answers as Record<string, unknown>) : {};
  const basketByPlant = new Map(content.study.herbology.plants.map((plant) => [plant.id, plant.basket]));
  const correct = task.plants.filter((plant) => answers[plant.id] === basketByPlant.get(plant.id)).length;
  const total = task.plants.length;
  const score = correct === total ? maxPoints : correct >= total - 2 ? Math.max(1, maxPoints - 1) : 0;
  const note =
    correct === total
      ? 'Ни одной ошибки — травы разложены идеально.'
      : correct >= total - 2
        ? 'Почти все травы на месте.'
        : 'Часть трав попала не в свою корзину.';
  return {
    subject,
    taskKey,
    title: task.title,
    score,
    maxScore: maxPoints,
    pointsAwarded: score,
    correctCount: correct,
    totalCount: total,
    note,
    gameDay,
    weekKey,
  };
}
