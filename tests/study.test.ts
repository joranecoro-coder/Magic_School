import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, type CreateAppOptions } from '../server/app';
import type { AppContext } from '../server/context';
import type {
  AstrologyTask,
  CreatureTracksTask,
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
  let now = new Date('2026-12-14T09:00:00Z'); // понедельник, 12:00 МСК — вторая пара (08:00–16:00)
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

function answerAll(quiz: { questions: { id: string; options: string[] }[] }, optionIndex = 0): Record<string, number> {
  return Object.fromEntries(quiz.questions.map((q) => [q.id, optionIndex]));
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

describe('магические занятия («Обучение»)', () => {
  it('выдаёт четыре занятия, понятные карточки следов и поле из 20 звёзд', async () => {
    const t = await makeApp();
    await completeOnboarding(t);

    const study = await t.get<StudyResponse>('/api/study');
    expect(study.status).toBe(200);
    expect(study.body.session.slot).toBe(1);
    expect(study.body.session.totalSlots).toBe(3);
    expect(study.body.session.endsAt).toBe('2026-12-14T13:00:00.000Z');
    expect(study.body.subjects.map((s) => s.subject)).toEqual(['spells', 'potion', 'creatures', 'astrology']);
    expect(study.body.subjects.every((s) => s.status === 'available' && Boolean(s.task))).toBe(true);

    const spells = study.body.subjects[0]!.task as SpellTask;
    expect(spells.sequence).toHaveLength(t.ctx.content.study.spells.sequenceLength);
    expect(spells.sequence.every((rune) => spells.runes.some((entry) => entry.id === rune.id))).toBe(true);

    const potion = study.body.subjects[1]!.task as PotionTask;
    expect(potion.recipe).toHaveLength(4);
    expect(potion.board).toHaveLength(8);
    expect(potion.board.slice(0, 0)).toEqual([]);
    expect(potion.recipe.every((ingredient) => potion.board.some((tile) => tile.id === ingredient.id))).toBe(true);

    const creatures = study.body.subjects[2]!.task as CreatureTracksTask;
    expect(creatures.rounds).toHaveLength(6);
    expect(creatures.rounds.every((round) => round.options.length === 3)).toBe(true);
    expect(creatures.rounds.every((round) => !('correctCreatureId' in round))).toBe(true);
    expect(creatures.rounds.every((round) => round.options.some((option) => option.track === round.track))).toBe(true);

    const astrology = study.body.subjects[3]!.task as AstrologyTask;
    expect(astrology.stars).toHaveLength(20);
    expect(astrology.sequence).toHaveLength(5);
    expect(new Set(astrology.sequence).size).toBe(5);
    expect(astrology.sequence.every((id) => astrology.stars.some((star) => star.id === id))).toBe(true);

    // Задание детерминировано: повторный запрос отдаёт те же условия.
    const again = await t.get<StudyResponse>('/api/study');
    expect((again.body.subjects[0]!.task as SpellTask).sequence.map((r) => r.id)).toEqual(spells.sequence.map((r) => r.id));
    expect((again.body.subjects[1]!.task as PotionTask).recipe.map((r) => r.id)).toEqual(potion.recipe.map((r) => r.id));
    expect((again.body.subjects[3]!.task as AstrologyTask).sequence).toEqual(astrology.sequence);
  });

  it('принимает решения, начисляет очки дому один раз и учитывает занятия в Кубке', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const study = (await t.get<StudyResponse>('/api/study')).body;
    const [spellsState, potionState, creaturesState, astrologyState] = study.subjects;
    const spells = spellsState!.task as SpellTask;
    const potion = potionState!.task as PotionTask;
    const creatures = creaturesState!.task as CreatureTracksTask;
    const astrology = astrologyState!.task as AstrologyTask;

    // Успешные занятия дают 5–10 очков по скорости.
    const spellsResult = await t.post<StudyResult>('/api/study/spells/submit', {
      taskKey: spells.taskKey,
      input: spells.sequence.map((rune) => rune.id),
      elapsedMs: 0,
    });
    expect(spellsResult.status).toBe(200);
    expect(spellsResult.body).toMatchObject({ subject: 'spells', score: 10, maxScore: 10, pointsAwarded: 10, correctCount: 4, totalCount: 4 });

    // Повторно то же занятие не принимается.
    const spellsRepeat = await t.post<{ error: { code: string } }>('/api/study/spells/submit', {
      taskKey: spells.taskKey,
      input: spells.sequence.map((rune) => rune.id),
      elapsedMs: 0,
    });
    expect(spellsRepeat.status).toBe(409);
    expect(spellsRepeat.body.error.code).toBe('ALREADY_DONE');

    // Зельеварение: рецепт + помешали вовремя → до 10 очков.
    const potionResult = await t.post<StudyResult>('/api/study/potion/submit', {
      taskKey: potion.taskKey,
      collected: potion.recipe.map((ingredient) => ingredient.id),
      stirred: true,
      elapsedMs: 0,
    });
    expect(potionResult.status).toBe(200);
    expect(potionResult.body).toMatchObject({ subject: 'potion', score: 10, maxScore: 10, pointsAwarded: 10, correctCount: 5, totalCount: 5 });

    // Следопытство: выбрать существо с таким же отпечатком → до 10 очков.
    const creatureAnswers = Object.fromEntries(
      creatures.rounds.map((round) => [round.id, round.options.find((option) => option.track === round.track)!.id]),
    );
    const creaturesResult = await t.post<StudyResult>('/api/study/creatures/submit', {
      taskKey: creatures.taskKey,
      answers: creatureAnswers,
      elapsedMs: 0,
    });
    expect(creaturesResult.status).toBe(200);
    expect(creaturesResult.body).toMatchObject({ subject: 'creatures', score: 10, maxScore: 10, pointsAwarded: 10, correctCount: 6, totalCount: 6 });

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
      sequenceLength: 5,
      nextSequenceLength: 6,
    });

    // В журнале — причина study, за каждую победу записаны очки.
    const ledger = t.ctx.db
      .prepare("SELECT delta, week_key FROM point_ledger WHERE reason = 'study' ORDER BY id")
      .all() as unknown as { delta: number; week_key: string }[];
    expect(ledger.map((row) => row.delta)).toEqual([10, 10, 10, 5]);
    expect(ledger.every((row) => row.week_key === 'W2026-12-14')).toBe(true);

    // Кубок: занятия дают очки дому, а ученик считается активным даже без практики дня.
    const cup = await t.get<HouseCupResponse>('/api/house-cup');
    expect(cup.status).toBe(200);
    const ownHouse = cup.body.houses.find((row) => row.isPlayerHouse)!;
    expect(ownHouse.totalPoints).toBe(35);
    expect(ownHouse.activeMembers).toBe(1);
    expect(ownHouse.average).toBe(35);
    expect(cup.body.player.weeklyPoints).toBe(35);
    expect(cup.body.player.allTimePoints).toBe(35);

    const done = await t.get<StudyResponse>('/api/study');
    expect(done.body.subjects.every((s) => s.status === 'completed' && !s.task && Boolean(s.result))).toBe(true);
    expect(done.body.subjects.map((s) => s.result?.pointsAwarded)).toEqual([10, 10, 10, 5]);

    t.setNow(new Date('2026-12-14T13:00:00Z'));
    const nextSession = await t.get<StudyResponse>('/api/study');
    expect((nextSession.body.subjects[3]!.task as AstrologyTask).sequenceLength).toBe(6);
  });

  it('начисляет частичные очки и сохраняет результат при ошибках', async () => {
    const t = await makeApp();
    await completeOnboarding(t, 'tester2');
    const study = (await t.get<StudyResponse>('/api/study', 'tester2')).body;
    const spells = study.subjects[0]!.task as SpellTask;
    const potion = study.subjects[1]!.task as PotionTask;
    const creatures = study.subjects[2]!.task as CreatureTracksTask;

    // Ошибка в последовательности — ноль очков.
    const wrongSpells = spells.sequence.map((rune, index) => (index === 0 ? spells.runes.find((r) => r.id !== rune.id)!.id : rune.id));
    const spellsResult = await t.post<StudyResult>(
      '/api/study/spells/submit',
      { taskKey: spells.taskKey, input: wrongSpells, elapsedMs: 1000 },
      'tester2',
    );
    expect(spellsResult.status).toBe(200);
    expect(spellsResult.body).toMatchObject({ score: 0, correctCount: 3, totalCount: 4, pointsAwarded: 0 });

    // Зельеварение: верный рецепт, но не помешали → 0 очков.
    const potionResult = await t.post<StudyResult>(
      '/api/study/potion/submit',
      { taskKey: potion.taskKey, collected: potion.recipe.map((ingredient) => ingredient.id), stirred: false, elapsedMs: 1000 },
      'tester2',
    );
    expect(potionResult.status).toBe(200);
    expect(potionResult.body).toMatchObject({ score: 0, pointsAwarded: 0, correctCount: 4 });

    // Неверно опознанный след — ноль очков.
    const creatureAnswers: Record<string, string> = {};
    creatures.rounds.forEach((round, index) => {
      const correct = round.options.find((option) => option.track === round.track)!;
      const answer = index === 0 ? round.options.find((option) => option.id !== correct.id)! : correct;
      creatureAnswers[round.id] = answer.id;
    });
    const creaturesResult = await t.post<StudyResult>(
      '/api/study/creatures/submit',
      { taskKey: creatures.taskKey, answers: creatureAnswers, elapsedMs: 1000 },
      'tester2',
    );
    expect(creaturesResult.status).toBe(200);
    expect(creaturesResult.body).toMatchObject({ score: 0, correctCount: 5, totalCount: 6, pointsAwarded: 0 });

    const cup = await t.get<HouseCupResponse>('/api/house-cup', 'tester2');
    const ownHouse = cup.body.houses.find((row) => row.isPlayerHouse)!;
    // tester2 прошёл распределение ответами 0 → дом vspolokh; неуспешные задания очков не дали.
    expect(ownHouse.totalPoints).toBe(0);
    expect(ownHouse.activeMembers).toBe(1);
  });

  it('обновляет пару занятий через 8 часов и отклоняет старое задание', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const first = (await t.get<StudyResponse>('/api/study')).body;
    const oldSpells = first.subjects[0]!.task as SpellTask;

    // 16:00 МСК — начало следующей пары (слот 2).
    t.setNow(new Date('2026-12-14T13:00:00Z'));
    const second = (await t.get<StudyResponse>('/api/study')).body;
    expect(second.session.slot).toBe(2);
    expect(second.session.key).not.toBe(first.session.key);
    const newSpells = second.subjects[0]!.task as SpellTask;
    expect(newSpells.taskKey).not.toBe(oldSpells.taskKey);
    expect(second.subjects.every((s) => s.status === 'available')).toBe(true);

    const stale = await t.post<{ error: { code: string } }>('/api/study/spells/submit', {
      taskKey: oldSpells.taskKey,
      input: oldSpells.sequence.map((rune) => rune.id),
      elapsedMs: 0,
    });
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe('STUDY_CHANGED');

    const fresh = await t.post<StudyResult>('/api/study/spells/submit', {
      taskKey: newSpells.taskKey,
      input: newSpells.sequence.map((rune) => rune.id),
      elapsedMs: 14_000.5,
    });
    expect(fresh.status).toBe(200);
    expect(fresh.body.pointsAwarded).toBe(5);

    const unknown = await t.post<{ error: { code: string } }>('/api/study/alchemy/submit', { taskKey: 'x' });
    expect(unknown.status).toBe(404);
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
      { taskKey: spells.taskKey, input: spells.sequence.map((rune) => rune.id), elapsedMs: 0 },
      user,
    );
    expect(spellsResult.body).toMatchObject({ pointsAwarded: 10, coefficient: 1.9, personalPointsAwarded: 19 });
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
    expect(cup.body.player.weeklyPoints).toBe(15);
    expect(cup.body.player.personalWeeklyPoints).toBe(28.5);
    expect(cup.body.player.personalAllTimePoints).toBe(28.5);
    const me = await t.get<MeResponse>('/api/me', user);
    expect(me.body.player.personalPoints).toBe(28.5);
  });

  it('астрология повышает уровень за успех в соседней паре и сбрасывает серию после ошибки', async () => {
    const t = await makeApp();
    await completeOnboarding(t, 'astrotester');
    const first = (await t.get<StudyResponse>('/api/study', 'astrotester')).body;
    const levelFive = first.subjects[3]!.task as AstrologyTask;
    expect(levelFive.sequenceLength).toBe(5);
    expect(levelFive.timeLimitSec).toBe(30);

    const success = await t.post<StudyResult>(
      '/api/study/astrology/submit',
      { taskKey: levelFive.taskKey, input: levelFive.sequence, elapsedMs: 29_900 },
      'astrotester',
    );
    expect(success.body).toMatchObject({ score: 5, maxScore: 5, sequenceLength: 5, nextSequenceLength: 6 });

    t.setNow(new Date('2026-12-14T13:00:00Z'));
    const second = (await t.get<StudyResponse>('/api/study', 'astrotester')).body;
    const levelSix = second.subjects[3]!.task as AstrologyTask;
    expect(levelSix.sequenceLength).toBe(6);

    const wrongSequence = [...levelSix.sequence];
    wrongSequence[0] = levelSix.stars.find((star) => star.id !== wrongSequence[0])!.id;
    const failed = await t.post<StudyResult>(
      '/api/study/astrology/submit',
      { taskKey: levelSix.taskKey, input: wrongSequence, elapsedMs: 1000 },
      'astrotester',
    );
    expect(failed.body).toMatchObject({ score: 0, maxScore: 6, sequenceLength: 6, nextSequenceLength: 5 });

    t.setNow(new Date('2026-12-14T21:00:00Z'));
    const third = (await t.get<StudyResponse>('/api/study', 'astrotester')).body;
    expect((third.subjects[3]!.task as AstrologyTask).sequenceLength).toBe(5);
  });
});
