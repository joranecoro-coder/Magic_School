import type {
  AstrologyTask,
  PotionTask,
  SpellsTask,
  StudyIngredient,
  StudyResult,
  StudyStar,
  StudySubject,
  StudyTask,
} from '../../shared/types';
import { MAX_STUDY_ATTEMPTS, studyAttemptReward } from '../../shared/constants';
import type { AppContent } from '../content';
import { gradeSpellStroke, sampleSpellPath, type SpellPoint } from './spells';

/** Запас после сбора на нажатие «Перемешать» и анимацию котла (1.4 с). */
const POTION_STIR_GRACE_SEC = 6;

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
    timeLimitSec: config.collectSec + POTION_STIR_GRACE_SEC,
    showMs: config.showMs,
    collectSec: config.collectSec,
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

function buildSpellsTask(
  content: AppContent,
  playerId: number,
  sessionKey: string,
  maxPoints: number,
): SpellsTask {
  const config = content.study.spells;
  const rng = mulberry32(hashSeed(`${playerId}|${sessionKey}|spells`));
  const figure = config.figures[Math.floor(rng() * config.figures.length)]!;
  const start = sampleSpellPath(figure.path).points[0]!;
  return {
    subject: 'spells',
    taskKey: studyTaskKey(sessionKey, 'spells'),
    title: 'Магический росчерк',
    maxPoints,
    timeLimitSec: config.traceSec,
    showMs: config.showMs,
    traceSec: config.traceSec,
    figureId: figure.id,
    figureName: figure.name,
    figurePath: figure.path,
    figureStart: [start[0], start[1]],
  };
}

export function buildStudyTask(
  content: AppContent,
  subject: StudySubject,
  playerId: number,
  sessionKey: string,
): StudyTask {
  const maxPoints = content.config.studyRewardPoints;
  if (subject === 'potion') return buildPotionTask(content, playerId, sessionKey, maxPoints);
  if (subject === 'astrology') return buildAstrologyTask(content, playerId, sessionKey, maxPoints);
  return buildSpellsTask(content, playerId, sessionKey, maxPoints);
}

export interface StudyGradeInput {
  content: AppContent;
  subject: StudySubject;
  playerId: number;
  sessionKey: string;
  elapsedMs: number;
  attemptNumber?: number;
  gameDay: string;
  weekKey: string;
  submission: Record<string, unknown>;
}

export function gradeStudyTask(input: StudyGradeInput): StudyResult {
  const { content, subject, playerId, sessionKey, elapsedMs, gameDay, weekKey, submission } = input;
  const attemptNumber = Math.min(MAX_STUDY_ATTEMPTS, Math.max(1, input.attemptNumber ?? 1));
  const task = buildStudyTask(content, subject, playerId, sessionKey);
  const maxPoints = task.maxPoints;
  const elapsed = Math.max(0, Math.floor(Number.isFinite(elapsedMs) ? elapsedMs : maxPoints * 1000));
  let correctCount = 0;
  let totalCount = 0;
  let fullSuccess = false;
  let successNote = '';
  let failNote = '';

  if (task.subject === 'potion') {
    const expected = task.recipe.map((ingredient) => ingredient.id);
    const raw = Array.isArray(submission.collected) ? submission.collected.slice(0, expected.length).map(String) : [];
    const recipeMatches = expected.reduce((count, id, index) => count + Number(raw[index] === id), 0);
    const stirred = submission.stirred === true;
    correctCount = recipeMatches + Number(stirred);
    totalCount = expected.length + 1;
    fullSuccess = raw.length === expected.length && recipeMatches === expected.length && stirred;
    successNote = 'Рецепт собран по порядку, зелье готово!';
    failNote = recipeMatches > expected.length / 2
      ? 'Почти получилось, но для очков нужно собрать и помешать зелье полностью.'
      : 'Нужно собрать ингредиенты строго по порядку и помешать зелье.';
  } else if (task.subject === 'astrology') {
    const expected = task.sequence;
    const raw = Array.isArray(submission.input) ? submission.input.slice(0, expected.length).map(String) : [];
    correctCount = expected.reduce((count, id, index) => count + Number(raw[index] === id), 0);
    totalCount = expected.length;
    fullSuccess = raw.length === expected.length && correctCount === expected.length;
    successNote = 'Созвездие восстановлено!';
    failNote = correctCount > expected.length / 2
      ? 'Почти получилось, но для очков нужно восстановить всё созвездие.'
      : 'Узор сбился — попробуй ещё раз.';
  } else {
    const stroke: SpellPoint[] = [];
    if (Array.isArray(submission.stroke)) {
      for (const point of submission.stroke.slice(0, 4000)) {
        if (!Array.isArray(point) || point.length < 2) continue;
        const x = Number(point[0]);
        const y = Number(point[1]);
        if (Number.isFinite(x) && Number.isFinite(y)) stroke.push([x, y]);
      }
    }
    const config = content.study.spells;
    const grade = gradeSpellStroke(task.figurePath, stroke, {
      tolerance: config.tolerance,
      minCoverage: config.minCoverage,
      maxStrayRatio: config.maxStrayRatio,
    });
    correctCount = Math.round(grade.accuracy * 100);
    totalCount = 100;
    fullSuccess = grade.passed;
    successNote = 'Фигура повторена — заклинание сработало!';
    if (grade.reason === 'start') failNote = 'Росчерк начался не с золотой точки — попробуй ещё раз.';
    else if (grade.reason === 'incomplete') failNote = 'Фигура не завершена — проведи линию до конца.';
    else if (grade.reason === 'stray') failNote = 'Линия ушла в сторону от фигуры — попробуй ещё раз.';
    else failNote = 'Линия не совпала с фигурой — попробуй ещё раз.';
  }

  const onTime = Number.isFinite(elapsed) && elapsed >= 0 && elapsed <= task.timeLimitSec * 1000;
  const passed = fullSuccess && onTime;
  const score = passed ? studyAttemptReward(maxPoints, attemptNumber) : 0;
  const note = !onTime
    ? 'Время вышло — попробуй ещё раз.'
    : passed
      ? successNote
      : failNote;

  return {
    subject,
    taskKey: task.taskKey,
    title: task.title,
    score,
    maxScore: maxPoints,
    pointsAwarded: score,
    attemptNumber,
    attemptsRemaining: passed ? 0 : MAX_STUDY_ATTEMPTS - attemptNumber,
    correctCount,
    totalCount,
    elapsedMs: elapsed,
    note,
    gameDay,
    weekKey,
  };
}
