import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, type CreateAppOptions } from '../server/app';
import type { AppContext } from '../server/context';
import { buildStudyTask, studyPointsForLevel } from '../server/game/study';
import { seededOptionOrder } from '../server/game/quiz-order';
import type {
  AstrologyTask,
  HouseCupResponse,
  MeResponse,
  PotionTask,
  PublicQuiz,
  SortingResultResponse,
  SpellTask,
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
  let now = new Date('2026-12-14T09:00:00Z'); // понедельник, 12:00 МСК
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
    setNow: (date: Date) => {
      now = date;
    },
    get,
    post,
  };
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

async function completeOnboarding(
  t: Awaited<ReturnType<typeof makeApp>>,
  user = 'tester',
): Promise<MeResponse> {
  const post = <T>(url: string, payload?: unknown) => t.post<T>(url, payload, user);
  const get = <T>(url: string) => t.get<T>(url, user);
  await post('/api/onboarding/letter/read');
  const wand = await get<{ quiz: PublicQuiz }>('/api/onboarding/wand');
  await post('/api/onboarding/wand/submit', { answers: answerAll(wand.body.quiz, 0) });
  await post('/api/onboarding/wand/confirm');
  const sorting = await get<{ quiz: PublicQuiz }>('/api/onboarding/sorting');
  const sortingResult = await post<SortingResultResponse>('/api/onboarding/sorting/submit', { answers: answerAll(sorting.body.quiz, 0) });
  const confirm = await post<MeResponse>('/api/onboarding/sorting/confirm');
  expect(confirm.status).toBe(200);
  expect(confirm.body.player.stage).toBe('character');
  const portraitByHouse: Record<string, string> = {
    vspolokh: 'portrait-a1',
    korney: 'portrait-t1',
    zerkala: 'portrait-s1',
    tumana: 'portrait-m1',
  };
  const chosen = await post<MeResponse>('/api/character', { characterId: portraitByHouse[sortingResult.body.house.slug] });
  expect(chosen.status).toBe(200);
  expect(chosen.body.player.stage).toBe('ready');
  return chosen.body;
}

describe('«Практикум дня» (занятия)', () => {
  it('выдаёт три занятия с прогрессией, 12 рунами, 12 ингредиентами и 20 звёздами', async () => {
    const t = await makeApp();
    await completeOnboarding(t);

    const study = await t.get<StudyResponse>('/api/study');
    expect(study.status).toBe(200);
    expect(study.body.cooldownHours).toBe(12);
    expect(study.body.subjects.map((s) => s.subject)).toEqual(['spells', 'potion', 'astrology']);
    expect(study.body.subjects.map((s) => [s.level, s.maxLevel, s.maxPoints])).toEqual([
      [4, 12, 5],
      [4, 12, 5],
      [5, 20, 5],
    ]);
    expect(study.body.subjects.every((s) => s.status === 'available' && Boolean(s.task))).toBe(true);

    const spells = study.body.subjects[0]!.task as SpellTask;
    expect(spells.taskKey).toBeTruthy();
    expect(spells.showMs).toBe(3000);
    expect(spells.timeLimitSec).toBe(15);
    expect(spells.runes).toHaveLength(12);
    expect(spells.sequence).toHaveLength(4);
    expect(new Set(spells.sequence.map((rune) => rune.id)).size).toBe(4);

    const potion = study.body.subjects[1]!.task as PotionTask;
    expect(potion.recipe).toHaveLength(4);
    expect(potion.board).toHaveLength(12);
    expect(new Set(potion.board.map((ingredient) => ingredient.id)).size).toBe(12);
    expect(potion.board.slice(0, 0)).toEqual([]);
    expect(potion.recipe.every((ingredient) => potion.board.some((tile) => tile.id === ingredient.id))).toBe(true);

    const astrology = study.body.subjects[2]!.task as AstrologyTask;
    expect(astrology.stars).toHaveLength(20);
    expect(astrology.sequence).toHaveLength(5);
    expect(new Set(astrology.sequence).size).toBe(5);
    expect(astrology.timeLimitSec).toBe(30);
    expect(astrology.sequence.every((id) => astrology.stars.some((star) => star.id === id))).toBe(true);

    // Задание детерминировано: повторный запрос отдаёт те же условия.
    const again = await t.get<StudyResponse>('/api/study');
    expect((again.body.subjects[0]!.task as SpellTask).sequence.map((r) => r.id)).toEqual(spells.sequence.map((r) => r.id));
    expect((again.body.subjects[1]!.task as PotionTask).recipe.map((r) => r.id)).toEqual(potion.recipe.map((r) => r.id));
    expect((again.body.subjects[2]!.task as AstrologyTask).sequence).toEqual(astrology.sequence);
  });

  it('принимает ответы, начисляет очки и запускает 12-часовое восстановление', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const study = (await t.get<StudyResponse>('/api/study')).body;
    const [spellsState, potionState, astrologyState] = study.subjects;
    const spells = spellsState!.task as SpellTask;
    const potion = potionState!.task as PotionTask;
    const astrology = astrologyState!.task as AstrologyTask;

    // Заклинания: руны можно нажимать в любом порядке, за 4 руны — 5 очков.
    const spellsResult = await t.post<StudyResult>('/api/study/spells/submit', {
      taskKey: spells.taskKey,
      input: spells.sequence.map((rune) => rune.id).reverse(),
      elapsedMs: 0,
    });
    expect(spellsResult.status).toBe(200);
    expect(spellsResult.body).toMatchObject({
      subject: 'spells',
      score: 5,
      maxScore: 5,
      pointsAwarded: 5,
      correctCount: 4,
      totalCount: 4,
      level: 4,
      nextLevel: 5,
      nextAvailableAt: '2026-12-14T21:00:00.000Z',
    });

    // Повторно то же занятие не принимается.
    const spellsRepeat = await t.post<{ error: { code: string } }>('/api/study/spells/submit', {
      taskKey: spells.taskKey,
      input: spells.sequence.map((rune) => rune.id),
      elapsedMs: 0,
    });
    expect(spellsRepeat.status).toBe(409);
    expect(spellsRepeat.body.error.code).toBe('ALREADY_DONE');

    // Зельеварение: строгий порядок рецепта + помешивание → 5 очков.
    const potionResult = await t.post<StudyResult>('/api/study/potion/submit', {
      taskKey: potion.taskKey,
      collected: potion.recipe.map((ingredient) => ingredient.id),
      stirred: true,
      elapsedMs: 0,
    });
    expect(potionResult.status).toBe(200);
    expect(potionResult.body).toMatchObject({ subject: 'potion', score: 5, maxScore: 5, pointsAwarded: 5, correctCount: 5, totalCount: 5, level: 4, nextLevel: 5 });

    const astrologyResult = await t.post<StudyResult>('/api/study/astrology/submit', {
      taskKey: astrology.taskKey,
      input: astrology.sequence,
      elapsedMs: 0,
    });
    expect(astrologyResult.status).toBe(200);
    expect(astrologyResult.body).toMatchObject({
      subject: 'astrology',
      score: 5,
      maxScore: 5,
      correctCount: 5,
      totalCount: 5,
      level: 5,
      nextLevel: 6,
      sequenceLength: 5,
      nextSequenceLength: 6,
    });

    // В журнале — причина study, за каждую победу записаны очки.
    const ledger = t.ctx.db
      .prepare("SELECT delta, week_key FROM point_ledger WHERE reason = 'study' ORDER BY id")
      .all() as unknown as { delta: number; week_key: string }[];
    expect(ledger.map((row) => row.delta)).toEqual([5, 5, 5]);
    expect(ledger.every((row) => row.week_key === 'W2026-12-14')).toBe(true);

    // Кубок: занятия дают очки дому, а ученик считается активным даже без практики дня.
    const cup = await t.get<HouseCupResponse>('/api/house-cup');
    expect(cup.status).toBe(200);
    const ownHouse = cup.body.houses.find((row) => row.isPlayerHouse)!;
    expect(ownHouse.totalPoints).toBe(15);
    expect(ownHouse.activeMembers).toBe(1);
    expect(ownHouse.average).toBe(15);
    expect(cup.body.player.weeklyPoints).toBe(15);
    expect(cup.body.player.allTimePoints).toBe(15);

    const cooling = await t.get<StudyResponse>('/api/study');
    expect(cooling.body.subjects.every((s) => s.status === 'cooldown' && !s.task && Boolean(s.result))).toBe(true);
    expect(cooling.body.subjects.map((s) => s.result?.pointsAwarded)).toEqual([5, 5, 5]);
    expect(cooling.body.subjects.every((s) => s.nextAvailableAt === '2026-12-14T21:00:00.000Z')).toBe(true);

    // До истечения 12 часов занятия всё ещё восстанавливаются.
    t.setNow(new Date('2026-12-14T20:59:59Z'));
    const almost = await t.get<StudyResponse>('/api/study');
    expect(almost.body.subjects.every((s) => s.status === 'cooldown')).toBe(true);

    // Ровно через 12 часов открываются новые задания следующего уровня.
    t.setNow(new Date('2026-12-14T21:00:00Z'));
    const nextSession = await t.get<StudyResponse>('/api/study');
    expect(nextSession.body.subjects.map((s) => [s.level, s.maxPoints])).toEqual([
      [5, 6],
      [5, 6],
      [6, 6],
    ]);
    expect(nextSession.body.subjects.every((s) => s.status === 'available')).toBe(true);
    expect((nextSession.body.subjects[0]!.task as SpellTask).taskKey).not.toBe(spells.taskKey);
    expect((nextSession.body.subjects[0]!.task as SpellTask).sequence).toHaveLength(5);
    expect((nextSession.body.subjects[1]!.task as PotionTask).recipe).toHaveLength(5);
    expect((nextSession.body.subjects[2]!.task as AstrologyTask).sequence).toHaveLength(6);

    // Следующий уровень даёт больше очков: 6, 7 и 7.
    const secondSpells = await t.post<StudyResult>('/api/study/spells/submit', {
      taskKey: (nextSession.body.subjects[0]!.task as SpellTask).taskKey,
      input: (nextSession.body.subjects[0]!.task as SpellTask).sequence.map((rune) => rune.id),
      elapsedMs: 0,
    });
    expect(secondSpells.body).toMatchObject({ score: 6, maxScore: 6, pointsAwarded: 6, nextLevel: 6 });
    const secondPotionTask = nextSession.body.subjects[1]!.task as PotionTask;
    const secondPotion = await t.post<StudyResult>('/api/study/potion/submit', {
      taskKey: secondPotionTask.taskKey,
      collected: secondPotionTask.recipe.map((ingredient) => ingredient.id),
      stirred: true,
      elapsedMs: 0,
    });
    expect(secondPotion.body).toMatchObject({ score: 6, maxScore: 6, pointsAwarded: 6, nextLevel: 6 });
    const secondAstrologyTask = nextSession.body.subjects[2]!.task as AstrologyTask;
    const secondAstrology = await t.post<StudyResult>('/api/study/astrology/submit', {
      taskKey: secondAstrologyTask.taskKey,
      input: secondAstrologyTask.sequence,
      elapsedMs: 0,
    });
    expect(secondAstrology.body).toMatchObject({ score: 6, maxScore: 6, pointsAwarded: 6, nextLevel: 7 });
  });

  it('при ошибке не начисляет очки и сбрасывает серию астрологии', async () => {
    const t = await makeApp();
    await completeOnboarding(t, 'tester2');
    const study = (await t.get<StudyResponse>('/api/study', 'tester2')).body;
    const spells = study.subjects[0]!.task as SpellTask;
    const potion = study.subjects[1]!.task as PotionTask;
    const astrology = study.subjects[2]!.task as AstrologyTask;

    // Не та руна в связке — ноль очков, уровень не растёт.
    const extraRune = spells.runes.find((rune) => !spells.sequence.some((entry) => entry.id === rune.id))!;
    const wrongSpells = spells.sequence.map((rune) => rune.id);
    wrongSpells[0] = extraRune.id;
    const spellsResult = await t.post<StudyResult>(
      '/api/study/spells/submit',
      { taskKey: spells.taskKey, input: wrongSpells, elapsedMs: 1000 },
      'tester2',
    );
    expect(spellsResult.status).toBe(200);
    expect(spellsResult.body).toMatchObject({ score: 0, maxScore: 5, correctCount: 3, totalCount: 4, pointsAwarded: 0, level: 4, nextLevel: 4 });

    // Зельеварение: перепутан порядок → 0 очков.
    const wrongPotion = potion.recipe.map((ingredient) => ingredient.id);
    [wrongPotion[0], wrongPotion[1]] = [wrongPotion[1]!, wrongPotion[0]!];
    const potionResult = await t.post<StudyResult>(
      '/api/study/potion/submit',
      { taskKey: potion.taskKey, collected: wrongPotion, stirred: true, elapsedMs: 1000 },
      'tester2',
    );
    expect(potionResult.status).toBe(200);
    expect(potionResult.body).toMatchObject({ score: 0, maxScore: 5, pointsAwarded: 0, level: 4, nextLevel: 4 });

    // Астрология: неверная звезда → серия сбрасывается к пяти.
    const wrongAstrology = [...astrology.sequence];
    wrongAstrology[0] = astrology.stars.find((star) => star.id !== wrongAstrology[0])!.id;
    const astrologyResult = await t.post<StudyResult>(
      '/api/study/astrology/submit',
      { taskKey: astrology.taskKey, input: wrongAstrology, elapsedMs: 1000 },
      'tester2',
    );
    expect(astrologyResult.status).toBe(200);
    expect(astrologyResult.body).toMatchObject({
      score: 0,
      maxScore: 5,
      pointsAwarded: 0,
      level: 5,
      nextLevel: 5,
      sequenceLength: 5,
      nextSequenceLength: 5,
    });

    const cup = await t.get<HouseCupResponse>('/api/house-cup', 'tester2');
    const ownHouse = cup.body.houses.find((row) => row.isPlayerHouse)!;
    expect(ownHouse.totalPoints).toBe(0);
    expect(ownHouse.activeMembers).toBe(1);
  });

  it('растёт до 12 рун и 12 ингредиентов, очки считаются по формуле, рецепт умеет повторять ингредиенты', async () => {
    const t = await makeApp();
    await completeOnboarding(t, 'leveler');

    // Проверка формул очков по уровням.
    expect(studyPointsForLevel(t.ctx.content, 'spells', 4)).toBe(5);
    expect(studyPointsForLevel(t.ctx.content, 'spells', 12)).toBe(13);
    expect(studyPointsForLevel(t.ctx.content, 'potion', 4)).toBe(5);
    expect(studyPointsForLevel(t.ctx.content, 'potion', 5)).toBe(6);
    expect(studyPointsForLevel(t.ctx.content, 'potion', 12)).toBe(13);
    expect(studyPointsForLevel(t.ctx.content, 'astrology', 5)).toBe(5);
    expect(studyPointsForLevel(t.ctx.content, 'astrology', 6)).toBe(6);
    expect(studyPointsForLevel(t.ctx.content, 'astrology', 20)).toBe(20);

    // Задание нужной длины генерируется детерминированно и не нарушает лимиты.
    const maxSpells = buildStudyTask(t.ctx.content, 'spells', 7, 'max-spells', 12, 13) as SpellTask;
    expect(maxSpells.sequence).toHaveLength(12);
    expect(new Set(maxSpells.sequence.map((rune) => rune.id)).size).toBe(12);
    const maxPotion = buildStudyTask(t.ctx.content, 'potion', 7, 'max-potion', 12, 13) as PotionTask;
    expect(maxPotion.recipe).toHaveLength(12);
    expect(maxPotion.board).toHaveLength(12);
    expect(maxPotion.recipe.every((ingredient) => maxPotion.board.some((tile) => tile.id === ingredient.id))).toBe(true);
    const counts = new Map<string, number>();
    for (const ingredient of maxPotion.recipe) counts.set(ingredient.id, (counts.get(ingredient.id) ?? 0) + 1);
    expect([...counts.values()].every((count) => count <= 2)).toBe(true);
    const maxAstrology = buildStudyTask(t.ctx.content, 'astrology', 7, 'max-astro', 20, 20) as AstrologyTask;
    expect(maxAstrology.sequence).toHaveLength(20);
    expect(maxAstrology.timeLimitSec).toBe(60);

    // Последовательное прохождение связки рун до максимального 12-го уровня.
    for (let level = 4; level < 12; level += 1) {
      const study = (await t.get<StudyResponse>('/api/study', 'leveler')).body;
      const state = study.subjects[0]!;
      expect(state.level).toBe(level);
      expect(state.maxPoints).toBe(5 + (level - 4));
      const task = state.task as SpellTask;
      expect(task.sequence).toHaveLength(level);
      const result = await t.post<StudyResult>(
        '/api/study/spells/submit',
        { taskKey: task.taskKey, input: task.sequence.map((rune) => rune.id), elapsedMs: 0 },
        'leveler',
      );
      expect(result.body).toMatchObject({ score: 5 + (level - 4), maxScore: 5 + (level - 4), nextLevel: level + 1 });
      t.setNow(new Date(t.ctx.clock().getTime() + 12 * 60 * 60 * 1000));
    }
    const capped = (await t.get<StudyResponse>('/api/study', 'leveler')).body.subjects[0]!;
    expect(capped.level).toBe(12);
    expect(capped.maxPoints).toBe(13);
    expect((capped.task as SpellTask).sequence).toHaveLength(12);
    const finalSpells = await t.post<StudyResult>(
      '/api/study/spells/submit',
      { taskKey: (capped.task as SpellTask).taskKey, input: (capped.task as SpellTask).sequence.map((rune) => rune.id), elapsedMs: 0 },
      'leveler',
    );
    expect(finalSpells.body).toMatchObject({ score: 13, maxScore: 13, nextLevel: 12 });

    // Ошибка на заклинаниях не сбрасывает достигнутый уровень (после 12 часов будет снова 12).
    t.setNow(new Date(t.ctx.clock().getTime() + 12 * 60 * 60 * 1000));
    const again = (await t.get<StudyResponse>('/api/study', 'leveler')).body.subjects[0]!;
    expect(again.level).toBe(12);
  });

  it('сохраняет прогресс астрологии старых аккаунтов без записи в study_progress', async () => {
    const t = await makeApp();
    const user = 'legacy-astro';
    await completeOnboarding(t, user);
    const player = t.ctx.db.prepare("SELECT id FROM players WHERE telegram_id = 'demo:legacy-astro'").get() as { id: number };
    t.ctx.db
      .prepare(
        `INSERT INTO study_attempts
          (player_id, task_key, subject, session_key, game_day, week_key, score, max_score, points_awarded, result_json, created_at)
         VALUES (?, ?, 'astrology', 'old:slot', '2026-12-13', 'W2026-12-07', 7, 7, 7, ?, ?)`,
      )
      .run(
        player.id,
        'old:session:astrology',
        JSON.stringify({ subject: 'astrology', sequenceLength: 6, nextSequenceLength: 7 }),
        '2026-12-13T09:00:00.000Z',
      );
    const study = (await t.get<StudyResponse>('/api/study', user)).body;
    const astrology = study.subjects[2]!;
    expect(astrology.status).toBe('available');
    expect(astrology.level).toBe(7);
    expect(astrology.maxPoints).toBe(7);
    expect((astrology.task as AstrologyTask).sequenceLength).toBe(7);
  });

  it('суммирует коэффициент образа и начисляет дробные личные очки отдельно от вклада дома', async () => {
    const t = await makeApp();
    const user = 'coef-tester';
    await completeOnboarding(t, user);
    const player = t.ctx.db.prepare("SELECT id FROM players WHERE telegram_id = 'demo:coef-tester'").get() as { id: number };
    const now = new Date().toISOString();
    for (const itemId of ['mantle-aurora', 'wand-emerald', 'pet-phoenix']) {
      t.ctx.db
        .prepare('INSERT OR IGNORE INTO inventory (player_id, item_id, quantity, first_acquired_at, last_acquired_at) VALUES (?, ?, 1, ?, ?)')
        .run(player.id, itemId, now, now);
    }
    expect((await t.post('/api/wardrobe/equip', { slot: 'mantle', itemId: 'mantle-aurora' }, user)).status).toBe(200);
    expect((await t.post('/api/wardrobe/equip', { slot: 'wand', itemId: 'wand-emerald' }, user)).status).toBe(200);
    expect((await t.post('/api/wardrobe/equip', { slot: 'pet', itemId: 'pet-phoenix' }, user)).status).toBe(200);
    const wardrobe = await t.get<{ coefficient: number }>('/api/wardrobe', user);
    expect(wardrobe.body.coefficient).toBe(1.9); // 1 + 0.3 + 0.1 + 0.5

    const study = (await t.get<StudyResponse>('/api/study', user)).body;
    const spells = study.subjects[0]!.task as SpellTask;
    const potion = study.subjects[1]!.task as PotionTask;
    const spellsResult = await t.post<StudyResult>(
      '/api/study/spells/submit',
      { taskKey: spells.taskKey, input: spells.sequence.map((rune) => rune.id).reverse(), elapsedMs: 0 },
      user,
    );
    expect(spellsResult.body).toMatchObject({ pointsAwarded: 5, coefficient: 1.9, personalPointsAwarded: 9.5 });
    const potionResult = await t.post<StudyResult>(
      '/api/study/potion/submit',
      {
        taskKey: potion.taskKey,
        collected: potion.recipe.map((ingredient) => ingredient.id),
        stirred: true,
        elapsedMs: 36_000,
      },
      user,
    );
    expect(potionResult.body).toMatchObject({ pointsAwarded: 5, coefficient: 1.9, personalPointsAwarded: 9.5 });

    const cup = await t.get<HouseCupResponse>('/api/house-cup', user);
    expect(cup.body.player.weeklyPoints).toBe(10);
    expect(cup.body.player.personalWeeklyPoints).toBe(19);
    expect(cup.body.player.personalAllTimePoints).toBe(19);
    const me = await t.get<MeResponse>('/api/me', user);
    expect(me.body.player.personalPoints).toBe(19);
  });

  it('астрология повышает уровень за успех, обновляется через 12 часов и сбрасывает серию после ошибки', async () => {
    const t = await makeApp();
    await completeOnboarding(t, 'astrotester');
    const first = (await t.get<StudyResponse>('/api/study', 'astrotester')).body;
    const levelFive = first.subjects[2]!.task as AstrologyTask;
    expect(levelFive.sequenceLength).toBe(5);
    expect(levelFive.timeLimitSec).toBe(30);

    const success = await t.post<StudyResult>(
      '/api/study/astrology/submit',
      { taskKey: levelFive.taskKey, input: levelFive.sequence, elapsedMs: 29_900 },
      'astrotester',
    );
    expect(success.body).toMatchObject({ score: 5, maxScore: 5, sequenceLength: 5, nextSequenceLength: 6 });

    t.setNow(new Date('2026-12-14T21:00:00Z'));
    const second = (await t.get<StudyResponse>('/api/study', 'astrotester')).body;
    const levelSix = second.subjects[2]!.task as AstrologyTask;
    expect(levelSix.sequenceLength).toBe(6);
    expect(levelSix.maxPoints).toBe(6);

    const wrongSequence = [...levelSix.sequence];
    wrongSequence[0] = levelSix.stars.find((star) => star.id !== wrongSequence[0])!.id;
    const failed = await t.post<StudyResult>(
      '/api/study/astrology/submit',
      { taskKey: levelSix.taskKey, input: wrongSequence, elapsedMs: 1000 },
      'astrotester',
    );
    expect(failed.body).toMatchObject({ score: 0, maxScore: 6, sequenceLength: 6, nextSequenceLength: 5 });

    t.setNow(new Date('2026-12-15T09:00:00Z'));
    const third = (await t.get<StudyResponse>('/api/study', 'astrotester')).body;
    expect((third.subjects[2]!.task as AstrologyTask).sequenceLength).toBe(5);

    const unknown = await t.post<{ error: { code: string } }>('/api/study/alchemy/submit', { taskKey: 'x' }, 'astrotester');
    expect(unknown.status).toBe(404);
    const removed = await t.post<{ error: { code: string } }>('/api/study/creatures/submit', { taskKey: 'x' }, 'astrotester');
    expect(removed.status).toBe(404);
  });
});
