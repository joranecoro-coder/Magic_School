import type {
  AstrologyTask,
  CreatureTracksTask,
  PotionTask,
  SpellTask,
  StudyResult,
  StudyStar,
  StudySubject,
  StudyTask,
} from '../../shared/types';
import type { AppContent } from '../content';

export const STUDY_SUBJECTS: StudySubject[] = ['spells', 'potion', 'creatures', 'astrology'];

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

function buildCreatureTracksTask(
  content: AppContent,
  playerId: number,
  sessionKey: string,
  maxPoints: number,
): CreatureTracksTask {
  const config = content.study.creatures;
  const rng = mulberry32(hashSeed(`${playerId}|${sessionKey}|creatures`));
  const targets = shuffle(config.creatures, rng).slice(0, config.creatureCount);
  return {
    subject: 'creatures',
    taskKey: studyTaskKey(sessionKey, 'creatures'),
    title: config.title,
    maxPoints,
    timeLimitSec: config.timeLimitSec,
    rounds: targets.map((target, index) => {
      const decoys = shuffle(config.creatures.filter((creature) => creature.id !== target.id), rng).slice(0, config.optionCount - 1);
      return {
        id: `track-${index + 1}`,
        track: target.track,
        color: target.color,
        options: shuffle([target, ...decoys], rng),
      };
    }),
  };
}

function buildAstrologyTask(
  content: AppContent,
  playerId: number,
  sessionKey: string,
  maxPoints: number,
  sequenceLength: number,
): AstrologyTask {
  const config = content.study.astrology;
  const rng = mulberry32(hashSeed(`${playerId}|${sessionKey}|astrology|${sequenceLength}`));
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
  const sequence = shuffle(stars, rng).slice(0, sequenceLength).map((star) => star.id);
  return {
    subject: 'astrology',
    taskKey: studyTaskKey(sessionKey, 'astrology'),
    title: config.title,
    maxPoints,
    timeLimitSec: config.baseTimeSec + sequenceLength * config.secondsPerStar,
    sequenceLength,
    maxSequenceLength: config.maxSequenceLength,
    showMsPerStar: config.showMsPerStar,
    stars,
    sequence,
  };
}

/** Успешная серия повышает длину только в следующей подряд открывшейся паре. */
export function nextAstrologySequenceLength(
  previousAttempt: { session_key: string; result_json: string } | undefined,
  expectedPreviousSessionKey: string,
  config: AppContent['study']['astrology'],
): number {
  if (!previousAttempt || previousAttempt.session_key !== expectedPreviousSessionKey) {
    return config.initialSequenceLength;
  }
  try {
    const result = JSON.parse(previousAttempt.result_json) as StudyResult;
    if (result.score <= 0 || !result.sequenceLength) return config.initialSequenceLength;
    return Math.min(config.maxSequenceLength, result.sequenceLength + 1);
  } catch {
    return config.initialSequenceLength;
  }
}

/** Публичное задание занятия не раскрывает серверный ключ верного ответа. */
export function buildStudyTask(
  content: AppContent,
  subject: StudySubject,
  playerId: number,
  sessionKey: string,
  maxPoints: number,
  astrologySequenceLength = content.study.astrology.initialSequenceLength,
): StudyTask {
  if (subject === 'spells') return buildSpellTask(content, playerId, sessionKey, maxPoints);
  if (subject === 'potion') return buildPotionTask(content, playerId, sessionKey, maxPoints);
  if (subject === 'creatures') return buildCreatureTracksTask(content, playerId, sessionKey, maxPoints);
  return buildAstrologyTask(content, playerId, sessionKey, maxPoints, astrologySequenceLength);
}

export interface StudyGradeInput {
  content: AppContent;
  subject: StudySubject;
  playerId: number;
  sessionKey: string;
  maxPoints: number;
  minPoints: number;
  elapsedMs: number;
  astrologySequenceLength?: number;
  gameDay: string;
  weekKey: string;
  submission: Record<string, unknown>;
}

function timedStudyScore(success: boolean, elapsedMs: number, timeLimitSec: number, minPoints: number, maxPoints: number): number {
  const limitMs = timeLimitSec * 1000;
  if (!success || !Number.isFinite(elapsedMs) || elapsedMs < 0 || elapsedMs > limitMs) return 0;
  const remainingRatio = Math.max(0, (limitMs - elapsedMs) / limitMs);
  return Math.min(maxPoints, minPoints + Math.floor((maxPoints - minPoints) * remainingRatio));
}

/**
 * Conditions are rebuilt from the same seed on the server. Successful timed
 * runs score 5–10 by speed; any wrong/incomplete/late run scores zero.
 */
export function gradeStudyTask(input: StudyGradeInput): StudyResult {
  const {
    content,
    subject,
    playerId,
    sessionKey,
    maxPoints,
    minPoints,
    elapsedMs,
    astrologySequenceLength,
    gameDay,
    weekKey,
    submission,
  } = input;
  const task = buildStudyTask(content, subject, playerId, sessionKey, maxPoints, astrologySequenceLength);
  const elapsed = Math.max(0, Math.floor(elapsedMs));
  let correctCount = 0;
  let totalCount = 0;
  let success = false;
  let note = 'Не получилось завершить задание в срок.';
  let sequenceLength: number | undefined;

  if (task.subject === 'spells') {
    const expected = task.sequence.map((rune) => rune.id);
    const raw = Array.isArray(submission.input) ? submission.input : [];
    const actual = raw.slice(0, expected.length).map(String);
    correctCount = expected.reduce((count, id, index) => count + Number(actual[index] === id), 0);
    totalCount = expected.length;
    success = correctCount === totalCount;
    note = success ? 'Идеальная связка рун!' : 'Связка рун нарушена — очки начисляются за точный ответ.';
  } else if (task.subject === 'potion') {
    const expected = task.recipe.map((ingredient) => ingredient.id);
    const raw = Array.isArray(submission.collected) ? submission.collected : [];
    const actual = raw.slice(0, expected.length).map(String);
    correctCount = expected.reduce((count, id, index) => count + Number(actual[index] === id), 0);
    totalCount = expected.length + 1;
    success = correctCount === expected.length && submission.stirred === true;
    if (success) correctCount += 1;
    note = success ? 'Рецепт точный, зелье сварено!' : 'Для очков нужно точно собрать рецепт и помешать зелье.';
  } else if (task.subject === 'creatures') {
    const answers = submission.answers && typeof submission.answers === 'object' ? (submission.answers as Record<string, unknown>) : {};
    const creatureByTrack = new Map(content.study.creatures.creatures.map((creature) => [creature.track, creature.id]));
    correctCount = task.rounds.filter((round) => answers[round.id] === creatureByTrack.get(round.track)).length;
    totalCount = task.rounds.length;
    success = correctCount === totalCount;
    note = success
      ? 'Все отпечатки опознаны — отличный следопыт!'
      : 'Нужно сопоставить каждый след с правильным существом.';
  } else {
    const raw = Array.isArray(submission.input) ? submission.input : [];
    const actual = raw.slice(0, task.sequenceLength).map(String);
    correctCount = task.sequence.reduce((count, id, index) => count + Number(actual[index] === id), 0);
    totalCount = task.sequenceLength;
    success = correctCount === totalCount;
    sequenceLength = task.sequenceLength;
    note = success ? 'Созвездие восстановлено! Серия продолжается.' : 'Узор сбился — в следующий раз начнёшь с пяти звёзд.';
  }

  const onTime = Number.isFinite(elapsed) && elapsed <= task.timeLimitSec * 1000;
  const score =
    task.subject === 'astrology'
      ? success && onTime
        ? task.sequenceLength
        : 0
      : timedStudyScore(success, elapsed, task.timeLimitSec, minPoints, maxPoints);
  if (score === 0 && success) {
    success = false;
    note = 'Время вышло — в следующий раз серия начнётся с пяти звёзд.';
  } else if (score > 0) {
    note = `${note} Время: ${(elapsed / 1000).toFixed(1)} с.`;
  }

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
    ...(sequenceLength !== undefined && {
      sequenceLength,
      nextSequenceLength:
        score > 0
          ? Math.min(content.study.astrology.maxSequenceLength, sequenceLength + 1)
          : content.study.astrology.initialSequenceLength,
    }),
    note,
    gameDay,
    weekKey,
  };
}
