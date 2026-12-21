import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, type CreateAppOptions } from '../server/app';
import type { AppContext } from '../server/context';
import type {
  HerbologyTask,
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
  it('выдаёт три занятия текущей пары и не раскрывает правильные ответы', async () => {
    const t = await makeApp();
    await completeOnboarding(t);

    const study = await t.get<StudyResponse>('/api/study');
    expect(study.status).toBe(200);
    expect(study.body.session.slot).toBe(1);
    expect(study.body.session.totalSlots).toBe(3);
    expect(study.body.session.endsAt).toBe('2026-12-14T13:00:00.000Z');
    expect(study.body.subjects.map((s) => s.subject)).toEqual(['spells', 'potion', 'herbology']);
    expect(study.body.subjects.every((s) => s.status === 'available' && Boolean(s.task))).toBe(true);

    const spells = study.body.subjects[0]!.task as SpellTask;
    expect(spells.sequence).toHaveLength(t.ctx.content.study.spells.sequenceLength);
    expect(spells.sequence.every((rune) => spells.runes.some((entry) => entry.id === rune.id))).toBe(true);

    const potion = study.body.subjects[1]!.task as PotionTask;
    expect(potion.recipe).toHaveLength(4);
    expect(potion.board).toHaveLength(8);
    expect(potion.board.slice(0, 0)).toEqual([]);
    expect(potion.recipe.every((ingredient) => potion.board.some((tile) => tile.id === ingredient.id))).toBe(true);

    const herbology = study.body.subjects[2]!.task as HerbologyTask;
    expect(herbology.plants).toHaveLength(6);
    expect(herbology.baskets).toHaveLength(3);
    // Правильная корзина не уходит клиенту.
    expect(herbology.plants.every((plant) => !('basket' in plant))).toBe(true);
    expect(JSON.stringify(study.body)).not.toContain('"basket"');

    // Задание детерминировано: повторный запрос отдаёт те же условия.
    const again = await t.get<StudyResponse>('/api/study');
    expect((again.body.subjects[0]!.task as SpellTask).sequence.map((r) => r.id)).toEqual(spells.sequence.map((r) => r.id));
    expect((again.body.subjects[1]!.task as PotionTask).recipe.map((r) => r.id)).toEqual(potion.recipe.map((r) => r.id));
  });

  it('принимает решения, начисляет очки дому один раз и учитывает занятия в Кубке', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const study = (await t.get<StudyResponse>('/api/study')).body;
    const [spellsState, potionState, herbologyState] = study.subjects;
    const spells = spellsState!.task as SpellTask;
    const potion = potionState!.task as PotionTask;
    const herbology = herbologyState!.task as HerbologyTask;

    // Заклинания: точная последовательность → 2 очка.
    const spellsResult = await t.post<StudyResult>('/api/study/spells/submit', {
      taskKey: spells.taskKey,
      input: spells.sequence.map((rune) => rune.id),
    });
    expect(spellsResult.status).toBe(200);
    expect(spellsResult.body).toMatchObject({ subject: 'spells', score: 2, maxScore: 2, pointsAwarded: 2, correctCount: 4, totalCount: 4 });

    // Повторно то же занятие не принимается.
    const spellsRepeat = await t.post<{ error: { code: string } }>('/api/study/spells/submit', {
      taskKey: spells.taskKey,
      input: spells.sequence.map((rune) => rune.id),
    });
    expect(spellsRepeat.status).toBe(409);
    expect(spellsRepeat.body.error.code).toBe('ALREADY_DONE');

    // Зельеварение: рецепт + помешали → 3 очка.
    const potionResult = await t.post<StudyResult>('/api/study/potion/submit', {
      taskKey: potion.taskKey,
      collected: potion.recipe.map((ingredient) => ingredient.id),
      stirred: true,
    });
    expect(potionResult.status).toBe(200);
    expect(potionResult.body).toMatchObject({ subject: 'potion', score: 3, maxScore: 3, pointsAwarded: 3, correctCount: 4, totalCount: 4 });

    // Травология: все травы в свои корзины → 2 очка.
    const basketByPlant = new Map(t.ctx.content.study.herbology.plants.map((plant) => [plant.id, plant.basket]));
    const answers = Object.fromEntries(herbology.plants.map((plant) => [plant.id, basketByPlant.get(plant.id)!]));
    const herbologyResult = await t.post<StudyResult>('/api/study/herbology/submit', {
      taskKey: herbology.taskKey,
      answers,
    });
    expect(herbologyResult.status).toBe(200);
    expect(herbologyResult.body).toMatchObject({ subject: 'herbology', score: 2, maxScore: 2, pointsAwarded: 2, correctCount: 6, totalCount: 6 });

    // В журнале — причина study, всего 7 очков дому.
    const ledger = t.ctx.db
      .prepare("SELECT delta, week_key FROM point_ledger WHERE reason = 'study' ORDER BY id")
      .all() as unknown as { delta: number; week_key: string }[];
    expect(ledger.map((row) => row.delta)).toEqual([2, 3, 2]);
    expect(ledger.every((row) => row.week_key === 'W2026-12-14')).toBe(true);

    // Кубок: занятия дают очки дому, а ученик считается активным даже без практики дня.
    const cup = await t.get<HouseCupResponse>('/api/house-cup');
    expect(cup.status).toBe(200);
    const ownHouse = cup.body.houses.find((row) => row.isPlayerHouse)!;
    expect(ownHouse.totalPoints).toBe(7);
    expect(ownHouse.activeMembers).toBe(1);
    expect(ownHouse.average).toBe(7);
    expect(cup.body.player.weeklyPoints).toBe(7);
    expect(cup.body.player.allTimePoints).toBe(7);

    const done = await t.get<StudyResponse>('/api/study');
    expect(done.body.subjects.every((s) => s.status === 'completed' && !s.task && Boolean(s.result))).toBe(true);
    expect(done.body.subjects.map((s) => s.result?.pointsAwarded)).toEqual([2, 3, 2]);
  });

  it('начисляет частичные очки и сохраняет результат при ошибках', async () => {
    const t = await makeApp();
    await completeOnboarding(t, 'tester2');
    const study = (await t.get<StudyResponse>('/api/study', 'tester2')).body;
    const spells = study.subjects[0]!.task as SpellTask;
    const potion = study.subjects[1]!.task as PotionTask;
    const herbology = study.subjects[2]!.task as HerbologyTask;

    // Заклинания: 3 из 4 верных позиций → 1 очко (max-1).
    const wrongSpells = spells.sequence.map((rune, index) => (index === 0 ? spells.runes.find((r) => r.id !== rune.id)!.id : rune.id));
    const spellsResult = await t.post<StudyResult>('/api/study/spells/submit', { taskKey: spells.taskKey, input: wrongSpells }, 'tester2');
    expect(spellsResult.status).toBe(200);
    expect(spellsResult.body).toMatchObject({ score: 1, correctCount: 3, totalCount: 4, pointsAwarded: 1 });

    // Зельеварение: верный рецепт, но не помешали → 0 очков.
    const potionResult = await t.post<StudyResult>(
      '/api/study/potion/submit',
      { taskKey: potion.taskKey, collected: potion.recipe.map((ingredient) => ingredient.id), stirred: false },
      'tester2',
    );
    expect(potionResult.status).toBe(200);
    expect(potionResult.body).toMatchObject({ score: 0, pointsAwarded: 0, correctCount: 4 });

    // Травология: 4 из 6 верных → 1 очко (max-1).
    const basketByPlant = new Map(t.ctx.content.study.herbology.plants.map((plant) => [plant.id, plant.basket]));
    const baskets = herbology.baskets.map((basket) => basket.id);
    const answers: Record<string, string> = {};
    herbology.plants.forEach((plant, index) => {
      const correct = basketByPlant.get(plant.id)!;
      answers[plant.id] = index < 2 ? baskets.find((id) => id !== correct)! : correct;
    });
    const herbologyResult = await t.post<StudyResult>('/api/study/herbology/submit', { taskKey: herbology.taskKey, answers }, 'tester2');
    expect(herbologyResult.status).toBe(200);
    expect(herbologyResult.body).toMatchObject({ score: 1, correctCount: 4, totalCount: 6, pointsAwarded: 1 });

    const cup = await t.get<HouseCupResponse>('/api/house-cup', 'tester2');
    const ownHouse = cup.body.houses.find((row) => row.isPlayerHouse)!;
    // tester2 прошёл распределение ответами 0 → дом vspolokh; 1 + 0 + 1 = 2 очка.
    expect(ownHouse.totalPoints).toBe(2);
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
    });
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe('STUDY_CHANGED');

    const fresh = await t.post<StudyResult>('/api/study/spells/submit', {
      taskKey: newSpells.taskKey,
      input: newSpells.sequence.map((rune) => rune.id),
    });
    expect(fresh.status).toBe(200);
    expect(fresh.body.pointsAwarded).toBe(2);

    const unknown = await t.post<{ error: { code: string } }>('/api/study/alchemy/submit', { taskKey: 'x' });
    expect(unknown.status).toBe(404);
  });
});
