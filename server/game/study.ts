import type {
  AstrologyTask,
  PotionTask,
  StudyIngredient,
  StudyResult,
  StudyStar,
  StudySubject,
  StudyTask,
} from '../../shared/types';
import type { AppContent } from '../content';

export const STUDY_SUBJECTS: StudySubject[] = ['potion', 'astrology'];

export function studyTaskKey(sessionKey: string, subject: StudySubject): string {
  return `${sessionKey}:${subject}`;
}

export function studySessionKey(subject: StudySubject, lastAttemptId: number): string {
  return `study2:${subject}:${lastAttemptId}`;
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

function buildPotionTask(
  content: AppContent,
  playerId: number,
  sessionKey: string,
  maxPoints: number,
): PotionTask {
  const config = content.study.potion;
  const rng = mulberry32(hashSeed(`${playerId}|${sessionKey}|potion`));
  const recipe = config.recipes[Math.floor(rng() * config.recipes.length)]!;
  const board = shuffle(config.ingredients, rng).slice(0, config.boardSize);
  const recipeIngredients: StudyIngredient[] = [];
  const counts = new Map<string, number>();
  while (recipeIngredients.length < config.recipeLength) {
    const candidates = board.filter((ingredient) => (counts.get(ingredient.id) ?? 0) < 2);
    if (candidates.length === 0) break;
    const picked = candidates[Math.floor(rng() * candidates.length)]!;
    recipeIngredients.push(picked);
    counts.set(picked.id, (counts.get(picked.id) ?? 0) + 1);
  }
  return {
    subject: 'potion',
    taskKey: studyTaskKey(sessionKey, 'potion'),
    title: recipe.name,
    maxPoints,
    timeLimitSec: config.collectSec + config.stirSec,
    showMs: config.showMs,
    collectSec: config.collectSec,
    stirSec: config.stirSec,
    recipeName: recipe.name,
    recipeDescription: recipe.description,
    recipe: recipeIngredients,
    board,
  };
}

function buildAstrologyTask(
  content: AppContent,
  playerId: number,
  sessionKey: string,
  maxPoints: number,
): AstrologyTask {
  const config = content.study.astrology;
  const rng = mulberry32(hashSeed(`${playerId}|${sessionKey}|astrology`));
  const stars: StudyStar[] = Array.from({ length: config.starCount }, (_, index) => {
    const column = index % 5;
    const row = Math.floor(index / 5);
    return {
      id: `star-${index + 1}`,
      x: 10 + column * 20 + Math.round((rng() - 0.5) * 8),
      y: 12 + row * 25 + Math.round((rng() - 0.5) * 8),
      size: 15 + Math.floor(rng() * 12),
    };
  });
  const sequence = shuffle(stars, rng)
    .slice(0, config.sequenceLength)
    .map((star) => star.id);
  return {
    subject: 'astrology',
    taskKey: studyTaskKey(sessionKey, 'astrology'),
    title: 'Звёздный узор',
    maxPoints,
    timeLimitSec: config.baseTimeSec + config.sequenceLength * config.secondsPerStar,
    showMsPerStar: config.showMsPerStar,
    stars,
    sequence,
  };
}

/** Публичное задание занятия не раскрывает серверный ключ верного ответа. */
export function buildStudyTask(
  content: AppContent,
  subject: StudySubject,
  playerId: number,
  sessionKey: string,
): StudyTask {
  const maxPoints = content.config.studyRewardPoints;
  if (subject === 'potion') return buildPotionTask(content, playerId, sessionKey, maxPoints);
  return buildAstrologyTask(content, playerId, sessionKey, maxPoints);
}

export interface StudyGradeInput {
  content: AppContent;
  subject: StudySubject;
  playerId: number;
  sessionKey: string;
  elapsedMs: number;
  gameDay: string;
  weekKey: string;
  submission: Record<string, unknown>;
}

export function gradeStudyTask(input: StudyGradeInput): StudyResult {
  const { content, subject, playerId, sessionKey, elapsedMs, gameDay, weekKey, submission } = input;
  const task = buildStudyTask(content, subject, playerId, sessionKey);
  const maxPoints = task.maxPoints;
  const elapsed = Math.max(0, Math.floor(Number.isFinite(elapsedMs) ? elapsedMs : maxPoints * 1000));
  let correctCount = 0;
  let totalCount = 0;
  let fullSuccess = false;
  let partialSuccess = false;
  let successNote = '';
  let partialNote = '';
  let failNote = '';

  if (task.subject === 'potion') {
    const expected = task.recipe.map((ingredient) => ingredient.id);
    const raw = Array.isArray(submission.collected) ? submission.collected.slice(0, expected.length).map(String) : [];
    const recipeMatches = expected.reduce((count, id, index) => count + Number(raw[index] === id), 0);
    const stirred = submission.stirred === true;
    correctCount = recipeMatches + Number(stirred);
    totalCount = expected.length + 1;
    fullSuccess = raw.length === expected.length && recipeMatches === expected.length && stirred;
    const recipeRatio = expected.length > 0 ? recipeMatches / expected.length : 0;
    // Частичный зачёт: больше половины рецепта верно, но задание не завершено полностью.
    partialSuccess = !fullSuccess && recipeRatio > 0.5;
    successNote = 'Рецепт собран по порядку, зелье готово!';
    partialNote =
      recipeMatches === expected.length
        ? 'Рецепт верный, но зелье не помешано — начислено 50% награды.'
        : 'Больше половины рецепта верно — начислено 50% награды.';
    failNote = 'Нужно собрать ингредиенты строго по порядку и помешать зелье.';
  } else {
    const expected = task.sequence;
    const raw = Array.isArray(submission.input) ? submission.input.slice(0, expected.length).map(String) : [];
    correctCount = expected.reduce((count, id, index) => count + Number(raw[index] === id), 0);
    totalCount = expected.length;
    fullSuccess = raw.length === expected.length && correctCount === expected.length;
    const patternRatio = expected.length > 0 ? correctCount / expected.length : 0;
    // Частичный зачёт: больше половины созвездия верно, но не все звёзды.
    partialSuccess = !fullSuccess && patternRatio > 0.5;
    successNote = 'Созвездие восстановлено!';
    partialNote = 'Больше половины созвездия верно — начислено 50% награды.';
    failNote = 'Узор сбился — в следующий раз попробуй ещё раз.';
  }

  const onTime = Number.isFinite(elapsed) && elapsed >= 0 && elapsed <= task.timeLimitSec * 1000;
  const passed = fullSuccess && onTime;
  const partial = !passed && partialSuccess && onTime;
  const score = passed ? maxPoints : partial ? Math.round(maxPoints * 0.5) : 0;
  const note = !onTime
    ? 'Время вышло — попробуй ещё раз.'
    : passed
      ? successNote
      : partial
        ? partialNote
        : failNote;

  return {
    subject,
    taskKey: task.taskKey,
    title: task.title,
    score,
    maxScore: maxPoints,
    pointsAwarded: score,
    correctCount,
    totalCount,
    elapsedMs: elapsed,
    note,
    gameDay,
    weekKey,
  };
}
