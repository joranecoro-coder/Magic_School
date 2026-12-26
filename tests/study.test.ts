import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, type CreateAppOptions } from '../server/app';
import type { AppContext } from '../server/context';

import { buildStudyTask } from '../server/game/study';
import { sampleSpellPath, type SpellPoint } from '../server/game/spells';
import { seededOptionOrder } from '../server/game/quiz-order';
import type {
  AstrologyTask,
  DailyTasksResponse,
  HomeResponse,
  HouseCupResponse,
  MeResponse,
  PotionTask,
  PublicQuiz,
  SortingResultResponse,
  SpellsTask,
  StudyResponse,
  StudyResult,
  StudySubject,
} from '../shared/types';

let active: FastifyInstance | null = null;

afterEach(async () => {
  if (active) {
    await active.close();
    active = null;
  }
});

async function makeApp(overrides: Partial<CreateAppOptions> = {}) {
  let now = new Date('2026-12-14T09:00:00Z');
  const created = await createApp({
    dbPath: ':memory:',
    demoMode: true,
    demoSeed: false,
    botToken: '',
    webhookSecret: '',
    appUrl: 'http://localhost:5173',
    serveStatic: false,
    logger: false,
    clock: () => now,
    rng: () => 0.3,
    ...overrides,
  });
  active = created.app;
  const get = async <T>(url: string, user = 'tester') => {
    const res = await created.app.inject({ method: 'GET', url, headers: { 'x-demo-user': user } });
    return { status: res.statusCode, body: res.json() as T };
  };
  const post = async <T>(url: string, payload?: unknown, user = 'tester') => {
    const res = await created.app.inject({ method: 'POST', url, headers: { 'x-demo-user': user }, payload: payload as never });
    return { status: res.statusCode, body: res.json() as T };
  };
  return {
    app: created.app,
    ctx: created.ctx as AppContext,
    getNow: () => now,
    setNow: (date: Date) => {
      now = date;
    },
    get,
    post,
  };
}

type StudyTestApp = Awaited<ReturnType<typeof makeApp>>;

/** Сервер требует start перед submit и считает время сам; сдвигаем часы на 1 секунду. */
async function startStudy(t: StudyTestApp, subject: StudySubject, taskKey: string, user = 'tester') {
  const startedAt = t.getNow();
  const started = await t.post<{ startedAt: string }>(`/api/study/${subject}/start`, { taskKey }, user);
  expect(started.status).toBe(200);
  expect(started.body.startedAt).toBe(startedAt.toISOString());
  t.setNow(new Date(startedAt.getTime() + 1000));
}

function spellStroke(task: SpellsTask): SpellPoint[] {
  return sampleSpellPath(task.figurePath).points;
}

function answerAll(
  quiz: { key?: string; questions: { id: string; options: string[] }[] },
  optionIndex = 0,
): Record<string, number> {
  return Object.fromEntries(
    quiz.questions.map((q) => {
      const order = seededOptionOrder(q.options.length, quiz.key ?? 'onboarding', q.id);
      return [q.id, Math.max(0, order.indexOf(optionIndex))];
    }),
  );
}

async function completeOnboarding(t: Awaited<ReturnType<typeof makeApp>>, user = 'tester'): Promise<MeResponse> {
  const post = <T>(url: string, payload?: unknown) => t.post<T>(url, payload, user);
  const get = <T>(url: string) => t.get<T>(url, user);
  await post('/api/onboarding/letter/read');
  const wand = await get<{ quiz: PublicQuiz }>('/api/onboarding/wand');
  await post('/api/onboarding/wand/submit', { answers: answerAll(wand.body.quiz, 0) });
  await post('/api/onboarding/wand/confirm');
  const sorting = await get<{ quiz: PublicQuiz }>('/api/onboarding/sorting');
  const sortingResult = await post<SortingResultResponse>('/api/onboarding/sorting/submit', {
    answers: answerAll(sorting.body.quiz, 0),
  });
  await post('/api/onboarding/sorting/confirm');
  const portraitByHouse: Record<string, string> = {
    vspolokh: 'portrait-a1',
    korney: 'portrait-t1',
    zerkala: 'portrait-s1',
    tumana: 'portrait-m1',
  };
  const chosen = await post<MeResponse>('/api/character', {
    characterId: portraitByHouse[sortingResult.body.house.slug],
  });
  expect(chosen.status).toBe(200);
  expect(chosen.body.player.stage).toBe('ready');
  return chosen.body;
}

describe('ежедневные задания и занятия', () => {
  it('GET /api/daily-tasks отдаёт 3 задания с кулдауном, тремя попытками и таймингами', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const tasks = await t.get<DailyTasksResponse>('/api/daily-tasks');
    expect(tasks.status).toBe(200);
    expect(tasks.body.cooldownHours).toBe(12);
    expect(tasks.body.basePoints).toBe(100);
    expect(tasks.body.multiplier).toBe(1);
    expect(tasks.body.tasks.map((task) => task.id)).toEqual(['potion', 'astrology', 'spells']);
    expect(tasks.body.tasks.every((task) => task.status === 'available')).toBe(true);
    expect(tasks.body.tasks.every((task) => task.attemptNumber === 1 && task.attemptsRemaining === 3)).toBe(true);

    const study = await t.get<StudyResponse>('/api/study');
    expect(study.status).toBe(200);
    expect(study.body.cooldownHours).toBe(12);
    expect(study.body.rewardPoints).toBe(100);
    expect(study.body.subjects.map((s) => s.subject)).toEqual(['potion', 'astrology', 'spells']);
    const potion = study.body.subjects[0]!.task as PotionTask;
    expect(potion.recipe).toHaveLength(4);
    expect(potion.board).toHaveLength(8);
    expect(potion.showMs).toBe(10_000);
    expect(potion.collectSec).toBe(10);
    // 10 секунд на сбор + 6 секунд на кнопку «Перемешать» и анимацию котла.
    expect(potion.timeLimitSec).toBe(16);
    const astrology = study.body.subjects[1]!.task as AstrologyTask;
    expect(astrology.sequence).toHaveLength(5);
    expect(astrology.stars).toHaveLength(20);
    expect(astrology.showMsPerStar).toBe(675);
    const spells = study.body.subjects[2]!.task as SpellsTask;
    expect(spells.figureId).toBeTruthy();
    expect(spells.figureName).toBeTruthy();
    expect(spells.figurePath).toMatch(/^M /);
    expect(spells.figureStart).toHaveLength(2);
    expect(spells.showMs).toBe(3000);
    expect(spells.traceSec).toBe(12);
    expect(spells.timeLimitSec).toBe(12);
    expect(spells.subject).toBe('spells');
  });

  it('полное прохождение с первой попытки даёт 100 очков без пыли и кулдаун 12 часов', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const study = (await t.get<StudyResponse>('/api/study')).body;
    const potion = study.subjects[0]!.task as PotionTask;
    const astrology = study.subjects[1]!.task as AstrologyTask;
    const spells = study.subjects[2]!.task as SpellsTask;

    // Старт в 08:59:59, отправка в 09:00:00 — серверное время ровно 1 секунда.
    t.setNow(new Date('2026-12-14T08:59:59Z'));
    await startStudy(t, 'potion', potion.taskKey);
    const potionResult = await t.post<StudyResult>('/api/study/potion/submit', {
      taskKey: potion.taskKey,
      collected: potion.recipe.map((ingredient) => ingredient.id),
      stirred: true,
      elapsedMs: 0,
    });
    expect(potionResult.status).toBe(200);
    expect(potionResult.body).toMatchObject({
      subject: 'potion',
      score: 100,
      maxScore: 100,
      pointsAwarded: 100,
      coefficient: 1,
      personalPointsAwarded: 100,
      attemptNumber: 1,
      attemptsRemaining: 0,
      nextAvailableAt: '2026-12-14T21:00:00.000Z',
    });

    const repeat = await t.post<{ error: { code: string } }>('/api/study/potion/submit', {
      taskKey: potion.taskKey,
      collected: potion.recipe.map((ingredient) => ingredient.id),
      stirred: true,
      elapsedMs: 0,
    });
    expect(repeat.status).toBe(409);
    expect(repeat.body.error.code).toBe('STUDY_COOLDOWN');

    await startStudy(t, 'astrology', astrology.taskKey);
    const astrologyResult = await t.post<StudyResult>('/api/study/astrology/submit', {
      taskKey: astrology.taskKey,
      input: astrology.sequence,
      elapsedMs: 0,
    });
    expect(astrologyResult.status).toBe(200);
    expect(astrologyResult.body).toMatchObject({ score: 100, pointsAwarded: 100, attemptNumber: 1, attemptsRemaining: 0 });

    await startStudy(t, 'spells', spells.taskKey);
    const spellsResult = await t.post<StudyResult>('/api/study/spells/submit', {
      taskKey: spells.taskKey,
      stroke: spellStroke(spells),
      elapsedMs: 0,
    });
    expect(spellsResult.status).toBe(200);
    expect(spellsResult.body).toMatchObject({
      subject: 'spells',
      score: 100,
      maxScore: 100,
      pointsAwarded: 100,
      attemptNumber: 1,
      attemptsRemaining: 0,
      bonusChest: { chestId: 'travel', name: 'Дорожный сундук' },
    });
    expect(potionResult.body.bonusChest).toBeUndefined();
    expect(astrologyResult.body.bonusChest).toBeUndefined();
    expect(spellsResult.body.note).toContain('Фигура повторена');

    const me = await t.get<MeResponse>('/api/me');
    expect(me.body.player.dust).toBe(0);
    expect((await t.get<HomeResponse>('/api/home')).body.unopenedChestsCount).toBe(2);
    const cup = await t.get<HouseCupResponse>('/api/house-cup');
    const ownHouse = cup.body.houses.find((row) => row.isPlayerHouse)!;
    expect(ownHouse.totalPoints).toBe(300);
    expect(cup.body.player.weeklyPoints).toBe(300);
    expect(cup.body.player.personalWeeklyPoints).toBe(300);

    const tasks = await t.get<DailyTasksResponse>('/api/daily-tasks');
    expect(tasks.body.tasks.find((task) => task.id === 'potion')?.status).toBe('cooldown');
    expect(tasks.body.tasks.find((task) => task.id === 'potion')?.result?.pointsAwarded).toBe(100);
    expect(tasks.body.tasks.find((task) => task.id === 'spells')?.result?.pointsAwarded).toBe(100);

    t.setNow(new Date('2026-12-14T20:59:59Z'));
    expect((await t.get<StudyResponse>('/api/study')).body.subjects.every((s) => s.status === 'cooldown')).toBe(true);
    t.setNow(new Date('2026-12-14T21:00:00Z'));
    const partialUnlock = await t.get<StudyResponse>('/api/study');
    expect(partialUnlock.body.subjects.map((s) => s.status)).toEqual(['available', 'cooldown', 'cooldown']);
    t.setNow(new Date('2026-12-14T21:00:01Z'));
    const moreUnlock = await t.get<StudyResponse>('/api/study');
    expect(moreUnlock.body.subjects.map((s) => s.status)).toEqual(['available', 'available', 'cooldown']);
    t.setNow(new Date('2026-12-14T21:00:02Z'));
    const next = await t.get<StudyResponse>('/api/study');
    expect(next.body.subjects.every((s) => s.status === 'available')).toBe(true);
  });

  it('ошибка в занятии не даёт очков и оставляет две попытки', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const study = (await t.get<StudyResponse>('/api/study')).body;
    const potion = study.subjects[0]!.task as PotionTask;
    const wrong = potion.recipe.map(
      (ingredient) => potion.board.find((entry) => entry.id !== ingredient.id)!.id,
    );
    await startStudy(t, 'potion', potion.taskKey);
    const result = await t.post<StudyResult>('/api/study/potion/submit', {
      taskKey: potion.taskKey,
      collected: wrong,
      stirred: true,
      elapsedMs: 1000,
    });
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ score: 0, pointsAwarded: 0, attemptNumber: 1, attemptsRemaining: 2 });
    expect(result.body.nextAvailableAt).toBeUndefined();
    const afterFailure = await t.get<StudyResponse>('/api/study');
    expect(afterFailure.body.subjects[0]).toMatchObject({ status: 'available', attemptNumber: 2, attemptsRemaining: 2 });
    expect((afterFailure.body.subjects[0]!.task as PotionTask).taskKey).toBe(potion.taskKey);
    const me = await t.get<MeResponse>('/api/me');
    expect(me.body.player.dust).toBe(0);
  });

  it('полное прохождение со второй попытки даёт 75 очков, с третьей — 50', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const initial = (await t.get<StudyResponse>('/api/study')).body;
    const potion = initial.subjects[0]!.task as PotionTask;
    const astrology = initial.subjects[1]!.task as AstrologyTask;
    const spells = initial.subjects[2]!.task as SpellsTask;
    const wrongPotion = potion.recipe.map(
      (ingredient) => potion.board.find((entry) => entry.id !== ingredient.id)!.id,
    );

    await startStudy(t, 'potion', potion.taskKey);
    const potionMiss1 = await t.post<StudyResult>('/api/study/potion/submit', {
      taskKey: potion.taskKey,
      collected: wrongPotion,
      stirred: true,
      elapsedMs: 1000,
    });
    expect(potionMiss1.body).toMatchObject({ attemptNumber: 1, attemptsRemaining: 2, pointsAwarded: 0 });

    const retryPotion = (await t.get<StudyResponse>('/api/study')).body.subjects[0]!;
    expect(retryPotion.attemptNumber).toBe(2);
    expect((retryPotion.task as PotionTask).taskKey).toBe(potion.taskKey);
    expect((retryPotion.task as PotionTask).recipe).toEqual(potion.recipe);
    expect((retryPotion.task as PotionTask).board).toEqual(potion.board);
    await startStudy(t, 'potion', potion.taskKey);
    const potionMiss2 = await t.post<StudyResult>('/api/study/potion/submit', {
      taskKey: potion.taskKey,
      collected: wrongPotion,
      stirred: true,
      elapsedMs: 1000,
    });
    expect(potionMiss2.body).toMatchObject({ attemptNumber: 2, attemptsRemaining: 1, pointsAwarded: 0 });

    const retryPotion3 = (await t.get<StudyResponse>('/api/study')).body.subjects[0]!;
    expect(retryPotion3.attemptNumber).toBe(3);
    await startStudy(t, 'potion', potion.taskKey);
    const potionPass3 = await t.post<StudyResult>('/api/study/potion/submit', {
      taskKey: potion.taskKey,
      collected: potion.recipe.map((ingredient) => ingredient.id),
      stirred: true,
      elapsedMs: 1000,
    });
    expect(potionPass3.body).toMatchObject({ score: 50, pointsAwarded: 50, attemptNumber: 3, attemptsRemaining: 0 });

    const wrongStar = astrology.stars.find((star) => star.id !== astrology.sequence[0])!.id;
    await startStudy(t, 'astrology', astrology.taskKey);
    const astrologyMiss = await t.post<StudyResult>('/api/study/astrology/submit', {
      taskKey: astrology.taskKey,
      input: [wrongStar, ...astrology.sequence.slice(1)],
      elapsedMs: 1000,
    });
    expect(astrologyMiss.body).toMatchObject({ attemptNumber: 1, attemptsRemaining: 2, pointsAwarded: 0 });

    const retryAstrology = (await t.get<StudyResponse>('/api/study')).body.subjects[1]!;
    expect(retryAstrology.attemptNumber).toBe(2);
    expect((retryAstrology.task as AstrologyTask).sequence).toEqual(astrology.sequence);
    expect((retryAstrology.task as AstrologyTask).stars).toEqual(astrology.stars);
    await startStudy(t, 'astrology', astrology.taskKey);
    const astrologyPass2 = await t.post<StudyResult>('/api/study/astrology/submit', {
      taskKey: astrology.taskKey,
      input: astrology.sequence,
      elapsedMs: 1000,
    });
    expect(astrologyPass2.body).toMatchObject({ score: 75, pointsAwarded: 75, attemptNumber: 2, attemptsRemaining: 0 });

    const points = spellStroke(spells);
    await startStudy(t, 'spells', spells.taskKey);
    const spellsMiss = await t.post<StudyResult>('/api/study/spells/submit', {
      taskKey: spells.taskKey,
      stroke: points.slice(0, Math.ceil(points.length / 2)),
      elapsedMs: 1000,
    });
    expect(spellsMiss.body).toMatchObject({ attemptNumber: 1, attemptsRemaining: 2, pointsAwarded: 0 });

    const retrySpells = (await t.get<StudyResponse>('/api/study')).body.subjects[2]!;
    expect(retrySpells.attemptNumber).toBe(2);
    expect((retrySpells.task as SpellsTask).figureId).toBe(spells.figureId);
    expect((retrySpells.task as SpellsTask).figurePath).toBe(spells.figurePath);
    expect((retrySpells.task as SpellsTask).figureStart).toEqual(spells.figureStart);
    await startStudy(t, 'spells', spells.taskKey);
    const spellsPass2 = await t.post<StudyResult>('/api/study/spells/submit', {
      taskKey: spells.taskKey,
      stroke: spellStroke(spells),
      elapsedMs: 1000,
    });
    expect(spellsPass2.body).toMatchObject({ score: 75, pointsAwarded: 75, attemptNumber: 2, attemptsRemaining: 0 });

    const cup = await t.get<HouseCupResponse>('/api/house-cup');
    expect(cup.body.player.weeklyPoints).toBe(200);
    const me = await t.get<MeResponse>('/api/me');
    expect(me.body.player.dust).toBe(0);
  });

  it('после трёх неудачных попыток задание уходит на кулдаун', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const task = (await t.get<StudyResponse>('/api/study')).body.subjects[0]!.task as PotionTask;
    const wrong = task.recipe.map((ingredient) => task.board.find((entry) => entry.id !== ingredient.id)!.id);

    for (let attemptNumber = 1; attemptNumber <= 3; attemptNumber += 1) {
      const state = (await t.get<StudyResponse>('/api/study')).body.subjects[0]!;
      expect(state.status).toBe('available');
      expect(state.attemptNumber).toBe(attemptNumber);
      expect((state.task as PotionTask).taskKey).toBe(task.taskKey);
      await startStudy(t, 'potion', task.taskKey);
      const result = await t.post<StudyResult>('/api/study/potion/submit', {
        taskKey: task.taskKey,
        collected: wrong,
        stirred: true,
        elapsedMs: 1000,
      });
      expect(result.body).toMatchObject({
        attemptNumber,
        attemptsRemaining: 3 - attemptNumber,
        pointsAwarded: 0,
      });
    }

    const locked = (await t.get<StudyResponse>('/api/study')).body.subjects[0]!;
    expect(locked.status).toBe('cooldown');
    expect(locked.attemptsRemaining).toBe(0);
    expect(locked.nextAvailableAt).toBeDefined();
  });

  it('просроченное зельеварение не засчитывается и расходует попытку', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const potion = (await t.get<StudyResponse>('/api/study')).body.subjects[0]!.task as PotionTask;
    await startStudy(t, 'potion', potion.taskKey);
    t.setNow(new Date(t.getNow().getTime() + potion.timeLimitSec * 1000));
    const result = await t.post<StudyResult>('/api/study/potion/submit', {
      taskKey: potion.taskKey,
      collected: potion.recipe.map((ingredient) => ingredient.id),
      stirred: true,
      elapsedMs: potion.timeLimitSec * 1000,
    });
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({
      score: 0,
      pointsAwarded: 0,
      attemptNumber: 1,
      attemptsRemaining: 2,
    });
    expect(result.body.note).toContain('Время вышло');
  });

  it('повторный старт не сбрасывает таймер задания', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const potion = (await t.get<StudyResponse>('/api/study')).body.subjects[0]!.task as PotionTask;
    const startAt = new Date('2026-12-14T09:00:00Z');
    t.setNow(startAt);

    const first = await t.post<{ startedAt: string; remainingMs: number }>('/api/study/potion/start', {
      taskKey: potion.taskKey,
    });
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ startedAt: startAt.toISOString(), remainingMs: 16_000 });

    t.setNow(new Date(startAt.getTime() + 5_000));
    const second = await t.post<{ startedAt: string; remainingMs: number }>('/api/study/potion/start', {
      taskKey: potion.taskKey,
    });
    expect(second.status).toBe(200);
    expect(second.body).toMatchObject({ startedAt: startAt.toISOString(), remainingMs: 11_000 });

    t.setNow(new Date(startAt.getTime() + 16_000));
    const expired = await t.post<{ startedAt: string; remainingMs: number }>('/api/study/potion/start', {
      taskKey: potion.taskKey,
    });
    expect(expired.status).toBe(200);
    expect(expired.body).toMatchObject({ startedAt: startAt.toISOString(), remainingMs: 0 });
  });

  it('античит: нельзя отправить ответ без старта, мгновенно или с чужим taskKey', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const study = (await t.get<StudyResponse>('/api/study')).body;
    const potion = study.subjects[0]!.task as PotionTask;
    const payload = {
      taskKey: potion.taskKey,
      collected: potion.recipe.map((ingredient) => ingredient.id),
      stirred: true,
      elapsedMs: 120_000,
    };

    const withoutStart = await t.post<{ error: { code: string } }>('/api/study/potion/submit', payload);
    expect(withoutStart.status).toBe(409);
    expect(withoutStart.body.error.code).toBe('STUDY_NOT_STARTED');

    const wrongKey = await t.post<{ error: { code: string } }>('/api/study/potion/start', { taskKey: 'potion:wrong' });
    expect(wrongKey.status).toBe(409);
    expect(wrongKey.body.error.code).toBe('STUDY_CHANGED');

    expect((await t.post('/api/study/potion/start', { taskKey: potion.taskKey })).status).toBe(200);
    const tooFast = await t.post<{ error: { code: string } }>('/api/study/potion/submit', payload);
    expect(tooFast.status).toBe(409);
    expect(tooFast.body.error.code).toBe('STUDY_TOO_FAST');

    // Даже если клиент заявит мгновенное время, сервер считает сам и после паузы принимает ответ.
    t.setNow(new Date(t.getNow().getTime() + 1000));
    const accepted = await t.post<StudyResult>('/api/study/potion/submit', { ...payload, elapsedMs: 0 });
    expect(accepted.status).toBe(200);
    expect(accepted.body).toMatchObject({ score: 100, pointsAwarded: 100 });
  });

  it('частичный результат не даёт очков, но расходует одну попытку', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const study = (await t.get<StudyResponse>('/api/study')).body;
    const potion = study.subjects[0]!.task as PotionTask;
    const astrology = study.subjects[1]!.task as AstrologyTask;
    const spells = study.subjects[2]!.task as SpellsTask;

    // 3 из 4 ингредиентов на своих местах + помешивание = 4 из 5 шагов (80%).
    const partialPotion = potion.recipe.map((ingredient) => ingredient.id);
    partialPotion[3] = potion.board.find((ingredient) => ingredient.id !== potion.recipe[3]!.id)!.id;
    await startStudy(t, 'potion', potion.taskKey);
    const potionResult = await t.post<StudyResult>('/api/study/potion/submit', {
      taskKey: potion.taskKey,
      collected: partialPotion,
      stirred: true,
      elapsedMs: 1000,
    });
    expect(potionResult.status).toBe(200);
    expect(potionResult.body).toMatchObject({
      score: 0,
      pointsAwarded: 0,
      attemptNumber: 1,
      attemptsRemaining: 2,
      correctCount: 4,
      totalCount: 5,
    });
    expect(potionResult.body.note).toContain('полностью');

    // 4 из 5 звёзд верно (80%), последняя — нет.
    const wrongStar = astrology.stars.find((star) => star.id !== astrology.sequence[4])!.id;
    const partialAstrology = [...astrology.sequence.slice(0, 4), wrongStar];
    await startStudy(t, 'astrology', astrology.taskKey);
    const astrologyResult = await t.post<StudyResult>('/api/study/astrology/submit', {
      taskKey: astrology.taskKey,
      input: partialAstrology,
      elapsedMs: 1000,
    });
    expect(astrologyResult.status).toBe(200);
    expect(astrologyResult.body).toMatchObject({
      score: 0,
      pointsAwarded: 0,
      attemptNumber: 1,
      attemptsRemaining: 2,
      correctCount: 4,
      totalCount: 5,
    });
    expect(astrologyResult.body.note).toContain('всё созвездие');

    const spellPoints = spellStroke(spells);
    await startStudy(t, 'spells', spells.taskKey);
    const spellsResult = await t.post<StudyResult>('/api/study/spells/submit', {
      taskKey: spells.taskKey,
      stroke: spellPoints.slice(0, Math.ceil(spellPoints.length / 2)),
      elapsedMs: 1000,
    });
    expect(spellsResult.status).toBe(200);
    expect(spellsResult.body).toMatchObject({
      score: 0,
      pointsAwarded: 0,
      attemptNumber: 1,
      attemptsRemaining: 2,
      totalCount: 100,
    });
    expect(spellsResult.body.note).toContain('не завершена');

    const me = await t.get<MeResponse>('/api/me');
    expect(me.body.player.dust).toBe(0);
    const cup = await t.get<HouseCupResponse>('/api/house-cup');
    const ownHouse = cup.body.houses.find((row) => row.isPlayerHouse)!;
    expect(ownHouse.totalPoints).toBe(0);
  });

  it('старые практики удалены из API и ежедневных заданий', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const tasks = await t.get<DailyTasksResponse>('/api/daily-tasks');
    expect(tasks.body.tasks.map((task) => task.id)).toEqual(['potion', 'astrology', 'spells']);
    expect((await t.get('/api/practice/daily')).status).toBe(404);
    expect((await t.post('/api/practice/daily/submit', {})).status).toBe(404);
  });

  it('множитель надетых предметов умножает награду ежедневных заданий', async () => {
    const t = await makeApp();
    const user = 'coef-tester';
    await completeOnboarding(t, user);
    const player = t.ctx.db.prepare("SELECT id FROM players WHERE telegram_id = 'demo:coef-tester'").get() as { id: number };
    const now = new Date().toISOString();
    // broom-azure (elite +0.10), artifact-mythic-crown (mythic +0.15), pet-paper-crane (common +0.05) => 1.30
    for (const itemId of ['broom-azure', 'artifact-mythic-crown', 'pet-paper-crane']) {
      t.ctx.db
        .prepare('INSERT OR IGNORE INTO user_collection (player_id, item_id, unlocked_at) VALUES (?, ?, ?)')
        .run(player.id, itemId, now);
    }
    expect((await t.post('/api/wardrobe/equip', { slot: 'broom', itemId: 'broom-azure' }, user)).status).toBe(200);
    expect((await t.post('/api/wardrobe/equip', { slot: 'artifact', itemId: 'artifact-mythic-crown' }, user)).status).toBe(200);
    expect((await t.post('/api/wardrobe/equip', { slot: 'pet', itemId: 'pet-paper-crane' }, user)).status).toBe(200);

    const tasks = await t.get<DailyTasksResponse>('/api/daily-tasks', user);
    expect(tasks.body.multiplier).toBe(1.3);

    const study = (await t.get<StudyResponse>('/api/study', user)).body;
    const potion = study.subjects[0]!.task as PotionTask;
    await startStudy(t, 'potion', potion.taskKey, user);
    const potionResult = await t.post<StudyResult>(
      '/api/study/potion/submit',
      { taskKey: potion.taskKey, collected: potion.recipe.map((ingredient) => ingredient.id), stirred: true, elapsedMs: 0 },
      user,
    );
    expect(potionResult.body).toMatchObject({ score: 100, pointsAwarded: 130, coefficient: 1.3 });

    const cup = await t.get<HouseCupResponse>('/api/house-cup', user);
    expect(cup.body.player.weeklyPoints).toBe(130);
    expect(cup.body.player.personalWeeklyPoints).toBe(130);
    const me = await t.get<MeResponse>('/api/me', user);
    expect(me.body.player.dust).toBe(0);
  });

  it('фиксирует длину заданий при любом сиде и возвращает 404 для неизвестных занятий', async () => {
    const t = await makeApp();
    const potion = buildStudyTask(t.ctx.content, 'potion', 7, 'slot') as PotionTask;
    expect(potion.recipe).toHaveLength(4);
    expect(potion.board).toHaveLength(8);
    const astrology = buildStudyTask(t.ctx.content, 'astrology', 7, 'slot') as AstrologyTask;
    expect(astrology.sequence).toHaveLength(5);
    expect(astrology.stars).toHaveLength(20);
    const spells = buildStudyTask(t.ctx.content, 'spells', 7, 'slot') as SpellsTask;
    expect(spells.figurePath).toMatch(/^M /);
    expect(spells.figureStart).toHaveLength(2);
    expect(spells.timeLimitSec).toBe(12);
    expect(buildStudyTask(t.ctx.content, 'spells', 7, 'slot')).toEqual(spells);

    await completeOnboarding(t, 'unknown-tester');
    for (const subject of ['alchemy', 'creatures']) {
      const unknown = await t.post<{ error: { code: string } }>(`/api/study/${subject}/submit`, { taskKey: 'x' }, 'unknown-tester');
      expect(unknown.status).toBe(404);
    }
  });
});
