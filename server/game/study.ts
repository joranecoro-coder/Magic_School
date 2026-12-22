import type {
  AstrologyTask,
  PotionTask,
  SpellTask,
  StudyIngredient,
  StudyResult,
  StudyStar,
  StudySubject,
  StudyTask,
} from '../../shared/types';
import type { AppContent } from '../content';

export const STUDY_SUBJECTS: StudySubject[] = ['spells', 'potion', 'astrology'];

export function studyTaskKey(sessionKey: string, subject: StudySubject): string {
  return `${sessionKey}:${subject}`;
}

export function studySessionKey(subject: StudySubject, lastAttemptId: number, level: number): string {
  return `study2:${subject}:${lastAttemptId}:${level}`;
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

export function studyPointsForLevel(content: AppContent, subject: StudySubject, level: number): number {
  const config = content.study[subject];
  return config.basePoints + config.pointsPerLevel * Math.max(0, level - config.startLength);
}

function buildSpellTask(
  content: AppContent,
  playerId: number,
  sessionKey: string,
  level: number,
  maxPoints: number,
): SpellTask {
  const config = content.study.spells;
  const rng = mulberry32(hashSeed(`${playerId}|${sessionKey}|spells`));
  const sequence = shuffle(config.runes, rng).slice(0, level);
  return {
    subject: 'spells',
    taskKey: studyTaskKey(sessionKey, 'spells'),
    title: 'Связка рун',
    level,
    maxLevel: config.maxLength,
    maxPoints,
    showMs: config.showMs,
    timeLimitSec: config.timeLimitSec,
    runes: config.runes,
    sequence,
  };
}

function buildPotionTask(
  content: AppContent,
  playerId: number,
  sessionKey: string,
  level: number,
  maxPoints: number,
): PotionTask {
  const config = content.study.potion;
  const rng = mulberry32(hashSeed(`${playerId}|${sessionKey}|potion`));
  const recipe = config.recipes[Math.floor(rng() * config.recipes.length)]!;
  const board = shuffle(config.ingredients, rng).slice(0, config.boardSize);
  const recipeIngredients: StudyIngredient[] = [];
  const counts = new Map<string, number>();
  while (recipeIngredients.length < level) {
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
    level,
    maxLevel: config.maxLength,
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
  level: number,
  maxPoints: number,
): AstrologyTask {
  const config = content.study.astrology;
  const rng = mulberry32(hashSeed(`${playerId}|${sessionKey}|astrology|${level}`));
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
  const sequence = shuffle(stars, rng).slice(0, level).map((star) => star.id);
  return {
    subject: 'astrology',
    taskKey: studyTaskKey(sessionKey, 'astrology'),
    title: config.title,
    level,
    maxLevel: config.maxLength,
    maxPoints,
    timeLimitSec: config.baseTimeSec + level * config.secondsPerStar,
    sequenceLength: level,
    maxSequenceLength: config.maxLength,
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
  level: number,
  maxPoints: number,
): StudyTask {
  if (subject === 'spells') return buildSpellTask(content, playerId, sessionKey, level, maxPoints);
  if (subject === 'potion') return buildPotionTask(content, playerId, sessionKey, level, maxPoints);
  return buildAstrologyTask(content, playerId, sessionKey, level, maxPoints);
}

export interface StudyGradeInput {
  content: AppContent;
  subject: StudySubject;
  playerId: number;
  sessionKey: string;
  level: number;
  maxPoints: number;
  elapsedMs: number;
  gameDay: string;
  weekKey: string;
  submission: Record<string, unknown>;
}

export function gradeStudyTask(input: StudyGradeInput): StudyResult {
  const { content, subject, playerId, sessionKey, level, maxPoints, elapsedMs, gameDay, weekKey, submission } = input;
  const task = buildStudyTask(content, subject, playerId, sessionKey, level, maxPoints);
  const elapsed = Math.max(0, Math.floor(Number.isFinite(elapsedMs) ? elapsedMs : maxPoints * 1000));
  let correctCount = 0;
  let totalCount = 0;
  let success = false;
  let note = 'Не получилось завершить задание в срок.';

  if (task.subject === 'spells') {
    const expected = task.sequence.map((rune) => rune.id);
    const raw = Array.isArray(submission.input) ? submission.input.slice(0, expected.length).map(String) : [];
    correctCount = expected.filter((id) => raw.includes(id)).length;
    totalCount = expected.length;
    success = raw.length === expected.length && correctCount === expected.length;
    note = success ? 'Все руны найдены — связка готова!' : 'Нужно выбрать все руны из связки. Порядок не важен.';
  } else if (task.subject === 'potion') {
    const expected = task.recipe.map((ingredient) => ingredient.id);
    const raw = Array.isArray(submission.collected) ? submission.collected.slice(0, expected.length).map(String) : [];
    correctCount = expected.reduce((count, id, index) => count + Number(raw[index] === id), 0);
    totalCount = expected.length + 1;
    success = raw.length === expected.length && correctCount === expected.length && submission.stirred === true;
    if (success) correctCount += 1;
    note = success ? 'Рецепт собран по порядку, зелье готово!' : 'Нужно собрать ингредиенты строго по порядку и помешать зелье.';
  } else {
    const expected = task.sequence;
    const raw = Array.isArray(submission.input) ? submission.input.slice(0, expected.length).map(String) : [];
    correctCount = expected.reduce((count, id, index) => count + Number(raw[index] === id), 0);
    totalCount = expected.length;
    success = raw.length === expected.length && correctCount === expected.length;
    note = success ? 'Созвездие восстановлено! Серия продолжается.' : 'Узор сбился — в следующий раз начнёшь с пяти звёзд.';
  }

  const onTime = Number.isFinite(elapsed) && elapsed >= 0 && elapsed <= task.timeLimitSec * 1000;
  const passed = success && onTime;
  const score = passed ? maxPoints : 0;
  if (success && !onTime) note = 'Время вышло — попробуй ещё раз.';

  const config = content.study[subject];
  const nextLevel = passed
    ? Math.min(config.maxLength, level + 1)
    : subject === 'astrology'
      ? config.startLength
      : level;

  const result: StudyResult = {
    subject,
    taskKey: task.taskKey,
    title: task.title,
    score,
    maxScore: maxPoints,
    pointsAwarded: score,
    correctCount,
    totalCount,
    elapsedMs: elapsed,
    level,
    nextLevel,
    note,
    gameDay,
    weekKey,
  };
  if (subject === 'astrology') {
    result.sequenceLength = level;
    result.nextSequenceLength = nextLevel;
  }
  return result;
}
