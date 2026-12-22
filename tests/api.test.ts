import { createHmac } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, type CreateAppOptions } from '../server/app';
import type { AppContext } from '../server/context';
import { cycleIndex } from '../server/time';
import { seededOptionOrder, shuffleChoiceQuestions } from '../server/game/quiz-order';
import type {
  BindReferralResponse,
  BuyChestResponse,
  BuyDustChestResponse,
  DailyPracticeResponse,
  DestroyItemResponse,
  HomeResponse,
  MeResponse,
  OpenChestResponse,
  PaymentStatusResponse,
  PracticeResult,
  PublicQuiz,
  ReferralsResponse,
  SortingResultResponse,
  StoryChapterResponse,
  StoryListResponse,
  WardrobeResponse,
  WeeklyPracticeResponse,
  WandResultResponse,
} from '../shared/types';

const TEST_BOT_TOKEN = '123456:API_TEST_TOKEN';

interface TestApp {
  app: FastifyInstance;
  ctx: AppContext;
  setNow: (date: Date) => void;
  setRng: (value: number) => void;
  get: <T>(url: string, user?: string) => Promise<{ status: number; body: T }>;
  post: <T>(url: string, payload?: unknown, user?: string) => Promise<{ status: number; body: T }>;
}

let active: FastifyInstance | null = null;

afterEach(async () => {
  if (active) {
    await active.close();
    active = null;
  }
});

async function makeApp(overrides: Partial<CreateAppOptions> = {}): Promise<TestApp> {
  let now = new Date('2026-12-14T09:00:00Z'); // понедельник, 12:00 МСК
  let rngValue = 0.01;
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
    rng: () => rngValue,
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
    ctx: created.ctx,
    setNow: (date: Date) => {
      now = date;
    },
    setRng: (value: number) => {
      rngValue = value;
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

function answerCorrect(ctx: AppContext, quiz: PublicQuiz, kind: 'daily' | 'weekly'): Record<string, number> {
  const bank = kind === 'daily' ? ctx.content.daily : ctx.content.weekly;
  const set = bank.find((entry) => entry.questions.some((q) => q.id === quiz.questions[0]?.id));
  if (!set) throw new Error('Набор вопросов не найден в контенте');
  const shuffled = new Map(shuffleChoiceQuestions(set.questions, quiz.key).map((q) => [q.id, q]));
  return Object.fromEntries(
    quiz.questions.map((q) => {
      const source = shuffled.get(q.id);
      if (!source) throw new Error(`Вопрос ${q.id} не найден`);
      return [q.id, source.correctIndex];
    }),
  );
}

async function completeOnboarding(t: TestApp, user = 'tester', options: { sortingOption?: 0 | 1 } = {}) {
  const post = <T>(url: string, payload?: unknown) => t.post<T>(url, payload, user);
  const get = <T>(url: string) => t.get<T>(url, user);
  const finalSortingOption = options.sortingOption ?? 1;
  const finalHouseSlug = finalSortingOption === 1 ? 'tumana' : 'vspolokh';
  const finalHouseName = finalSortingOption === 1 ? 'Морвейн' : 'Арденор';
  const letter = await post<MeResponse>('/api/onboarding/letter/read');
  expect(letter.status).toBe(200);
  expect(letter.body.player.stage).toBe('wand_test');

  // Сначала палочка: до завершения распределения ученика выбрать нельзя.
  const earlyCharacter = await post<{ error: { code: string } }>('/api/character', { characterId: 'alder' });
  expect(earlyCharacter.status).toBe(409);
  expect(earlyCharacter.body.error.code).toBe('STAGE_CONFLICT');

  const wandResponse = await get<{ quiz: PublicQuiz }>('/api/onboarding/wand');
  expect(wandResponse.status).toBe(200);
  expect(wandResponse.body.quiz.questions).toHaveLength(9);

  const wandSubmit = await post<WandResultResponse>('/api/onboarding/wand/submit', {
    answers: answerAll(wandResponse.body.quiz, 0),
  });
  expect(wandSubmit.status).toBe(200);
  expect(wandSubmit.body.wand.id).toBe('rowan-spark');
  expect(wandSubmit.body.confirmed).toBe(false);

  const beforeWandConfirm = await get<MeResponse>('/api/me');
  expect(beforeWandConfirm.body.player.stage).toBe('wand_result');
  const characterBeforeConfirm = await post<{ error: { code: string } }>('/api/character', { characterId: 'alder' });
  expect(characterBeforeConfirm.status).toBe(409);
  expect(characterBeforeConfirm.body.error.code).toBe('STAGE_CONFLICT');

  const retake = await post<WandResultResponse>('/api/onboarding/wand/submit', {
    answers: answerAll(wandResponse.body.quiz, 1),
  });
  expect(retake.body.wand.id).toBe('ash-star');

  const wandConfirm = await post<MeResponse>('/api/onboarding/wand/confirm');
  expect(wandConfirm.body.player.stage).toBe('sorting_test');

  const sortingResponse = await get<{ quiz: PublicQuiz }>('/api/onboarding/sorting');
  expect(sortingResponse.status).toBe(200);
  expect(sortingResponse.body.quiz.questions).toHaveLength(9);

  const sortingFirst = await post<SortingResultResponse>('/api/onboarding/sorting/submit', {
    answers: answerAll(sortingResponse.body.quiz, 0),
  });
  expect(sortingFirst.status).toBe(200);
  expect(sortingFirst.body.house.slug).toBe('vspolokh');
  expect(sortingFirst.body.scores[0]?.percent).toBeGreaterThanOrEqual(45);

  const sortingRetake = await post<SortingResultResponse>('/api/onboarding/sorting/submit', {
    answers: answerAll(sortingResponse.body.quiz, finalSortingOption),
  });
  expect(sortingRetake.status).toBe(200);
  expect(sortingRetake.body.house.slug).toBe(finalHouseSlug);

  const sortingConfirm = await post<MeResponse>('/api/onboarding/sorting/confirm');
  expect(sortingConfirm.status).toBe(200);
  expect(sortingConfirm.body.player.stage).toBe('character');
  expect(sortingConfirm.body.player.houseSlug).toBe(finalHouseSlug);
  expect(sortingConfirm.body.house?.name).toBe(finalHouseName);
  expect(sortingConfirm.body.starterWand?.id).toBe('ash-star');
  expect(sortingConfirm.body.unopenedChestsCount).toBe(1);
  expect(sortingConfirm.body.equipped.mantle?.id).toBe(`mantle-starter-${finalHouseSlug}`);
  expect(sortingConfirm.body.equipped.broom?.id).toBe('broom-starter');

  // После распределения доступны только два портрета своего дома.
  const housePortraits = t.ctx.content.characters.filter((c) => c.portrait && c.houseSlug === finalHouseSlug);
  const otherPortrait = t.ctx.content.characters.find((c) => c.portrait && c.houseSlug && c.houseSlug !== finalHouseSlug)!;
  const chosenPortrait = housePortraits[1]!;
  const lockedPortrait = housePortraits[0]!;
  const wrongHouseCharacter = await post<{ error: { code: string } }>('/api/character', { characterId: otherPortrait.id });
  expect(wrongHouseCharacter.status).toBe(400);
  expect(wrongHouseCharacter.body.error.code).toBe('CHARACTER_HOUSE_MISMATCH');
  const chosen = await post<MeResponse>('/api/character', { characterId: chosenPortrait.id });
  expect(chosen.status).toBe(200);
  expect(chosen.body.player.stage).toBe('ready');
  expect(chosen.body.character?.houseSlug).toBe(finalHouseSlug);
  const lockedCharacter = await post<{ error: { code: string } }>('/api/character', { characterId: lockedPortrait.id });
  expect(lockedCharacter.status).toBe(409);
  expect(lockedCharacter.body.error.code).toBe('CHARACTER_LOCKED');
  return chosen.body;
}

describe('API: полный игровой путь', () => {
  it('письмо → палочка → распределение → персонаж → практики → сюжет → сундуки → гардероб', async () => {
    const t = await makeApp();
    const { ctx } = t;

    // --- Здоровье и первый вход ---
    const health = await t.get<{ ok: boolean }>('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.ok).toBe(true);

    const me0 = await t.get<MeResponse>('/api/me');
    expect(me0.status).toBe(200);
    expect(me0.body.player.stage).toBe('letter');
    expect(me0.body.player.displayName).toBe('Тестер');
    expect(me0.body.houses).toHaveLength(4);
    expect(me0.body.gameDay).toBe('2026-12-14');
    expect(me0.body.weekKey).toBe('W2026-12-14');
    expect(me0.body.resetAt).toBe('2026-12-14T21:00:00.000Z');
    expect('welcomeChestId' in me0.body.config).toBe(false);

    // До онбординга игровые маршруты закрыты.
    const earlyDaily = await t.get<{ error: { code: string } }>('/api/practice/daily');
    expect(earlyDaily.status).toBe(409);
    expect(earlyDaily.body.error.code).toBe('ONBOARDING_NOT_COMPLETE');

    // --- Онбординг ---
    const ready = await completeOnboarding(t);

    // После подтверждения ответы палочки и дома зафиксированы.
    const lockedWand = await t.post<{ error: { code: string } }>('/api/onboarding/wand/submit', { answers: {} });
    expect(lockedWand.status).toBe(409);
    expect(lockedWand.body.error.code).toBe('WAND_LOCKED');
    const retakeWand = await t.get<{ error: { code: string } }>('/api/onboarding/wand');
    expect(retakeWand.status).toBe(409);

    const lockedSorting = await t.post<{ error: { code: string } }>('/api/onboarding/sorting/submit', { answers: {} });
    expect(lockedSorting.status).toBe(409);
    expect(lockedSorting.body.error.code).toBe('HOUSE_LOCKED');

    // Стартовая мантия и приветственный сундук выданы.
    const mantleId = 'mantle-starter-tumana';
    const invRow = ctx.db.prepare('SELECT quantity FROM inventory WHERE player_id = ? AND item_id = ?').get(ready.player.id, mantleId) as { quantity: number };
    expect(invRow.quantity).toBe(1);
    const equipRow = ctx.db.prepare("SELECT item_id FROM equipment WHERE player_id = ? AND slot = 'mantle'").get(ready.player.id) as { item_id: string };
    expect(equipRow.item_id).toBe(mantleId);
    const broomEquipRow = ctx.db.prepare("SELECT item_id FROM equipment WHERE player_id = ? AND slot = 'broom'").get(ready.player.id) as { item_id: string };
    expect(broomEquipRow.item_id).toBe('broom-starter');

    // --- День 1: ежедневная практика ---
    const daily1 = await t.get<DailyPracticeResponse>('/api/practice/daily');
    expect(daily1.status).toBe(200);
    expect(daily1.body.status).toBe('available');
    expect(daily1.body.quiz?.key).toBe('daily:2026-12-14');
    expect(daily1.body.quiz?.questions).toHaveLength(3);
    expect(daily1.body.quiz?.maxScore).toBe(10);
    expect(daily1.body.quiz?.questionPoints).toEqual([2, 3, 5]);
    const dailyLeakCheck = JSON.stringify(daily1.body.quiz);
    expect(dailyLeakCheck).not.toContain('correctIndex');
    expect(dailyLeakCheck).not.toContain('explanation');

    // Неполный ответ отклоняется.
    const incomplete = await t.post<{ error: { code: string } }>('/api/practice/daily/submit', {
      quizKey: daily1.body.quiz!.key,
      answers: {},
    });
    expect(incomplete.status).toBe(400);
    expect(incomplete.body.error.code).toBe('INCOMPLETE_ANSWERS');

    const day1Answers = answerCorrect(ctx, daily1.body.quiz!, 'daily');
    const day1Result = await t.post<PracticeResult>('/api/practice/daily/submit', {
      quizKey: daily1.body.quiz!.key,
      answers: day1Answers,
    });
    expect(day1Result.status).toBe(200);
    expect(day1Result.body.score).toBe(10);
    expect(day1Result.body.pointsAwarded).toBe(10);
    expect(day1Result.body.streakAfter).toBe(1);
    expect(day1Result.body.chestsGranted).toEqual([]);
    expect(day1Result.body.feedback).toHaveLength(3);
    expect(day1Result.body.feedback.every((f) => f.isCorrect)).toBe(true);

    // Повторная попытка за день невозможна.
    const day1Repeat = await t.post<{ error: { code: string } }>('/api/practice/daily/submit', {
      quizKey: daily1.body.quiz!.key,
      answers: day1Answers,
    });
    expect(day1Repeat.status).toBe(409);
    expect(day1Repeat.body.error.code).toBe('ALREADY_DONE');

    const dailyDone = await t.get<DailyPracticeResponse>('/api/practice/daily');
    expect(dailyDone.body.status).toBe('completed');
    expect(dailyDone.body.result?.score).toBe(10);
    expect(dailyDone.body.result?.feedback).toHaveLength(3);

    // --- Сюжет и награда пылью ---
    const storyList = await t.get<StoryListResponse>('/api/story');
    expect(storyList.status).toBe(200);
    expect(storyList.body.chapters.map((c) => c.unlocked)).toEqual([true, false, false, false]);
    expect(storyList.body.nextChapterId).toBe('ch01');

    const chapter1 = await t.get<StoryChapterResponse>('/api/story/ch01');
    expect(chapter1.status).toBe(200);
    expect(chapter1.body.blocks[1]?.text).toContain('Здравствуй, Тестер');
    expect(chapter1.body.blocks.some((block) => block.text.includes('{{'))).toBe(false);
    // До выбора исходы вариантов не раскрываются.
    expect(chapter1.body.choice.options.every((option) => !('outcome' in option))).toBe(true);

    const choose1 = await t.post<{ outcome: string; dustAwarded: number; dust: number }>('/api/story/ch01/choose', { choiceId: 'truth' });
    expect(choose1.status).toBe(200);
    expect(choose1.body.dustAwarded).toBe(15);
    expect(choose1.body.dust).toBe(15);
    expect(choose1.body.outcome).toContain('Магистр Вейн');

    const chooseAgain = await t.post<{ error: { code: string } }>('/api/story/ch01/choose', { choiceId: 'silence' });
    expect(chooseAgain.status).toBe(409);
    expect(chooseAgain.body.error.code).toBe('ALREADY_CHOSEN');

    const chapter1Done = await t.get<StoryChapterResponse>('/api/story/ch01');
    expect(chapter1Done.body.completed).toBe(true);
    expect(chapter1Done.body.selectedChoiceId).toBe('truth');
    expect(chapter1Done.body.choice.options.find((o) => o.id === 'truth')?.outcome).toBeTruthy();
    expect(chapter1Done.body.choice.options.find((o) => o.id === 'silence')?.outcome).toBeUndefined();

    const chapter2Locked = await t.get<StoryChapterResponse>('/api/story/ch02');
    expect(chapter2Locked.body.unlocked).toBe(false);
    expect(chapter2Locked.body.blocks).toEqual([]);
    const chooseLocked = await t.post<{ error: { code: string } }>('/api/story/ch02/choose', { choiceId: 'fear' });
    expect(chooseLocked.status).toBe(403);

    // --- Кубок и недельный практикум ---
    const cup1 = await t.get<{
      houses: { slug: string; totalPoints: number; activeMembers: number; average: number; rank: number }[];
      player: {
        weeklyPoints: number;
        weeklyRank: number | null;
        allTimePoints: number;
        houseTotalPoints: number;
        contributionShare: number;
      };
    }>('/api/house-cup');
    expect(cup1.status).toBe(200);
    const tumana1 = cup1.body.houses.find((h) => h.slug === 'tumana')!;
    expect(tumana1.totalPoints).toBe(10);
    expect(tumana1.activeMembers).toBe(1);
    expect(tumana1.average).toBe(10);
    expect(tumana1.rank).toBe(1);
    expect(cup1.body.player.weeklyPoints).toBe(10);
    expect(cup1.body.player.weeklyRank).toBe(1);
    expect(cup1.body.player.allTimePoints).toBe(10);
    expect(cup1.body.player.houseTotalPoints).toBe(10);
    expect(cup1.body.player.contributionShare).toBe(100);

    const weeklyLocked = await t.get<WeeklyPracticeResponse>('/api/practice/weekly');
    expect(weeklyLocked.body.status).toBe('locked');
    expect(weeklyLocked.body.practicesDone).toBe(1);
    expect(weeklyLocked.body.practicesRequired).toBe(3);
    expect(weeklyLocked.body.quiz).toBeUndefined();

    // --- День 2 ---
    t.setNow(new Date('2026-12-15T09:00:00Z'));
    const daily2 = await t.get<DailyPracticeResponse>('/api/practice/daily');
    expect(daily2.body.status).toBe('available');
    const daily2Submit = await t.post<PracticeResult>('/api/practice/daily/submit', {
      quizKey: daily2.body.quiz!.key,
      answers: answerCorrect(ctx, daily2.body.quiz!, 'daily'),
    });
    expect(daily2Submit.status).toBe(200);
    expect(daily2Submit.body.streakAfter).toBe(2);
    expect(daily2Submit.body.chestsGranted).toEqual([]);

    // --- День 3: серия из 3 дней даёт сундук ---
    t.setNow(new Date('2026-12-16T09:00:00Z'));
    const daily3 = await t.get<DailyPracticeResponse>('/api/practice/daily');
    const daily3Submit = await t.post<PracticeResult>('/api/practice/daily/submit', {
      quizKey: daily3.body.quiz!.key,
      answers: answerCorrect(ctx, daily3.body.quiz!, 'daily'),
    });
    expect(daily3Submit.status).toBe(200);
    expect(daily3Submit.body.streakAfter).toBe(3);
    expect(daily3Submit.body.chestsGranted).toEqual([
      { chestId: 'travel', name: 'Дорожный сундук', sourceLabel: 'Серия из 3 дней' },
    ]);

    const storyAfter3 = await t.get<StoryListResponse>('/api/story');
    expect(storyAfter3.body.chapters.map((c) => c.unlocked)).toEqual([true, true, false, false]);

    // --- Большой практикум ---
    const weekly = await t.get<WeeklyPracticeResponse>('/api/practice/weekly');
    expect(weekly.body.status).toBe('available');
    expect(weekly.body.quiz?.key).toBe('weekly:W2026-12-14');
    expect(weekly.body.quiz?.questions).toHaveLength(8);
    expect(weekly.body.quiz?.maxScore).toBe(16);
    expect(JSON.stringify(weekly.body.quiz)).not.toContain('correctIndex');

    const weeklySubmit = await t.post<PracticeResult>('/api/practice/weekly/submit', {
      quizKey: weekly.body.quiz!.key,
      answers: answerCorrect(ctx, weekly.body.quiz!, 'weekly'),
    });
    expect(weeklySubmit.status).toBe(200);
    expect(weeklySubmit.body.score).toBe(16);
    expect(weeklySubmit.body.chestsGranted).toEqual([
      { chestId: 'forged', name: 'Кованый сундук', sourceLabel: 'Большой практикум' },
    ]);

    const weeklyRepeat = await t.post<{ error: { code: string } }>('/api/practice/weekly/submit', {
      quizKey: weekly.body.quiz!.key,
      answers: answerCorrect(ctx, weekly.body.quiz!, 'weekly'),
    });
    expect(weeklyRepeat.status).toBe(409);
    expect(weeklyRepeat.body.error.code).toBe('ALREADY_DONE');

    // --- Главный экран ---
    const home = await t.get<HomeResponse>('/api/home');
    expect(home.status).toBe(200);
    expect(home.body.daily.status).toBe('completed');
    expect(home.body.daily.score).toBe(10);
    expect(home.body.weekly.status).toBe('completed');
    expect(home.body.weekly.score).toBe(16);
    expect(home.body.story.unlocked).toBe(2);
    expect(home.body.story.completed).toBe(1);
    expect(home.body.story.total).toBe(4);
    expect(home.body.story.next?.id).toBe('ch02');
    expect(home.body.cup.playerHouseRank).toBe(1);
    expect(home.body.cup.playerWeeklyPoints).toBe(46);
    expect(home.body.cup.standings).toHaveLength(4);
    expect(home.body.cup.standings.find((row) => row.slug === 'tumana')?.isPlayerHouse).toBe(true);
    expect(home.body.unopenedChestsCount).toBe(3);

    // --- Гардероб и сундуки ---
    const wardrobe0 = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(wardrobe0.status).toBe(200);
    expect(wardrobe0.body.unopened).toHaveLength(3);
    expect(wardrobe0.body.unopened.map((c) => c.chestId).sort()).toEqual(['forged', 'travel', 'travel']);
    expect(wardrobe0.body.starterWand.id).toBe('ash-star');
    expect(wardrobe0.body.equipment).toEqual({ hat: null, mantle: mantleId, wand: null, broom: 'broom-starter', pet: null });
    expect(wardrobe0.body.coefficient).toBe(1);
    // Базовый серый набор: 4 шляпы, мантия своего дома, 4 палочки, 4 метлы, 4 питомца.
    expect(wardrobe0.body.inventory).toHaveLength(17);
    expect(wardrobe0.body.inventory.filter((entry) => entry.equipped).map((entry) => entry.item.id).sort()).toEqual(
      [mantleId, 'broom-starter'].sort(),
    );
    expect(wardrobe0.body.chests.map((chest) => chest.entries.some((entry) => entry.itemId.startsWith('broom-')))).toEqual([true, true, true]);
    expect(wardrobe0.body.recentOpened).toEqual([]);
    expect(wardrobe0.body.chests).toHaveLength(3);

    const travelChests = wardrobe0.body.unopened.filter((c) => c.chestId === 'travel');
    const forgedChest = wardrobe0.body.unopened.find((c) => c.chestId === 'forged')!;

    // Первое открытие: random 0.001 → первый предмет таблицы (mantle-travel).
    t.setRng(0.001);
    const open1 = await t.post<OpenChestResponse>(`/api/chests/${travelChests[0]!.id}/open`);
    expect(open1.status).toBe(200);
    expect(open1.body.item.id).toBe('mantle-travel');
    expect(open1.body.isDuplicate).toBe(false);
    expect(open1.body.dustGained).toBe(0);
    expect(open1.body.dust).toBe(15);

    // Второе открытие того же типа — дубликат, превращается в пыль.
    const open2 = await t.post<OpenChestResponse>(`/api/chests/${travelChests[1]!.id}/open`);
    expect(open2.status).toBe(200);
    expect(open2.body.item.id).toBe('mantle-travel');
    expect(open2.body.isDuplicate).toBe(true);
    expect(open2.body.dustGained).toBe(12);
    expect(open2.body.dust).toBe(27);
    expect(open2.body.inventoryItem.quantity).toBe(2);

    const openAgain = await t.post<{ error: { code: string } }>(`/api/chests/${travelChests[1]!.id}/open`);
    expect(openAgain.status).toBe(409);
    expect(openAgain.body.error.code).toBe('CHEST_ALREADY_OPENED');

    // Кованый сундук: первый предмет таблицы — редкая шляпа «Морозный узор».
    const open3 = await t.post<OpenChestResponse>(`/api/chests/${forgedChest.id}/open`);
    expect(open3.status).toBe(200);
    expect(open3.body.item.id).toBe('frame-frost');
    expect(open3.body.item.type).toBe('hat');
    expect(open3.body.isDuplicate).toBe(false);

    // Чужой игрок не может открыть сундук: сначала он вообще не проходит по онбордингу.
    const strangerChest = await t.post<{ error: { code: string } }>(`/api/chests/${forgedChest.id}/open`, undefined, 'tester2');
    expect(strangerChest.status).toBe(409);
    expect(strangerChest.body.error.code).toBe('ONBOARDING_NOT_COMPLETE');

    // --- Гардероб: экипировка и запреты ---
    const equip = await t.post<{ equipment: Record<string, string | null> }>('/api/wardrobe/equip', {
      slot: 'mantle',
      itemId: 'mantle-travel',
    });
    expect(equip.status).toBe(200);
    expect(equip.body.equipment.mantle).toBe('mantle-travel');

    // Синяя мантия даёт ×1.1; обычные метла и остальные слоты бонуса не дают.
    const wardrobeAfterEquip = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(wardrobeAfterEquip.body.coefficient).toBe(1.1);

    const notOwned = await t.post<{ error: { code: string } }>('/api/wardrobe/equip', { slot: 'pet', itemId: 'pet-phoenix' });
    expect(notOwned.status).toBe(403);

    const wrongSlot = await t.post<{ error: { code: string } }>('/api/wardrobe/equip', { slot: 'pet', itemId: 'mantle-travel' });
    expect(wrongSlot.status).toBe(400);
    expect(wrongSlot.body.error.code).toBe('SLOT_MISMATCH');

    const nullMantle = await t.post<{ error: { code: string } }>('/api/wardrobe/equip', { slot: 'mantle', itemId: null });
    expect(nullMantle.status).toBe(400);
    expect(nullMantle.body.error.code).toBe('MANTLE_REQUIRED');

    const nullBroom = await t.post<{ error: { code: string } }>('/api/wardrobe/equip', { slot: 'broom', itemId: null });
    expect(nullBroom.status).toBe(400);
    expect(nullBroom.body.error.code).toBe('BROOM_REQUIRED');

    const broomMismatch = await t.post<{ error: { code: string } }>('/api/wardrobe/equip', { slot: 'broom', itemId: 'mantle-travel' });
    expect(broomMismatch.status).toBe(400);
    expect(broomMismatch.body.error.code).toBe('SLOT_MISMATCH');

    // Персонажа нельзя сменить после поступления — выбор один раз за игру.
    const relockCharacter = await t.post<{ error: { code: string } }>('/api/character', { characterId: 'casper' });
    expect(relockCharacter.status).toBe(409);
    expect(relockCharacter.body.error.code).toBe('CHARACTER_LOCKED');
    const stillAlder = await t.get<MeResponse>('/api/me');
    expect(stillAlder.body.character?.id).toBe('portrait-m2');

    const nullWand = await t.post<{ equipment: Record<string, string | null> }>('/api/wardrobe/equip', { slot: 'wand', itemId: null });
    expect(nullWand.status).toBe(200);
    expect(nullWand.body.equipment.wand).toBeNull();

    // --- Гарантия (pity) на уровне API ---
    const insert = ctx.db
      .prepare("INSERT INTO player_chests (player_id, chest_id, source_key, source_label, acquired_at) VALUES (?, 'forged', 'test:pity', 'Тест гарантии', ?)")
      .run(ready.player.id, new Date().toISOString());
    ctx.db
      .prepare(
        "INSERT INTO chest_pity (player_id, chest_id, counter, updated_at) VALUES (?, 'forged', 39, ?) ON CONFLICT(player_id, chest_id) DO UPDATE SET counter = 39",
      )
      .run(ready.player.id, new Date().toISOString());
    t.setRng(0.5);
    const pityOpen = await t.post<OpenChestResponse>(`/api/chests/${Number(insert.lastInsertRowid)}/open`);
    expect(pityOpen.status).toBe(200);
    expect(pityOpen.body.item.id).toBe('pet-phoenix');
    expect(pityOpen.body.item.rarity).toBe('mythic');
    expect(pityOpen.body.isDuplicate).toBe(false);
    const pityRow = ctx.db.prepare("SELECT counter FROM chest_pity WHERE player_id = ? AND chest_id = 'forged'").get(ready.player.id) as { counter: number };
    expect(pityRow.counter).toBe(0);

    const wardrobe1 = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(wardrobe1.body.dust).toBe(27);
    expect(wardrobe1.body.unopened).toEqual([]);
    expect(wardrobe1.body.equipment.mantle).toBe('mantle-travel');
    expect(wardrobe1.body.inventory.find((i) => i.item.id === 'mantle-travel')?.equipped).toBe(true);
    expect(wardrobe1.body.inventory.find((i) => i.item.id === mantleId)?.equipped).toBe(false);
    expect(wardrobe1.body.inventory.find((i) => i.item.id === 'pet-phoenix')?.quantity).toBe(1);
    expect(wardrobe1.body.recentOpened[0]?.itemId).toBe('pet-phoenix');

    // --- Обмен пыли на базовый сундук ---
    const poorBuy = await t.post<{ error: { code: string } }>('/api/wardrobe/dust-chest', { chestId: 'travel' });
    expect(poorBuy.status).toBe(400);
    expect(poorBuy.body.error.code).toBe('NOT_ENOUGH_DUST');

    // Начисляем пыль до 75: хватает на один сундук за 60.
    ctx.db.prepare('UPDATE players SET dust = 75 WHERE id = ?').run(ready.player.id);
    const bought = await t.post<BuyDustChestResponse>('/api/wardrobe/dust-chest', { chestId: 'travel' });
    expect(bought.status).toBe(200);
    expect(bought.body.price).toBe(60);
    expect(bought.body.dust).toBe(15);
    expect(bought.body.chest.chestId).toBe('travel');
    expect(bought.body.chest.sourceLabel).toBe('Обмен пыли');

    const afterBuy = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(afterBuy.body.dust).toBe(15);
    expect(afterBuy.body.unopened.map((c) => c.chestId)).toEqual(['travel']);
    expect(afterBuy.body.unopened[0]?.id).toBe(bought.body.chest.id);

    const poorBuyAgain = await t.post<{ error: { code: string } }>('/api/wardrobe/dust-chest', { chestId: 'travel' });
    expect(poorBuyAgain.status).toBe(400);
    expect(poorBuyAgain.body.error.code).toBe('NOT_ENOUGH_DUST');

    // --- Второй игрок изолирован ---
    const otherMe = await t.get<MeResponse>('/api/me', 'tester2');
    expect(otherMe.status).toBe(200);
    expect(otherMe.body.player.stage).toBe('letter');
    expect(otherMe.body.unopenedChestsCount).toBe(0);
    const otherCup = await t.get<{ error: { code: string } }>('/api/house-cup', 'tester2');
    expect(otherCup.status).toBe(409);

    // Второй игрок проходит онбординг и не может открыть чужой сундук.
    await completeOnboarding(t, 'tester2');
    const foreignChest = await t.post<{ error: { code: string } }>(`/api/chests/${forgedChest.id}/open`, undefined, 'tester2');
    expect(foreignChest.status).toBe(404);
  });

  it('стирает ненужные вещи в пыль с подтверждением правил и продаёт сундуки за пыль', async () => {
    const t = await makeApp();
    const ready = await completeOnboarding(t);
    t.ctx.db.prepare('UPDATE players SET dust = 0 WHERE id = ?').run(ready.player.id);
    const now = new Date().toISOString();
    const grant = (itemId: string, quantity = 1) =>
      t.ctx.db
        .prepare(
          `INSERT INTO inventory (player_id, item_id, quantity, first_acquired_at, last_acquired_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(player_id, item_id) DO UPDATE SET quantity = excluded.quantity`,
        )
        .run(ready.player.id, itemId, quantity, now, now);

    // Стартовая мантия дома и учебная метла защищены от стирания.
    const starterMantleId = ready.equipped.mantle!.id;
    const starterMantleDestroy = await t.post<{ error: { code: string } }>('/api/wardrobe/destroy', { itemId: starterMantleId });
    expect(starterMantleDestroy.status).toBe(400);
    expect(starterMantleDestroy.body.error.code).toBe('ITEM_NOT_DESTRUCTIBLE');
    const starterBroomDestroy = await t.post<{ error: { code: string } }>('/api/wardrobe/destroy', { itemId: 'broom-starter' });
    expect(starterBroomDestroy.status).toBe(400);
    expect(starterBroomDestroy.body.error.code).toBe('ITEM_NOT_DESTRUCTIBLE');

    // Обычную (серую) вещь не из стартовых можно стереть в пыль — и она не вернётся.
    const commonHat = t.ctx.content.items.find((item) => item.type === 'hat' && item.rarity === 'common')!;
    const commonDestroy = await t.post<DestroyItemResponse>('/api/wardrobe/destroy', { itemId: commonHat.id });
    expect(commonDestroy.status).toBe(200);
    expect(commonDestroy.body).toMatchObject({ dustGained: 5, dust: 5, remaining: 0 });
    const afterCommon = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(afterCommon.body.inventory.some((entry) => entry.item.id === commonHat.id)).toBe(false);

    // Надетую единственную копию нельзя стереть, пока она надета.
    grant('mantle-travel');
    expect((await t.post('/api/wardrobe/equip', { slot: 'mantle', itemId: 'mantle-travel' })).status).toBe(200);
    const equippedDestroy = await t.post<{ error: { code: string } }>('/api/wardrobe/destroy', { itemId: 'mantle-travel' });
    expect(equippedDestroy.status).toBe(409);
    expect(equippedDestroy.body.error.code).toBe('ITEM_EQUIPPED');

    expect((await t.post('/api/wardrobe/equip', { slot: 'mantle', itemId: starterMantleId })).status).toBe(200);
    const rareDestroy = await t.post<DestroyItemResponse>('/api/wardrobe/destroy', { itemId: 'mantle-travel' });
    expect(rareDestroy.status).toBe(200);
    expect(rareDestroy.body).toMatchObject({ dustGained: 12, dust: 17, remaining: 0 });

    // Дубликат надетой вещи стереть можно — сама вещь остаётся надетой.
    grant('broom-azure', 2);
    expect((await t.post('/api/wardrobe/equip', { slot: 'broom', itemId: 'broom-azure' })).status).toBe(200);
    const duplicateDestroy = await t.post<DestroyItemResponse>('/api/wardrobe/destroy', { itemId: 'broom-azure' });
    expect(duplicateDestroy.status).toBe(200);
    expect(duplicateDestroy.body).toMatchObject({ dustGained: 12, dust: 29, remaining: 1 });
    const afterDestroy = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(afterDestroy.body.dust).toBe(29);
    expect(afterDestroy.body.equipment.broom).toBe('broom-azure');
    expect(afterDestroy.body.inventory.find((entry) => entry.item.id === 'broom-azure')?.quantity).toBe(1);
    expect(afterDestroy.body.inventory.some((entry) => entry.item.id === 'mantle-travel')).toBe(false);

    // Мифическая вещь даёт 200 пыли; накопленного хватает на «Звёздный сундук» за 500.
    grant('pet-phoenix');
    const mythicDestroy = await t.post<DestroyItemResponse>('/api/wardrobe/destroy', { itemId: 'pet-phoenix' });
    expect(mythicDestroy.status).toBe(200);
    expect(mythicDestroy.body).toMatchObject({ dustGained: 200, dust: 229, remaining: 0 });
    t.ctx.db.prepare('UPDATE players SET dust = 510 WHERE id = ?').run(ready.player.id);

    const notOffered = await t.post<{ error: { code: string } }>('/api/wardrobe/dust-chest', { chestId: 'unknown' });
    expect(notOffered.status).toBe(400);
    expect(notOffered.body.error.code).toBe('CHEST_NOT_OFFERED');
    const boughtStellar = await t.post<BuyDustChestResponse>('/api/wardrobe/dust-chest', { chestId: 'stellar' });
    expect(boughtStellar.status).toBe(200);
    expect(boughtStellar.body).toMatchObject({ price: 500, dust: 10 });
    expect(boughtStellar.body.chest.chestId).toBe('stellar');

    const missing = await t.post<{ error: { code: string } }>('/api/wardrobe/destroy', { itemId: 'pet-phoenix' });
    expect(missing.status).toBe(404);
  });

  it('недельные лимиты обмена пыли: кованый 3 раза, звёздный 1 раз, дорожный без лимита', async () => {
    const t = await makeApp();
    const ready = await completeOnboarding(t);
    t.ctx.db.prepare('UPDATE players SET dust = 100000 WHERE id = ?').run(ready.player.id);

    // Дорожный сундук без недельного лимита.
    for (let i = 0; i < 4; i += 1) {
      const travel = await t.post<BuyDustChestResponse>('/api/wardrobe/dust-chest', { chestId: 'travel' });
      expect(travel.status).toBe(200);
      expect(travel.body.price).toBe(60);
    }

    // Кованый — не больше 3 раз за неделю, цена 150.
    for (let i = 0; i < 3; i += 1) {
      const forged = await t.post<BuyDustChestResponse>('/api/wardrobe/dust-chest', { chestId: 'forged' });
      expect(forged.status).toBe(200);
      expect(forged.body).toMatchObject({ price: 150, dust: 100000 - 4 * 60 - (i + 1) * 150 });
      expect(forged.body.chest.chestId).toBe('forged');
    }
    const forgedLimit = await t.post<{ error: { code: string } }>('/api/wardrobe/dust-chest', { chestId: 'forged' });
    expect(forgedLimit.status).toBe(409);
    expect(forgedLimit.body.error.code).toBe('DUST_CHEST_LIMIT');

    // Звёздный — не больше 1 раза за неделю, цена 500.
    const stellar = await t.post<BuyDustChestResponse>('/api/wardrobe/dust-chest', { chestId: 'stellar' });
    expect(stellar.status).toBe(200);
    expect(stellar.body).toMatchObject({ price: 500 });
    const stellarLimit = await t.post<{ error: { code: string } }>('/api/wardrobe/dust-chest', { chestId: 'stellar' });
    expect(stellarLimit.status).toBe(409);
    expect(stellarLimit.body.error.code).toBe('DUST_CHEST_LIMIT');

    const wardrobe = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(wardrobe.body.dustChestUsage.forged).toEqual({
      used: 3,
      weeklyLimit: 3,
      remaining: 0,
      resetAt: '2026-12-20T21:00:00.000Z',
    });
    expect(wardrobe.body.dustChestUsage.stellar).toEqual({
      used: 1,
      weeklyLimit: 1,
      remaining: 0,
      resetAt: '2026-12-20T21:00:00.000Z',
    });
    expect(wardrobe.body.dustChestUsage.travel).toEqual({
      used: 4,
      weeklyLimit: null,
      remaining: null,
      resetAt: null,
    });

    // Новая неделя (понедельник по Москве) — лимиты сбрасываются.
    t.setNow(new Date('2026-12-21T09:00:00Z'));
    const forgedNextWeek = await t.post<BuyDustChestResponse>('/api/wardrobe/dust-chest', { chestId: 'forged' });
    expect(forgedNextWeek.status).toBe(200);
    const stellarNextWeek = await t.post<BuyDustChestResponse>('/api/wardrobe/dust-chest', { chestId: 'stellar' });
    expect(stellarNextWeek.status).toBe(200);
    const wardrobeNextWeek = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(wardrobeNextWeek.body.dustChestUsage.forged?.used).toBe(1);
    expect(wardrobeNextWeek.body.dustChestUsage.stellar?.used).toBe(1);
  });

  it('ник в игре берётся из имени (first_name), а не из логина', async () => {
    const t = await makeApp();
    const demo = await t.app.inject({
      method: 'GET',
      url: '/api/me',
      headers: { 'x-demo-user': 'ivan', 'x-demo-name': encodeURIComponent('Иван') },
    });
    expect(demo.statusCode).toBe(200);
    const demoMe = demo.json() as MeResponse;
    expect(demoMe.player.firstName).toBe('Иван');
    expect(demoMe.player.displayName).toBe('Иван');
    expect(demoMe.player.username).toBe('demo_ivan');
  });

  it('очки не начисляются дважды и лидерборд считает средний вклад активных', async () => {
    const t = await makeApp({ demoSeed: true });
    const ready = await completeOnboarding(t);
    const daily = await t.get<DailyPracticeResponse>('/api/practice/daily');
    const result = await t.post<PracticeResult>('/api/practice/daily/submit', {
      quizKey: daily.body.quiz!.key,
      answers: answerCorrect(t.ctx, daily.body.quiz!, 'daily'),
    });
    expect(result.status).toBe(200);

    // Демо-соседи добавлены только для демо-режима; средний вклад считается по активным.
    const cup = await t.get<{
      houses: { slug: string; name: string; totalPoints: number; activeMembers: number; average: number; rank: number; topContributors: { name: string; points: number; isPlayer: boolean }[] }[];
      player: { weeklyPoints: number; allTimePoints: number; houseTotalPoints: number; contributionShare: number };
    }>('/api/house-cup');
    const tumana = cup.body.houses.find((h) => h.slug === 'tumana')!;
    // 34 + 26 + 14 у демо-учеников + 10 у игрока = 84; активных 4 → 21.
    expect(tumana.totalPoints).toBe(84);
    expect(tumana.activeMembers).toBe(4);
    expect(tumana.average).toBe(21);
    expect(cup.body.player.weeklyPoints).toBe(10);
    expect(cup.body.player.allTimePoints).toBe(10);
    expect(cup.body.player.houseTotalPoints).toBe(84);
    expect(cup.body.player.contributionShare).toBe(11.9);
    expect(tumana.topContributors.map((c) => c.name)).toContain('Тестер');
    expect(tumana.topContributors[0]?.name).toBe('Лада');
    // Дома всегда идут в фиксированном порядке: Арденор, Терранор, Астровин, Морвейн.
    expect(cup.body.houses.map((h) => h.name)).toEqual(['Арденор', 'Терранор', 'Астровин', 'Морвейн']);
    expect(cup.body.houses.map((h) => h.rank)).toEqual([1, 3, 2, 4]);

    const ledgerCount = (t.ctx.db.prepare('SELECT COUNT(*) AS count FROM point_ledger WHERE player_id = ?').get(ready.player.id) as { count: number }).count;
    expect(ledgerCount).toBe(1);
  });

  it('покупка сундука за Telegram Stars в демо-режиме и идемпотентный вебхук оплаты', async () => {
    const t = await makeApp();
    const ready = await completeOnboarding(t);

    const wardrobe0 = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(wardrobe0.body.unopened).toHaveLength(1);
    const travelOdds = wardrobe0.body.chests.find((chest) => chest.id === 'travel')!;
    expect(travelOdds.rarityOdds).toEqual([
      { rarity: 'common', percent: 80 },
      { rarity: 'rare', percent: 17.5 },
      { rarity: 'epic', percent: 2 },
      { rarity: 'mythic', percent: 0.5 },
    ]);
    expect(Object.keys(travelOdds.entries[0]!)).toEqual(['itemId', 'percent']);
    expect(wardrobe0.body.chests.find((chest) => chest.id === 'forged')!.rarityOdds).toEqual([
      { rarity: 'rare', percent: 80 },
      { rarity: 'epic', percent: 15 },
      { rarity: 'mythic', percent: 5 },
    ]);
    expect(wardrobe0.body.chests.find((chest) => chest.id === 'stellar')!.rarityOdds).toEqual([
      { rarity: 'epic', percent: 80 },
      { rarity: 'mythic', percent: 20 },
    ]);

    // В демо-режиме вне Telegram покупка сразу выдаёт сундук.
    const buy = await t.post<BuyChestResponse>('/api/payments/chest', { chestId: 'forged' });
    expect(buy.status).toBe(200);
    expect(buy.body).toMatchObject({ mode: 'demo', chestId: 'forged', chestName: 'Кованый сундук', stars: 49 });
    const payment = await t.get<PaymentStatusResponse>(`/api/payments/${buy.body.paymentId}`);
    expect(payment.status).toBe(200);
    expect(payment.body).toMatchObject({ chestId: 'forged', stars: 49, status: 'paid', granted: true });
    await completeOnboarding(t, 'tester2');
    const foreignPayment = await t.get<{ error: { code: string } }>(`/api/payments/${buy.body.paymentId}`, 'tester2');
    expect(foreignPayment.status).toBe(404);

    const notOffered = await t.post<{ error: { code: string } }>('/api/payments/chest', { chestId: 'travel' });
    expect(notOffered.status).toBe(400);
    expect(notOffered.body.error.code).toBe('CHEST_NOT_OFFERED');
    const unknown = await t.post<{ error: { code: string } }>('/api/payments/chest', { chestId: 'unknown' });
    expect(unknown.status).toBe(400);

    const wardrobe1 = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(wardrobe1.body.unopened.filter((entry) => entry.chestId === 'forged')).toHaveLength(1);
    expect(wardrobe1.body.unopened.find((entry) => entry.chestId === 'forged')?.sourceLabel).toBe('Покупка за Telegram Stars');

    // Вебхук successful_payment: платёж отмечается оплаченным, сундук выдаётся ровно один раз.
    const nowIso = new Date().toISOString();
    t.ctx.db
      .prepare(
        `INSERT INTO payments (player_id, chest_id, stars, status, payload, created_at)
         VALUES (?, 'stellar', 299, 'pending', 'chest:test-webhook', ?)`,
      )
      .run(ready.player.id, nowIso);
    const update = {
      update_id: 100,
      message: {
        chat: { id: 123 },
        successful_payment: {
          currency: 'XTR',
          total_amount: 299,
          invoice_payload: 'chest:test-webhook',
          telegram_payment_charge_id: 'charge-test-1',
          provider_payment_charge_id: 'provider-1',
        },
      },
    };
    const hook1 = await t.app.inject({ method: 'POST', url: '/api/telegram/webhook', payload: update });
    expect(hook1.statusCode).toBe(200);
    const hook2 = await t.app.inject({ method: 'POST', url: '/api/telegram/webhook', payload: update });
    expect(hook2.statusCode).toBe(200);
    const stellarRows = t.ctx.db
      .prepare("SELECT COUNT(*) AS count FROM player_chests WHERE player_id = ? AND chest_id = 'stellar'")
      .get(ready.player.id) as { count: number };
    expect(stellarRows.count).toBe(1);
    const paidRow = t.ctx.db.prepare("SELECT status, telegram_payment_charge_id FROM payments WHERE payload = 'chest:test-webhook'").get() as {
      status: string;
      telegram_payment_charge_id: string;
    };
    expect(paidRow).toEqual({ status: 'paid', telegram_payment_charge_id: 'charge-test-1' });

    // Некорректный pre_checkout_query обрабатывается без падения (в демо-режиме без токена бота).
    const preCheckout = await t.app.inject({
      method: 'POST',
      url: '/api/telegram/webhook',
      payload: { update_id: 101, pre_checkout_query: { id: 'q1', currency: 'XTR', total_amount: 1, invoice_payload: 'unknown' } },
    });
    expect(preCheckout.statusCode).toBe(200);
  });

  it('рефералы: привязка по коду, 25 очков друга → один «Кованый сундук» пригласившему, список приглашённых', async () => {
    const t = await makeApp();
    const inviter = await completeOnboarding(t, 'tester');

    const referrals0 = await t.get<ReferralsResponse>('/api/referrals');
    expect(referrals0.status).toBe(200);
    expect(referrals0.body.code).toMatch(/^[a-z0-9]{4,64}$/);
    expect(referrals0.body.link).toBe(`http://localhost:5173/?ref=${referrals0.body.code}`);
    expect(referrals0.body.thresholdPoints).toBe(25);
    expect(referrals0.body.rewardChestId).toBe('forged');
    expect(referrals0.body.rewardChestName).toBe('Кованый сундук');
    expect(referrals0.body.invited).toEqual([]);
    const code = referrals0.body.code;

    // Сам себя пригласить нельзя; неизвестный код отклоняется.
    const selfBind = await t.post<BindReferralResponse>('/api/referrals/bind', { code });
    expect(selfBind.status).toBe(200);
    expect(selfBind.body).toEqual({ bound: false, reason: 'self' });
    const unknownBind = await t.post<BindReferralResponse>('/api/referrals/bind', { code: 'zzzzzzzz' }, 'tester2');
    expect(unknownBind.body).toEqual({ bound: false, reason: 'unknown_code' });

    // Новый игрок tester2 привязывается до онбординга; повторная привязка невозможна.
    const bind = await t.post<BindReferralResponse>('/api/referrals/bind', { code }, 'tester2');
    expect(bind.status).toBe(200);
    expect(bind.body).toEqual({ bound: true, reason: 'bound' });
    const bindAgain = await t.post<BindReferralResponse>('/api/referrals/bind', { code }, 'tester2');
    expect(bindAgain.body).toEqual({ bound: false, reason: 'already_bound' });

    // Приглашённый проходит онбординг и попадает на другой факультет (Арденор, а не Морвейн).
    const invitee = await completeOnboarding(t, 'tester2', { sortingOption: 0 });
    expect(invitee.player.houseSlug).toBe('vspolokh');
    expect(invitee.player.houseSlug).not.toBe(inviter.player.houseSlug);

    const submitDaily = async (user: string) => {
      const quiz = await t.get<DailyPracticeResponse>('/api/practice/daily', user);
      expect(quiz.body.quiz).toBeDefined();
      const result = await t.post<PracticeResult>(
        '/api/practice/daily/submit',
        { quizKey: quiz.body.quiz!.key, answers: answerCorrect(t.ctx, quiz.body.quiz!, 'daily') },
        user,
      );
      expect(result.status).toBe(200);
      expect(result.body.pointsAwarded).toBe(10);
    };

    // День 1: 10 очков — награды ещё нет.
    await submitDaily('tester2');
    const refs1 = await t.get<ReferralsResponse>('/api/referrals');
    expect(refs1.body.invited).toHaveLength(1);
    expect(refs1.body.invited[0]).toMatchObject({
      displayName: 'Тестер Два',
      houseSlug: 'vspolokh',
      houseName: 'Арденор',
      points: 10,
      rewardGranted: false,
    });

    // День 2: 20 очков — награды ещё нет.
    t.setNow(new Date('2026-12-15T09:00:00Z'));
    await submitDaily('tester2');
    let inviterWardrobe = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(inviterWardrobe.body.unopened.filter((entry) => entry.chestId === 'forged')).toHaveLength(0);

    // День 3: 30 очков ≥ 25 — пригласивший получает один «Кованый сундук».
    t.setNow(new Date('2026-12-16T09:00:00Z'));
    await submitDaily('tester2');
    const refs3 = await t.get<ReferralsResponse>('/api/referrals');
    expect(refs3.body.invited[0]).toMatchObject({ points: 30, rewardGranted: true });
    expect(refs3.body.rewardedCount).toBe(1);
    expect(refs3.body.totalInvited).toBe(1);
    inviterWardrobe = await t.get<WardrobeResponse>('/api/wardrobe');
    const forgedChests = inviterWardrobe.body.unopened.filter((entry) => entry.chestId === 'forged');
    expect(forgedChests).toHaveLength(1);
    expect(forgedChests[0]?.sourceLabel).toBe('Друг набрал 25 очков');

    // День 4: очки растут, но награда за того же друга повторно не выдаётся.
    t.setNow(new Date('2026-12-17T09:00:00Z'));
    await submitDaily('tester2');
    inviterWardrobe = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(inviterWardrobe.body.unopened.filter((entry) => entry.chestId === 'forged')).toHaveLength(1);
    const refs4 = await t.get<ReferralsResponse>('/api/referrals');
    expect(refs4.body.invited[0]?.points).toBe(40);
    expect(refs4.body.rewardedCount).toBe(1);

    // У приглашённого своя вкладка «Друзья» пуста — его награда только у пригласившего.
    const inviteeRefs = await t.get<ReferralsResponse>('/api/referrals', 'tester2');
    expect(inviteeRefs.status).toBe(200);
    expect(inviteeRefs.body.invited).toEqual([]);
    expect(inviteeRefs.body.code).not.toBe(code);
  });

  it('закрывает API без Telegram initData, когда DEMO_MODE выключен', async () => {
    let now = new Date('2026-12-19T10:00:00Z');
    const created = await createApp({
      dbPath: ':memory:',
      demoMode: false,
      demoSeed: false,
      botToken: TEST_BOT_TOKEN,
      webhookSecret: 'secret',
      appUrl: 'https://academy.example',
      serveStatic: false,
      logger: false,
      clock: () => now,
    });
    active = created.app;

    const unauth = await created.app.inject({ method: 'GET', url: '/api/me' });
    expect(unauth.statusCode).toBe(401);

    const authDate = Math.floor(now.getTime() / 1000);
    const params = new URLSearchParams();
    params.set('query_id', 'AAHdF6IQAAAAAN0XohDhrOrc');
    params.set('user', JSON.stringify({ id: 777000111, first_name: 'Иван', username: 'ivan_test' }));
    params.set('auth_date', String(authDate));
    const dataCheckString = [...params.entries()]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');
    const secretKey = createHmac('sha256', 'WebAppData').update(TEST_BOT_TOKEN).digest();
    params.set('hash', createHmac('sha256', secretKey).update(dataCheckString).digest('hex'));

    const authed = await created.app.inject({ method: 'GET', url: '/api/me', headers: { 'x-telegram-init-data': params.toString() } });
    expect(authed.statusCode).toBe(200);
    expect((authed.json() as MeResponse).player.displayName).toBe('Иван');
    expect((authed.json() as MeResponse).player.firstName).toBe('Иван');

    const bad = await created.app.inject({ method: 'GET', url: '/api/me', headers: { 'x-telegram-init-data': params.toString().replace('777000111', '777000112') } });
    expect(bad.statusCode).toBe(401);

    // Вебхук без секрета отклоняется.
    const webhook = await created.app.inject({ method: 'POST', url: '/api/telegram/webhook', payload: { update_id: 1 } });
    expect(webhook.statusCode).toBe(401);
    void now;
  });
});
