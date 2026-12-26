import { createHmac } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, type CreateAppOptions } from '../server/app';
import type { AppContext } from '../server/context';
import { seededOptionOrder } from '../server/game/quiz-order';
import type {
  BindReferralResponse,
  BuyChestResponse,
  CollectionResponse,
  DailyTasksResponse,
  HomeResponse,
  HouseCupResponse,
  HouseSlug,
  MeResponse,
  OpenChestResponse,
  PaymentStatusResponse,
  PublicQuiz,
  ReferralsResponse,
  SortingResultResponse,
  WardrobeResponse,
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

async function completeOnboarding(t: TestApp, user = 'tester', options: { sortingOption?: 0 | 1 } = {}) {
  const post = <T>(url: string, payload?: unknown) => t.post<T>(url, payload, user);
  const get = <T>(url: string) => t.get<T>(url, user);
  const finalSortingOption = options.sortingOption ?? 1;
  const finalHouseSlug = finalSortingOption === 1 ? 'tumana' : 'vspolokh';
  const finalHouseName = finalSortingOption === 1 ? 'Морвейн' : 'Арденор';
  const letter = await post<MeResponse>('/api/onboarding/letter/read');
  expect(letter.status).toBe(200);
  expect(letter.body.player.stage).toBe('wand_test');

  const earlyCharacter = await post<{ error: { code: string } }>('/api/character', { characterId: 'alder' });
  expect(earlyCharacter.status).toBe(409);
  expect(earlyCharacter.body.error.code).toBe('STAGE_CONFLICT');

  const wandResponse = await get<{ quiz: PublicQuiz }>('/api/onboarding/wand');
  expect(wandResponse.body.quiz.questions).toHaveLength(6);
  const wandSubmit = await post<WandResultResponse>('/api/onboarding/wand/submit', {
    answers: answerAll(wandResponse.body.quiz, 1),
  });
  expect(wandSubmit.status).toBe(200);
  expect(wandSubmit.body.wand.id).toBe('ash-star');
  expect(wandSubmit.body.confirmed).toBe(false);

  const wandRetake = await post<{ error: { code: string } }>('/api/onboarding/wand/submit', {
    answers: answerAll(wandResponse.body.quiz, 0),
  });
  expect(wandRetake.status).toBe(409);
  expect(wandRetake.body.error.code).toBe('WAND_LOCKED');
  const wandTestAgain = await get<{ error: { code: string } }>('/api/onboarding/wand');
  expect(wandTestAgain.status).toBe(409);
  expect(wandTestAgain.body.error.code).toBe('STAGE_CONFLICT');

  await post('/api/onboarding/wand/confirm');

  const sortingResponse = await get<{ quiz: PublicQuiz }>('/api/onboarding/sorting');
  expect(sortingResponse.body.quiz.questions).toHaveLength(8);
  const sortingFirst = await post<SortingResultResponse>('/api/onboarding/sorting/submit', {
    answers: answerAll(sortingResponse.body.quiz, finalSortingOption),
  });
  expect(sortingFirst.status).toBe(200);
  expect(sortingFirst.body.house.slug).toBe(finalHouseSlug);

  const sortingRetake = await post<{ error: { code: string } }>('/api/onboarding/sorting/submit', {
    answers: answerAll(sortingResponse.body.quiz, finalSortingOption === 0 ? 1 : 0),
  });
  expect(sortingRetake.status).toBe(409);
  expect(sortingRetake.body.error.code).toBe('HOUSE_LOCKED');
  const sortingTestAgain = await get<{ error: { code: string } }>('/api/onboarding/sorting');
  expect(sortingTestAgain.status).toBe(409);
  expect(sortingTestAgain.body.error.code).toBe('STAGE_CONFLICT');

  const sortingConfirm = await post<MeResponse>('/api/onboarding/sorting/confirm');
  expect(sortingConfirm.status).toBe(200);
  expect(sortingConfirm.body.player.stage).toBe('character');
  expect(sortingConfirm.body.player.houseSlug).toBe(finalHouseSlug);
  expect(sortingConfirm.body.house?.name).toBe(finalHouseName);
  expect(sortingConfirm.body.starterWand?.id).toBe('ash-star');
  expect(sortingConfirm.body.unopenedChestsCount).toBe(1);
  expect(sortingConfirm.body.equipped).toEqual({ broom: null, artifact: null, pet: null, grimoire: null });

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

function insertActiveReferral(t: TestApp, referrerId: number, index: number, points = 25) {
  const nowIso = new Date().toISOString();
  const info = t.ctx.db
    .prepare(
      `INSERT INTO players (telegram_id, username, first_name, display_name, house_slug, created_at, last_seen_at)
       VALUES (?, NULL, ?, ?, 'tumana', ?, ?)`,
    )
    .run(`seed:friend-${referrerId}-${index}`, `Друг ${index}`, `Друг ${index}`, nowIso, nowIso);
  const invitedId = Number(info.lastInsertRowid);
  t.ctx.db
    .prepare('INSERT INTO referrals (referrer_id, invited_id, start_param, created_at) VALUES (?, ?, ?, ?)')
    .run(referrerId, invitedId, 'test', nowIso);
  t.ctx.db
    .prepare(
      `INSERT INTO point_ledger (player_id, house_slug, delta, personal_delta_hundredths, reason, source_key, game_day, week_key, created_at)
       VALUES (?, 'tumana', ?, ?, 'adjustment', ?, '2026-12-14', 'W2026-12-14', ?)`,
    )
    .run(invitedId, points, points * 100, `seed:friend-${referrerId}-${index}`, nowIso);
  return invitedId;
}

function seedAllRarity(t: TestApp, playerId: number, rarity: string) {
  const now = new Date().toISOString();
  for (const item of t.ctx.content.items.filter((entry) => entry.rarity === rarity)) {
    t.ctx.db
      .prepare('INSERT OR IGNORE INTO user_collection (player_id, item_id, unlocked_at) VALUES (?, ?, ?)')
      .run(playerId, item.id, now);
  }
}

describe('API: новая система сундуков, коллекции и заданий', () => {
  it('полный онбординг: палочка и факультет фиксируются, стартовых предметов нет, есть приветственный сундук', async () => {
    const t = await makeApp();
    const ready = await completeOnboarding(t);
    const wardrobe = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(wardrobe.status).toBe(200);
    expect(wardrobe.body.unopened).toHaveLength(1);
    expect(wardrobe.body.unopened[0]?.chestId).toBe('travel');
    expect(wardrobe.body.inventory).toEqual([]);
    expect(wardrobe.body.equipment).toEqual({ broom: null, artifact: null, pet: null, grimoire: null });
    expect(wardrobe.body.multiplier).toBe(1);
    expect(wardrobe.body.catalog).toHaveLength(36);

    const collection = await t.get<CollectionResponse>('/api/wardrobe/collection');
    expect(collection.status).toBe(200);
    expect(collection.body.items).toHaveLength(36);
    expect(collection.body.items.every((item) => item.is_unlocked === false)).toBe(true);
    expect(collection.body.progress).toEqual({
      common: { unlocked: 0, total: 16 },
      elite: { unlocked: 0, total: 12 },
      mythic: { unlocked: 0, total: 8 },
    });
    expect(collection.body.multiplier).toBe(1);

    const home = await t.get<HomeResponse>('/api/home');
    expect(home.status).toBe(200);
    expect(home.body.unopenedChestsCount).toBe(1);
    expect(home.body.hasWelcomeChest).toBe(true);
    expect('studyEntryClaimedToday' in home.body).toBe(false);
    expect(ready.player.dust).toBe(0);
  });

  it('открытие сундука, вечная коллекция, дубликаты в пыль и экипировка с множителем', async () => {
    const t = await makeApp();
    const ready = await completeOnboarding(t);
    t.ctx.db.prepare('UPDATE players SET dust = 100000 WHERE id = ?').run(ready.player.id);

    // Приветственный сундук открывается бесплатно по chestRowId.
    const wardrobe0 = await t.get<WardrobeResponse>('/api/wardrobe');
    const welcomeRow = wardrobe0.body.unopened[0]!;
    t.setRng(0);
    const welcomeOpen = await t.post<OpenChestResponse>('/api/chest/open', { chestRowId: welcomeRow.id });
    expect(welcomeOpen.status).toBe(200);
    expect(welcomeOpen.body.item.type).toBe('broom');
    expect(welcomeOpen.body.rarity).toBe('common');
    expect(welcomeOpen.body.is_duplicate).toBe(false);
    expect(welcomeOpen.body.dust).toBe(100000);
    expect((await t.get<HomeResponse>('/api/home')).body.hasWelcomeChest).toBe(false);

    const reopenWelcome = await t.post<{ error: { code: string } }>('/api/chest/open', { chestRowId: welcomeRow.id });
    expect(reopenWelcome.status).toBe(409);
    expect(reopenWelcome.body.error.code).toBe('CHEST_ALREADY_OPENED');

    // Дорожный сундук за 300 пыли: снова первый common — дубликат +50 пыли.
    const travelDup = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'travel', method: 'dust' });
    expect(travelDup.status).toBe(200);
    expect(travelDup.body.is_duplicate).toBe(true);
    expect(travelDup.body.dust_gained).toBe(50);
    expect(travelDup.body.dust).toBe(100000 - 300 + 50);
    const collectionAfterDup = await t.get<CollectionResponse>('/api/wardrobe/collection');
    expect(collectionAfterDup.body.items.filter((item) => item.is_unlocked)).toHaveLength(1);
    expect(collectionAfterDup.body.progress.common.unlocked).toBe(1);

    // Другой предмет common: rng 0.09 выбирает второй предмет пула common.
    t.setRng(0.09);
    const travelNew = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'travel', method: 'dust' });
    expect(travelNew.status).toBe(200);
    expect(travelNew.body.is_duplicate).toBe(false);
    expect(travelNew.body.item.id).not.toBe(welcomeOpen.body.item.id);
    expect(travelNew.body.dust).toBe(100000 - 600 + 50);
    expect(travelNew.body.is_upgrade).toBe(true);

    // Экипировка открытого предмета даёт +0.05, снять можно.
    const equip = await t.post<{ multiplier: number; equipment: Record<string, string | null> }>('/api/wardrobe/equip', {
      slot: 'broom',
      itemId: travelNew.body.item.id,
    });
    expect(equip.status).toBe(200);
    expect(equip.body.multiplier).toBe(1.05);
    expect(equip.body.equipment.broom).toBe(travelNew.body.item.id);

    const notOwned = await t.post<{ error: { code: string } }>('/api/wardrobe/equip', { slot: 'pet', itemId: 'pet-phoenix' });
    expect(notOwned.status).toBe(403);
    const wrongSlot = await t.post<{ error: { code: string } }>('/api/wardrobe/equip', {
      slot: 'pet',
      itemId: travelNew.body.item.id,
    });
    expect(wrongSlot.status).toBe(400);
    expect(wrongSlot.body.error.code).toBe('SLOT_MISMATCH');
    const wandSlot = await t.post<{ error: { code: string } }>('/api/wardrobe/equip', { slot: 'wand', itemId: null });
    expect(wandSlot.status).toBe(400);

    const unequip = await t.post<{ multiplier: number }>('/api/wardrobe/equip', { slot: 'broom', itemId: null });
    expect(unequip.status).toBe(200);
    expect(unequip.body.multiplier).toBe(1);

    // Три слота: elite broom +0.10, common artifact +0.05, mythic pet +0.15 => 1.30.
    const now = new Date().toISOString();
    for (const itemId of ['broom-azure', 'artifact-compass', 'pet-phoenix']) {
      t.ctx.db
        .prepare('INSERT OR IGNORE INTO user_collection (player_id, item_id, unlocked_at) VALUES (?, ?, ?)')
        .run(ready.player.id, itemId, now);
    }
    expect((await t.post('/api/wardrobe/equip', { slot: 'broom', itemId: 'broom-azure' })).status).toBe(200);
    expect((await t.post('/api/wardrobe/equip', { slot: 'artifact', itemId: 'artifact-compass' })).status).toBe(200);
    expect((await t.post('/api/wardrobe/equip', { slot: 'pet', itemId: 'pet-phoenix' })).status).toBe(200);
    const collection = await t.get<CollectionResponse>('/api/wardrobe/collection');
    expect(collection.body.multiplier).toBe(1.3);
    expect(collection.body.equipment).toEqual({ broom: 'broom-azure', artifact: 'artifact-compass', pet: 'pet-phoenix', grimoire: null });
    expect(collection.body.equipped.broom?.id).toBe('broom-azure');
    expect(collection.body.progress.elite.unlocked).toBe(1);
    expect(collection.body.progress.mythic.unlocked).toBe(1);
    expect(collection.body.items.find((item) => item.id === 'broom-azure')?.is_unlocked).toBe(true);
    expect(collection.body.items.find((item) => item.id === 'broom-jade')?.is_unlocked).toBe(false);
  });

  it('гримуары: открываются из сундуков, остаются в коллекции и надеваются в слот «Книга»', async () => {
    const t = await makeApp();
    const ready = await completeOnboarding(t);
    t.ctx.db.prepare('UPDATE players SET dust = 100000 WHERE id = ?').run(ready.player.id);

    // 0.78: редкость common (вес 3840 из 4800), среди 16 обычных предметов — индекс 12, гримуар-букварь.
    t.setRng(0.78);
    const opened = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'travel', method: 'dust' });
    expect(opened.status).toBe(200);
    expect(opened.body.item.type).toBe('grimoire');
    expect(opened.body.item.id).toBe('grimoire-primer');
    expect(opened.body.is_duplicate).toBe(false);
    expect(opened.body.is_upgrade).toBe(true);

    const collection = await t.get<CollectionResponse>('/api/wardrobe/collection');
    expect(collection.body.items.find((item) => item.id === 'grimoire-primer')?.is_unlocked).toBe(true);
    expect(collection.body.progress.common.unlocked).toBe(1);

    const wardrobe = await t.get<WardrobeResponse>('/api/wardrobe');
    const entry = wardrobe.body.inventory.find((row) => row.item.id === 'grimoire-primer');
    expect(entry?.equipped).toBe(false);
    expect(entry?.item.type).toBe('grimoire');

    const equip = await t.post<{ multiplier: number; equipment: Record<string, string | null> }>('/api/wardrobe/equip', {
      slot: 'grimoire',
      itemId: 'grimoire-primer',
    });
    expect(equip.status).toBe(200);
    expect(equip.body.equipment.grimoire).toBe('grimoire-primer');
    expect(equip.body.multiplier).toBe(1.05);

    const wardrobeEquipped = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(wardrobeEquipped.body.inventory.find((row) => row.item.id === 'grimoire-primer')?.equipped).toBe(true);

    for (const slot of ['broom', 'artifact', 'pet']) {
      const wrongSlot = await t.post<{ error: { code: string } }>('/api/wardrobe/equip', {
        slot,
        itemId: 'grimoire-primer',
      });
      expect(wrongSlot.status).toBe(400);
      expect(wrongSlot.body.error.code).toBe('SLOT_MISMATCH');
    }

    const unequip = await t.post<{ multiplier: number }>('/api/wardrobe/equip', { slot: 'grimoire', itemId: null });
    expect(unequip.status).toBe(200);
    expect(unequip.body.multiplier).toBe(1);
  });

  it('дубликаты: common +50, elite +120, mythic +300; шансы и гарантия «Звёздного»', async () => {
    const t = await makeApp();
    const ready = await completeOnboarding(t);
    t.ctx.db.prepare('UPDATE players SET dust = 100000 WHERE id = ?').run(ready.player.id);

    const wardrobe0 = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(wardrobe0.body.chests.find((chest) => chest.id === 'travel')?.rarityOdds).toEqual([
      { rarity: 'common', percent: 80 },
      { rarity: 'elite', percent: 17 },
      { rarity: 'mythic', percent: 3 },
    ]);
    expect(wardrobe0.body.chests.find((chest) => chest.id === 'forged')?.rarityOdds).toEqual([
      { rarity: 'common', percent: 50 },
      { rarity: 'elite', percent: 35 },
      { rarity: 'mythic', percent: 15 },
    ]);
    expect(wardrobe0.body.chests.find((chest) => chest.id === 'star')?.rarityOdds).toEqual([
      { rarity: 'elite', percent: 60 },
      { rarity: 'mythic', percent: 40 },
    ]);

    // Дубликат common (вся редкость уже в коллекции).
    seedAllRarity(t, ready.player.id, 'common');
    t.setRng(0);
    const commonDup = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'travel', method: 'dust' });
    expect(commonDup.body.is_duplicate).toBe(true);
    expect(commonDup.body.dust_gained).toBe(50);
    expect(commonDup.body.dust).toBe(100000 - 300 + 50);

    // Дубликат elite: forged, rng 0.5 попадает в elite.
    seedAllRarity(t, ready.player.id, 'elite');
    t.setRng(0.5);
    const eliteDup = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'forged', method: 'dust' });
    expect(eliteDup.body.rarity).toBe('elite');
    expect(eliteDup.body.is_duplicate).toBe(true);
    expect(eliteDup.body.dust_gained).toBe(120);
    expect(eliteDup.body.dust).toBe(100000 - 300 + 50 - 1000 + 120);

    // Дубликат mythic: star только за звёзды, rng 0.9 — mythic.
    seedAllRarity(t, ready.player.id, 'mythic');
    t.setRng(0.9);
    const mythicDup = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'star', method: 'stars' });
    expect(mythicDup.status).toBe(200);
    expect(mythicDup.body.rarity).toBe('mythic');
    expect(mythicDup.body.is_duplicate).toBe(true);
    expect(mythicDup.body.dust_gained).toBe(300);
    expect(mythicDup.body.dust).toBe(100000 - 300 + 50 - 1000 + 120 + 300);

    // Star нельзя купить за пыль.
    const starDust = await t.post<{ error: { code: string } }>('/api/chest/open', { chestId: 'star', method: 'dust' });
    expect(starDust.status).toBe(400);
    expect(starDust.body.error.code).toBe('CHEST_NOT_OFFERED');

    // Pity: 5-й Звёздный сундук гарантирует mythic, даже если rng даёт elite.
    t.ctx.db
      .prepare("INSERT INTO chest_pity (player_id, chest_id, counter, updated_at) VALUES (?, 'star', 4, ?) ON CONFLICT(player_id, chest_id) DO UPDATE SET counter = 4")
      .run(ready.player.id, new Date().toISOString());
    t.setRng(0.1);
    const pityOpen = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'star', method: 'stars' });
    expect(pityOpen.status).toBe(200);
    expect(pityOpen.body.rarity).toBe('mythic');
    const counterRow = t.ctx.db
      .prepare("SELECT counter FROM chest_pity WHERE player_id = ? AND chest_id = 'star'")
      .get(ready.player.id) as { counter: number };
    expect(counterRow.counter).toBe(0);

    // Обычное открытие star с elite накапливает счётчик.
    const eliteStar = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'star', method: 'stars' });
    expect(eliteStar.body.rarity).toBe('elite');
    const counterRow2 = t.ctx.db
      .prepare("SELECT counter FROM chest_pity WHERE player_id = ? AND chest_id = 'star'")
      .get(ready.player.id) as { counter: number };
    expect(counterRow2.counter).toBe(1);
  });

  it('Кованый за пыль — 1000 и кулдаун 24 часа с таймером; Дорожный без лимита', async () => {
    const t = await makeApp();
    const ready = await completeOnboarding(t);
    t.ctx.db.prepare('UPDATE players SET dust = 100000 WHERE id = ?').run(ready.player.id);
    t.setRng(0);

    const forged1 = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'forged', method: 'dust' });
    expect(forged1.status).toBe(200);
    expect(forged1.body.dust).toBe(99000);

    const forgedBlocked = await t.post<{ error: { code: string; details?: { nextAvailableAt: string; retryAfterSeconds: number } } }>(
      '/api/chest/open',
      { chestId: 'forged', method: 'dust' },
    );
    expect(forgedBlocked.status).toBe(429);
    expect(forgedBlocked.body.error.code).toBe('CHEST_COOLDOWN');
    expect(forgedBlocked.body.error.details?.nextAvailableAt).toBe('2026-12-15T09:00:00.000Z');
    expect(forgedBlocked.body.error.details?.retryAfterSeconds).toBe(86400);

    const travel1 = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'travel', method: 'dust' });
    expect(travel1.status).toBe(200);
    // forged открыл broom-starter, travel получил дубликат: -300 +50.
    expect(travel1.body.dust).toBe(99000 - 300 + 50);
    const travel2 = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'travel', method: 'dust' });
    expect(travel2.status).toBe(200);

    const wardrobe = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(wardrobe.body.chestCooldowns.forged?.nextAvailableAt).toBe('2026-12-15T09:00:00.000Z');
    expect(wardrobe.body.chestCooldowns.forged?.retryAfterSeconds).toBe(86400);

    t.setNow(new Date('2026-12-15T09:00:00Z'));
    const forged2 = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'forged', method: 'dust' });
    expect(forged2.status).toBe(200);
  });

  it('бесплатный Кованый сундук за каждых 3 активных рефералов', async () => {
    const t = await makeApp();
    const ready = await completeOnboarding(t);
    t.ctx.db.prepare('UPDATE players SET dust = 0 WHERE id = ?').run(ready.player.id);

    const noFree = await t.post<{ error: { code: string } }>('/api/chest/open', { chestId: 'forged', method: 'free' });
    expect(noFree.status).toBe(409);
    expect(noFree.body.error.code).toBe('NO_FREE_CHEST');

    for (let index = 0; index < 3; index += 1) insertActiveReferral(t, ready.player.id, index);
    const refs = await t.get<ReferralsResponse>('/api/referrals');
    expect(refs.body.activePerChest).toBe(3);
    expect(refs.body.activeInvitedCount).toBe(3);
    expect(refs.body.freeChestsEarned).toBe(1);
    expect(refs.body.freeChestsAvailable).toBe(1);

    t.setRng(0);
    const free1 = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'forged', method: 'free' });
    expect(free1.status).toBe(200);
    expect(free1.body.dust).toBe(0);

    const noSecond = await t.post<{ error: { code: string } }>('/api/chest/open', { chestId: 'forged', method: 'free' });
    expect(noSecond.status).toBe(409);
    expect(noSecond.body.error.code).toBe('NO_FREE_CHEST');

    for (let index = 3; index < 6; index += 1) insertActiveReferral(t, ready.player.id, index);
    const free2 = await t.post<OpenChestResponse>('/api/chest/open', { chestId: 'forged', method: 'free' });
    expect(free2.status).toBe(200);
    const wardrobe = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(wardrobe.body.referralFree).toMatchObject({
      activeReferrals: 6,
      activePerChest: 3,
      freeEarned: 2,
      freeUsed: 2,
      freeAvailable: 0,
    });
  });

  it('за каждого активного друга пригласивший получает +100 очков факультету и +100 личных очков', async () => {
    const t = await makeApp();
    const referrer = await completeOnboarding(t, 'referrer');
    const refs = await t.get<ReferralsResponse>('/api/referrals', 'referrer');
    expect(refs.status).toBe(200);
    expect(refs.body.activeFriendPoints).toBe(100);

    await t.get<MeResponse>('/api/me', 'invited');
    const bind = await t.post<BindReferralResponse>('/api/referrals/bind', { code: refs.body.code }, 'invited');
    expect(bind.status).toBe(200);
    expect(bind.body.bound).toBe(true);
    const invited = await completeOnboarding(t, 'invited');

    const before = await t.get<ReferralsResponse>('/api/referrals', 'referrer');
    expect(before.body.activeInvitedCount).toBe(0);
    expect(before.body.rewardedCount).toBe(0);

    // Друг получает 25 очков за первый вход — становится активным.
    const visit = await t.post('/api/home/visit', undefined, 'invited');
    expect(visit.status).toBe(200);
    expect(visit.body).toMatchObject({ streakDay: 1, pointsAwarded: 25 });

    const refsAfter = await t.get<ReferralsResponse>('/api/referrals', 'referrer');
    expect(refsAfter.body.activeInvitedCount).toBe(1);
    expect(refsAfter.body.rewardedCount).toBe(1);
    expect(refsAfter.body.invited[0]?.rewardGranted).toBe(true);

    const rewardRows = t.ctx.db
      .prepare("SELECT delta, personal_delta_hundredths, reason, source_key FROM point_ledger WHERE player_id = ? AND reason = 'referral'")
      .all(referrer.player.id) as unknown as {
      delta: number;
      personal_delta_hundredths: number;
      reason: string;
      source_key: string;
    }[];
    expect(rewardRows).toEqual([
      {
        delta: 100,
        personal_delta_hundredths: 10000,
        reason: 'referral',
        source_key: `referral:${invited.player.id}`,
      },
    ]);

    const cup = await t.get<HouseCupResponse>('/api/house-cup', 'referrer');
    expect(cup.body.player.weeklyPoints).toBe(100);
    expect(cup.body.player.personalWeeklyPoints).toBe(100);
    const me = await t.get<MeResponse>('/api/me', 'referrer');
    expect(me.body.player.personalPoints).toBe(100);

    // Повторное начисление очков другу не дублирует награду пригласившему.
    t.setNow(new Date('2026-12-15T09:00:00Z'));
    expect((await t.post('/api/home/visit', undefined, 'invited')).status).toBe(200);
    const rewardCount = t.ctx.db
      .prepare("SELECT COUNT(*) AS count FROM point_ledger WHERE player_id = ? AND reason = 'referral'")
      .get(referrer.player.id) as { count: number };
    expect(Number(rewardCount.count)).toBe(1);
    const cupAfter = await t.get<HouseCupResponse>('/api/house-cup', 'referrer');
    expect(cupAfter.body.player.weeklyPoints).toBe(100);
    expect(cupAfter.body.player.personalWeeklyPoints).toBe(100);
  });

  it('покупка сундука за Telegram Stars в демо-режиме и идемпотентный вебхук', async () => {
    const t = await makeApp();
    const ready = await completeOnboarding(t);
    const buy = await t.post<BuyChestResponse>('/api/payments/chest', { chestId: 'forged' });
    expect(buy.status).toBe(200);
    expect(buy.body).toMatchObject({ mode: 'demo', chestId: 'forged', chestName: 'Кованый сундук', stars: 75 });
    const payment = await t.get<PaymentStatusResponse>(`/api/payments/${buy.body.paymentId}`);
    expect(payment.body).toMatchObject({ chestId: 'forged', stars: 75, status: 'paid', granted: true });

    const starBuy = await t.post<BuyChestResponse>('/api/payments/chest', { chestId: 'star' });
    expect(starBuy.body).toMatchObject({ chestId: 'star', stars: 250 });

    const notOffered = await t.post<{ error: { code: string } }>('/api/payments/chest', { chestId: 'travel' });
    expect(notOffered.status).toBe(400);
    expect(notOffered.body.error.code).toBe('CHEST_NOT_OFFERED');

    const wardrobe = await t.get<WardrobeResponse>('/api/wardrobe');
    const forgedRow = wardrobe.body.unopened.find((entry) => entry.chestId === 'forged')!;
    expect(forgedRow.sourceLabel).toBe('Покупка за Telegram Stars');
    t.setRng(0);
    const opened = await t.post<OpenChestResponse>('/api/chest/open', { chestRowId: forgedRow.id });
    expect(opened.status).toBe(200);
    expect(opened.body.is_duplicate).toBe(false);

    const nowIso = new Date().toISOString();
    t.ctx.db
      .prepare(
        `INSERT INTO payments (player_id, chest_id, stars, status, payload, created_at)
         VALUES (?, 'star', 250, 'pending', 'chest:test-webhook', ?)`,
      )
      .run(ready.player.id, nowIso);
    const update = {
      update_id: 100,
      message: {
        chat: { id: 123 },
        successful_payment: {
          currency: 'XTR',
          total_amount: 250,
          invoice_payload: 'chest:test-webhook',
          telegram_payment_charge_id: 'charge-test-1',
          provider_payment_charge_id: 'provider-1',
        },
      },
    };
    const hook1 = await t.app.inject({ method: 'POST', url: '/api/telegram/webhook', payload: update });
    const hook2 = await t.app.inject({ method: 'POST', url: '/api/telegram/webhook', payload: update });
    expect(hook1.statusCode).toBe(200);
    expect(hook2.statusCode).toBe(200);
    const starRows = t.ctx.db
      .prepare("SELECT COUNT(*) AS count FROM player_chests WHERE player_id = ? AND chest_id = 'star'")
      .get(ready.player.id) as { count: number };
    expect(starRows.count).toBe(2); // один от starBuy в демо-режиме + один от вебхука (повтор не дублирует)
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

    const bad = await created.app.inject({
      method: 'GET',
      url: '/api/me',
      headers: { 'x-telegram-init-data': params.toString().replace('777000111', '777000112') },
    });
    expect(bad.statusCode).toBe(401);

    const webhook = await created.app.inject({ method: 'POST', url: '/api/telegram/webhook', payload: { update_id: 1 } });
    expect(webhook.statusCode).toBe(401);
  });

  it('ежедневный вход: личная серия без сброса в новую неделю, стабильный круг после 7-го дня, один пропуск прощается, два подряд сбрасывают', async () => {
    const t = await makeApp();
    // Начинаем в среду: серия не зависит от календарной недели.
    t.setNow(new Date('2026-12-16T09:00:00Z'));
    const ready = await completeOnboarding(t);
    const home0 = await t.get<HomeResponse>('/api/home');
    expect(home0.body.chests.map((chest) => chest.id)).toEqual(['travel', 'forged', 'star']);
    expect(home0.body.chests.every((chest) => chest.description.length > 10)).toBe(true);
    expect(home0.body.dailyVisit).toMatchObject({
      claimedToday: false,
      streakDay: 1,
      cycle: 1,
      points: 25,
      chestId: 'travel',
    });
    expect(home0.body.dailyVisit.schedule.map((day) => [day.day, day.chestId])).toEqual([
      [1, 'travel'],
      [2, 'travel'],
      [3, 'travel'],
      [4, 'forged'],
      [5, 'travel'],
      [6, 'forged'],
      [7, 'star'],
    ]);
    const first = await t.post<{
      claimed: boolean;
      streakDay: number;
      pointsAwarded: number;
      chestsGranted: { chestId: string }[];
      dailyVisit: { claimedToday: boolean };
    }>('/api/home/visit');
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ claimed: true, streakDay: 1, pointsAwarded: 25 });
    expect(first.body.chestsGranted.map((chest) => chest.chestId)).toEqual(['travel']);
    expect(first.body.dailyVisit.claimedToday).toBe(true);
    const homeAfterFirst = await t.get<HomeResponse>('/api/home');
    expect(homeAfterFirst.body.hasWelcomeChest).toBe(true);
    expect(homeAfterFirst.body.unopenedChestsCount).toBe(2);
    const chestsAfterFirst = await t.get<WardrobeResponse>('/api/wardrobe');
    expect(chestsAfterFirst.body.unopened.map((entry) => entry.chestId)).toEqual(['travel', 'travel']);
    expect(chestsAfterFirst.body.unopened.map((entry) => entry.sourceLabel)).toEqual([
      'Приветственный подарок',
      'Ежедневный вход · день 1',
    ]);
    const repeat = await t.post<{ error: { code: string } }>('/api/home/visit');
    expect(repeat.status).toBe(409);
    expect(repeat.body.error.code).toBe('ALREADY_CLAIMED');

    t.setNow(new Date('2026-12-17T09:00:00Z'));
    const day2 = await t.post<{ streakDay: number; pointsAwarded: number; chestsGranted: { chestId: string }[] }>('/api/home/visit');
    expect(day2.body).toMatchObject({ streakDay: 2, pointsAwarded: 50 });
    expect(day2.body.chestsGranted.map((chest) => chest.chestId)).toEqual(['travel']);

    const expected = [
      { day: '2026-12-18', streakDay: 3, pointsAwarded: 75, chest: 'travel' },
      { day: '2026-12-19', streakDay: 4, pointsAwarded: 100, chest: 'forged' },
      { day: '2026-12-20', streakDay: 5, pointsAwarded: 125, chest: 'travel' },
      // Понедельник не сбрасывает личную серию.
      { day: '2026-12-21', streakDay: 6, pointsAwarded: 150, chest: 'forged' },
      { day: '2026-12-22', streakDay: 7, pointsAwarded: 175, chest: 'star' },
    ];
    for (const step of expected) {
      t.setNow(new Date(`${step.day}T09:00:00Z`));
      const claim = await t.post<{ streakDay: number; pointsAwarded: number; chestsGranted: { chestId: string }[] }>('/api/home/visit');
      expect(claim.status).toBe(200);
      expect(claim.body).toMatchObject({ streakDay: step.streakDay, pointsAwarded: step.pointsAwarded });
      expect(claim.body.chestsGranted.map((chest) => chest.chestId)).toEqual([step.chest]);
    }

    // После 7-го дня начинается второй круг: +100 в обычные дни, +150 в «Кованые», +175 в «Звёздный».
    t.setNow(new Date('2026-12-23T09:00:00Z'));
    const nextCycleHome = await t.get<HomeResponse>('/api/home');
    expect(nextCycleHome.body.dailyVisit).toMatchObject({
      claimedToday: false,
      streakDay: 1,
      cycle: 2,
      points: 100,
      chestId: 'travel',
    });
    expect(nextCycleHome.body.dailyVisit.schedule.map((day) => [day.day, day.points, day.chestId])).toEqual([
      [1, 100, 'travel'],
      [2, 100, 'travel'],
      [3, 100, 'travel'],
      [4, 150, 'forged'],
      [5, 100, 'travel'],
      [6, 150, 'forged'],
      [7, 175, 'star'],
    ]);
    const nextCycleClaim = await t.post<{ streakDay: number; pointsAwarded: number; chestsGranted: { chestId: string }[] }>('/api/home/visit');
    expect(nextCycleClaim.body).toMatchObject({ streakDay: 1, pointsAwarded: 100 });
    expect(nextCycleClaim.body.chestsGranted.map((chest) => chest.chestId)).toEqual(['travel']);

    // Один пропущенный день не сбрасывает серию: 24 декабря пропущено, 25-го продолжается день 2 круга 2.
    t.setNow(new Date('2026-12-25T09:00:00Z'));
    const afterOneSkip = await t.get<HomeResponse>('/api/home');
    expect(afterOneSkip.body.dailyVisit).toMatchObject({ claimedToday: false, streakDay: 2, cycle: 2, points: 100, chestId: 'travel' });
    const oneSkipClaim = await t.post<{ streakDay: number; pointsAwarded: number }>('/api/home/visit');
    expect(oneSkipClaim.body).toMatchObject({ streakDay: 2, pointsAwarded: 100 });

    // Два пропущенных подряд (26 и 27 декабря) сбрасывают серию на день 1 первого круга.
    t.setNow(new Date('2026-12-28T09:00:00Z'));
    const afterTwoSkips = await t.get<HomeResponse>('/api/home');
    expect(afterTwoSkips.body.dailyVisit).toMatchObject({ claimedToday: false, streakDay: 1, cycle: 1, points: 25, chestId: 'travel' });

    const ledger = t.ctx.db
      .prepare("SELECT delta FROM point_ledger WHERE player_id = ? AND reason = 'daily' AND source_key LIKE 'visit:%' ORDER BY id")
      .all(ready.player.id) as unknown as { delta: number }[];
    expect(ledger.map((row) => row.delta)).toEqual([25, 50, 75, 100, 125, 150, 175, 100, 100]);
  });

  it('ежедневный вход: серия растёт от первого запуска игры, даже если награду не забирать', async () => {
    const t = await makeApp();
    t.setNow(new Date('2026-12-16T09:00:00Z')); // среда
    await completeOnboarding(t);

    const firstEntry = await t.get<HomeResponse>('/api/home');
    expect(firstEntry.body.dailyVisit).toMatchObject({ claimedToday: false, streakDay: 1, points: 25 });

    // На следующий день достаточно загрузки приложения (/api/me), без получения награды.
    t.setNow(new Date('2026-12-17T09:00:00Z'));
    await t.get<MeResponse>('/api/me');
    const secondEntry = await t.get<HomeResponse>('/api/home');
    expect(secondEntry.body.dailyVisit).toMatchObject({ claimedToday: false, streakDay: 2, points: 50 });

    // Награду можно забрать на третий день — это день 3 серии.
    t.setNow(new Date('2026-12-18T09:00:00Z'));
    const claim = await t.post<{ streakDay: number; pointsAwarded: number }>('/api/home/visit');
    expect(claim.body).toMatchObject({ streakDay: 3, pointsAwarded: 75 });

    // Один пропущенный день (19 декабря) серию не сбрасывает: 20-го продолжается день 4.
    t.setNow(new Date('2026-12-20T09:00:00Z'));
    const afterOneSkip = await t.get<HomeResponse>('/api/home');
    expect(afterOneSkip.body.dailyVisit).toMatchObject({ claimedToday: false, streakDay: 4, cycle: 1, points: 100, chestId: 'forged' });

    // Два пропущенных подряд (21 и 22 декабря) сбрасывают серию.
    t.setNow(new Date('2026-12-23T09:00:00Z'));
    const afterTwoSkips = await t.get<HomeResponse>('/api/home');
    expect(afterTwoSkips.body.dailyVisit).toMatchObject({ claimedToday: false, streakDay: 1, cycle: 1, points: 25 });
  });

  it('загружает картинку для сторис и отдаёт её по публичной ссылке без авторизации', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const binary = Buffer.alloc(200, 7);
    const upload = await t.post<{ id: string; url: string }>('/api/share/image', {
      dataUrl: `data:image/png;base64,${binary.toString('base64')}`,
    });
    expect(upload.status).toBe(200);
    expect(upload.body.id).toMatch(/^[a-f0-9-]+$/);
    expect(upload.body.url).toContain(`/share/${upload.body.id}.png`);
    const path = new URL(upload.body.url).pathname;
    const fetched = await t.app.inject({ method: 'GET', url: path });
    expect(fetched.statusCode).toBe(200);
    expect(fetched.headers['content-type']).toContain('image/png');
    expect(fetched.rawPayload.length).toBe(200);
  });

  it('результатом испытания палочки и распределения можно поделиться до подтверждения', async () => {
    const t = await makeApp();
    const post = <T>(url: string, payload?: unknown) => t.post<T>(url, payload, 'share-test');
    const get = <T>(url: string) => t.get<T>(url, 'share-test');
    const dataUrl = `data:image/png;base64,${Buffer.alloc(200, 7).toString('base64')}`;

    await post('/api/onboarding/letter/read');
    const earlyShare = await post<{ error: { code: string } }>('/api/share/image', { dataUrl });
    expect(earlyShare.status).toBe(409);
    expect(earlyShare.body.error.code).toBe('ONBOARDING_NOT_COMPLETE');

    const wandQuiz = await get<{ quiz: PublicQuiz }>('/api/onboarding/wand');
    const wandResult = await post<WandResultResponse>('/api/onboarding/wand/submit', {
      answers: answerAll(wandQuiz.body.quiz, 1),
    });
    expect(wandResult.status).toBe(200);
    expect((await get<MeResponse>('/api/me')).body.player.stage).toBe('wand_result');

    const wandShare = await post<{ id: string; url: string }>('/api/share/image', { dataUrl });
    expect(wandShare.status).toBe(200);
    expect(wandShare.body.url).toContain('/share/');
    // Шаринг не подтверждает палочку и не теряет результат испытания.
    const wandAfterShare = await get<MeResponse>('/api/me');
    expect(wandAfterShare.body.player.stage).toBe('wand_result');
    expect((await get<WandResultResponse>('/api/onboarding/wand/result')).body.wand.id).toBe(wandResult.body.wand.id);
    const telegramAtWand = await post<{ error: { code: string } }>('/api/share/telegram', { dataUrl });
    expect(telegramAtWand.status).toBe(400);
    expect(telegramAtWand.body.error.code).toBe('TELEGRAM_UNAVAILABLE');

    await post('/api/onboarding/wand/confirm');
    const sortingQuiz = await get<{ quiz: PublicQuiz }>('/api/onboarding/sorting');
    const sortingResult = await post<SortingResultResponse>('/api/onboarding/sorting/submit', {
      answers: answerAll(sortingQuiz.body.quiz, 1),
    });
    expect(sortingResult.status).toBe(200);
    expect((await get<MeResponse>('/api/me')).body.player.stage).toBe('sorting_result');

    const sortingShare = await post<{ id: string; url: string }>('/api/share/image', { dataUrl });
    expect(sortingShare.status).toBe(200);
    expect((await get<MeResponse>('/api/me')).body.player.stage).toBe('sorting_result');

    await post('/api/onboarding/sorting/confirm');
    const characterShare = await post<{ id: string; url: string }>('/api/share/image', { dataUrl });
    expect(characterShare.status).toBe(200);
  });

  it('Кубок факультетов суммирует все очки учеников, а не считает среднее', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const nowIso = '2026-12-14T09:00:00.000Z';
    const insertCupPlayer = (house: HouseSlug, name: string, points: number, index: number) => {
      const info = t.ctx.db
        .prepare(
          `INSERT INTO players (telegram_id, first_name, display_name, house_slug, created_at, last_seen_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(`seed:cup-${house}-${index}`, name, name, house, nowIso, nowIso);
      const playerId = Number(info.lastInsertRowid);
      const sourceKey = `seed:cup:${house}:${index}`;
      t.ctx.db
        .prepare(
          `INSERT INTO quiz_attempts
             (player_id, kind, quiz_key, game_day, week_key, answers_json, score, max_score, correct_count, total_count, points_awarded, result_json, created_at)
           VALUES (?, 'daily', ?, '2026-12-14', 'W2026-12-14', '{}', ?, 10, 1, 3, ?, '{"seed":true}', ?)`,
        )
        .run(playerId, sourceKey, points, points, nowIso);
      t.ctx.db
        .prepare(
          `INSERT INTO point_ledger
             (player_id, house_slug, delta, personal_delta_hundredths, reason, source_key, game_day, week_key, created_at)
           VALUES (?, ?, ?, ?, 'adjustment', ?, '2026-12-14', 'W2026-12-14', ?)`,
        )
        .run(playerId, house, points, points * 100, sourceKey, nowIso);
      t.ctx.db
        .prepare(
          `INSERT INTO daily_activity (player_id, activity_day, week_key, house_slug, created_at)
           VALUES (?, '2026-12-14', 'W2026-12-14', ?, ?)`,
        )
        .run(playerId, house, nowIso);
    };

    // Арденор: 4 ученика, сумма 100 (среднее 25). Морвейн: 5 учеников + тестер, сумма 125 (среднее 25).
    // Терранор и Астровин: сумма 105, но у Терранора больше активных учеников.
    for (const [index, points] of [40, 30, 20, 10].entries()) insertCupPlayer('vspolokh', `Арденор ${index}`, points, index);
    for (const [index, points] of [50, 35, 20].entries()) insertCupPlayer('korney', `Терранор ${index}`, points, index);
    for (const [index, points] of [60, 45].entries()) insertCupPlayer('zerkala', `Астровин ${index}`, points, index);
    for (const [index, points] of [35, 30, 25, 20, 15].entries()) insertCupPlayer('tumana', `Морвейн ${index}`, points, index);

    const cup = await t.get<HouseCupResponse>('/api/house-cup');
    expect(cup.status).toBe(200);
    const bySlug = Object.fromEntries(cup.body.houses.map((row) => [row.slug, row]));
    expect(bySlug.vspolokh).toMatchObject({ totalPoints: 100, activeMembers: 4, rank: 4 });
    expect(bySlug.korney).toMatchObject({ totalPoints: 105, activeMembers: 3, rank: 2 });
    expect(bySlug.zerkala).toMatchObject({ totalPoints: 105, activeMembers: 2, rank: 3 });
    expect(bySlug.tumana).toMatchObject({ totalPoints: 125, activeMembers: 6, rank: 1 });
    expect(cup.body.houses.some((row) => 'average' in row)).toBe(false);

    const home = await t.get<HomeResponse>('/api/home');
    expect(home.body.cup.standings.find((row) => row.slug === 'tumana')).toMatchObject({ totalPoints: 125, rank: 1 });
  });

  it('активный участник Кубка — тот, кто заходил в приложение хотя бы раз за неделю', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const cup0 = await t.get<HouseCupResponse>('/api/house-cup');
    const own0 = cup0.body.houses.find((row) => row.isPlayerHouse)!;
    expect(own0.activeMembers).toBe(1);

    const playerId = Number(
      (
        t.ctx.db
          .prepare(
            `INSERT INTO players (telegram_id, first_name, display_name, house_slug, created_at, last_seen_at)
             VALUES ('seed:points-only', 'Без входа', 'Без входа', ?, ?, ?)`,
          )
          .run(own0.slug, '2026-12-14T09:00:00.000Z', '2026-12-14T09:00:00.000Z').lastInsertRowid
      ),
    );
    t.ctx.db
      .prepare(
        `INSERT INTO point_ledger
           (player_id, house_slug, delta, personal_delta_hundredths, reason, source_key, game_day, week_key, created_at)
         VALUES (?, ?, 50, 5000, 'adjustment', 'test:points-only', '2026-12-14', 'W2026-12-14', '2026-12-14T09:00:00.000Z')`,
      )
      .run(playerId, own0.slug);
    const cup1 = await t.get<HouseCupResponse>('/api/house-cup');
    const own1 = cup1.body.houses.find((row) => row.isPlayerHouse)!;
    expect(own1.totalPoints).toBe(own0.totalPoints + 50);
    expect(own1.activeMembers).toBe(1);

    for (const day of ['2026-12-15', '2026-12-16']) {
      t.ctx.db
        .prepare(
          `INSERT INTO daily_activity (player_id, activity_day, week_key, house_slug, created_at)
           VALUES (?, ?, 'W2026-12-14', ?, '2026-12-14T09:00:00.000Z')`,
        )
        .run(playerId, day, own0.slug);
    }
    const cup2 = await t.get<HouseCupResponse>('/api/house-cup');
    const own2 = cup2.body.houses.find((row) => row.isPlayerHouse)!;
    expect(own2.activeMembers).toBe(2);
  });

  it('ограничивает доступ по списку ALLOWED_TELEGRAM_IDS', async () => {
    const t = await makeApp({ allowedTelegramIds: ['demo:tester'] });
    expect((await t.get<MeResponse>('/api/me')).status).toBe(200);
    const denied = await t.get<{ error: { code: string } }>('/api/me', 'tester2');
    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe('FORBIDDEN');
  });

  it('ежедневные задания доступны после онбординга, а старые практики удалены', async () => {
    const t = await makeApp();
    await completeOnboarding(t);
    const tasks = await t.get<DailyTasksResponse>('/api/daily-tasks');
    expect(tasks.body.tasks).toHaveLength(3);
    expect(tasks.body.tasks.map((task) => task.id)).toEqual(['potion', 'astrology', 'spells']);
    expect(tasks.body.cooldownHours).toBe(12);
    expect((await t.get('/api/practice/daily')).status).toBe(404);
    expect((await t.get('/api/practice/weekly')).status).toBe(404);
    expect((await t.post('/api/home/visit/intro')).status).toBe(404);
  });
});
