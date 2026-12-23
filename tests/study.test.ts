import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, type CreateAppOptions } from '../server/app';
import type { AppContext } from '../server/context';

import { buildStudyTask } from '../server/game/study';
import { seededOptionOrder } from '../server/game/quiz-order';
import type {
  AstrologyTask,
  DailyTasksResponse,
  HouseCupResponse,
  MeResponse,
  PotionTask,
  PublicQuiz,
  SortingResultResponse,
  StudyResponse,
  StudyResult,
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
async function startStudy(t: StudyTestApp, subject: 'potion' | 'astrology', taskKey: string, user = 'tester') {
  const startedAt = t.getNow();
  const started = await t.post<{ startedAt: string }>(`/api/study/${subject}/start`, { taskKey }, user);
  expect(started.status).toBe(200);
  expect(started.body.startedAt).toBe(startedAt.toISOString());
  t.setNow(new Date(startedAt.getTime() + 1000));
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
  it('GET /api/daily-tasks отдаёт 2 задания с кулдауном 12 часов, наградой 100 × множитель и таймингами', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const tasks = await t.get<DailyTasksResponse>('/api/daily-tasks');
    expect(tasks.status).toBe(200);
    expect(tasks.body.cooldownHours).toBe(12);
    expect(tasks.body.basePoints).toBe(100);
    expect(tasks.body.dustReward).toBe(100);
    expect(tasks.body.multiplier).toBe(1);
    expect(tasks.body.tasks.map((task) => task.id)).toEqual(['potion', 'astrology']);
    expect(tasks.body.tasks.every((task) => task.status === 'available')).toBe(true);

    const study = await t.get<StudyResponse>('/api/study');
    expect(study.status).toBe(200);
    expect(study.body.cooldownHours).toBe(12);
    expect(study.body.rewardPoints).toBe(100);
    expect(study.body.dustReward).toBe(100);
    expect(study.body.subjects.map((s) => s.subject)).toEqual(['potion', 'astrology']);
    const potion = study.body.subjects[0]!.task as PotionTask;
    expect(potion.recipe).toHaveLength(4);
    expect(potion.board).toHaveLength(12);
    expect(potion.showMs).toBe(10_000);
    expect(potion.collectSec).toBe(10);
    expect(potion.stirSec).toBe(12);
    const astrology = study.body.subjects[1]!.task as AstrologyTask;
    expect(astrology.sequence).toHaveLength(5);
    expect(astrology.stars).toHaveLength(20);
    expect(astrology.showMsPerStar).toBe(675);
  });

  it('успешное занятие даёт 100 очков дому, 100 пыли и кулдаун 12 часов', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const study = (await t.get<StudyResponse>('/api/study')).body;
    const potion = study.subjects[0]!.task as PotionTask;
    const astrology = study.subjects[1]!.task as AstrologyTask;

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
      dustAwarded: 100,
      nextAvailableAt: '2026-12-14T21:00:00.000Z',
    });

    const repeat = await t.post<{ error: { code: string } }>('/api/study/potion/submit', {
      taskKey: potion.taskKey,
      collected: potion.recipe.map((ingredient) => ingredient.id),
      stirred: true,
      elapsedMs: 0,
    });
    expect(repeat.status).toBe(409);
    expect(repeat.body.error.code).toBe('ALREADY_DONE');

    await startStudy(t, 'astrology', astrology.taskKey);
    const astrologyResult = await t.post<StudyResult>('/api/study/astrology/submit', {
      taskKey: astrology.taskKey,
      input: astrology.sequence,
      elapsedMs: 0,
    });
    expect(astrologyResult.status).toBe(200);
    expect(astrologyResult.body).toMatchObject({ pointsAwarded: 100, dustAwarded: 100 });

    const me = await t.get<MeResponse>('/api/me');
    expect(me.body.player.dust).toBe(200);
    const cup = await t.get<HouseCupResponse>('/api/house-cup');
    const ownHouse = cup.body.houses.find((row) => row.isPlayerHouse)!;
    expect(ownHouse.totalPoints).toBe(200);
    expect(cup.body.player.weeklyPoints).toBe(200);
    expect(cup.body.player.personalWeeklyPoints).toBe(200);

    const tasks = await t.get<DailyTasksResponse>('/api/daily-tasks');
    expect(tasks.body.tasks.find((task) => task.id === 'potion')?.status).toBe('cooldown');
    expect(tasks.body.tasks.find((task) => task.id === 'potion')?.result?.pointsAwarded).toBe(100);

    t.setNow(new Date('2026-12-14T20:59:59Z'));
    expect((await t.get<StudyResponse>('/api/study')).body.subjects.every((s) => s.status === 'cooldown')).toBe(true);
    t.setNow(new Date('2026-12-14T21:00:00Z'));
    const partialUnlock = await t.get<StudyResponse>('/api/study');
    expect(partialUnlock.body.subjects.map((s) => s.status)).toEqual(['available', 'cooldown']);
    t.setNow(new Date('2026-12-14T21:00:01Z'));
    const next = await t.get<StudyResponse>('/api/study');
    expect(next.body.subjects.every((s) => s.status === 'available')).toBe(true);
  });

  it('ошибка в занятии не даёт очков и пыли', async () => {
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
    expect(result.body).toMatchObject({ score: 0, pointsAwarded: 0, dustAwarded: 0 });
    const me = await t.get<MeResponse>('/api/me');
    expect(me.body.player.dust).toBe(0);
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

  it('частичный успех: больше 50% верно, но не всё — 50% очков и пыли', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const study = (await t.get<StudyResponse>('/api/study')).body;
    const potion = study.subjects[0]!.task as PotionTask;
    const astrology = study.subjects[1]!.task as AstrologyTask;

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
      score: 50,
      pointsAwarded: 50,
      dustAwarded: 50,
      correctCount: 4,
      totalCount: 5,
    });
    expect(potionResult.body.note).toContain('50%');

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
      score: 50,
      pointsAwarded: 50,
      dustAwarded: 50,
      correctCount: 4,
      totalCount: 5,
    });
    expect(astrologyResult.body.note).toContain('50%');

    const me = await t.get<MeResponse>('/api/me');
    expect(me.body.player.dust).toBe(100);
    const cup = await t.get<HouseCupResponse>('/api/house-cup');
    const ownHouse = cup.body.houses.find((row) => row.isPlayerHouse)!;
    expect(ownHouse.totalPoints).toBe(100);
  });

  it('старые практики удалены из API и ежедневных заданий', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const tasks = await t.get<DailyTasksResponse>('/api/daily-tasks');
    expect(tasks.body.tasks.map((task) => task.id)).toEqual(['potion', 'astrology']);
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
    expect(potionResult.body).toMatchObject({ pointsAwarded: 130, coefficient: 1.3, dustAwarded: 130 });

    const cup = await t.get<HouseCupResponse>('/api/house-cup', user);
    expect(cup.body.player.weeklyPoints).toBe(130);
    expect(cup.body.player.personalWeeklyPoints).toBe(130);
    const me = await t.get<MeResponse>('/api/me', user);
    expect(me.body.player.dust).toBe(130);
  });

  it('фиксирует длину заданий при любом сиде и возвращает 404 для неизвестных занятий', async () => {
    const t = await makeApp();
    const potion = buildStudyTask(t.ctx.content, 'potion', 7, 'slot') as PotionTask;
    expect(potion.recipe).toHaveLength(4);
    expect(potion.board).toHaveLength(12);
    const astrology = buildStudyTask(t.ctx.content, 'astrology', 7, 'slot') as AstrologyTask;
    expect(astrology.sequence).toHaveLength(5);
    expect(astrology.stars).toHaveLength(20);

    await completeOnboarding(t, 'unknown-tester');
    for (const subject of ['spells', 'alchemy', 'creatures']) {
      const unknown = await t.post<{ error: { code: string } }>(`/api/study/${subject}/submit`, { taskKey: 'x' }, 'unknown-tester');
      expect(unknown.status).toBe(404);
    }
  });
});
