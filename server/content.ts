import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import type {
  Character,
  Chest,
  Config,
  DailyQuizContent,
  House,
  HouseSlug,
  Item,
  SortingTestContent,
  StoryChapterContent,
  StudyContent,
  Wand,
  WandTestContent,
  WeeklyQuizContent,
} from '../shared/types';

export interface AppContent {
  contentDir: string;
  config: Config;
  houses: House[];
  characters: Character[];
  wands: Wand[];
  items: Item[];
  chests: Chest[];
  itemById: Map<string, Item>;
  chestById: Map<string, Chest>;
  houseBySlug: Map<HouseSlug, House>;
  characterById: Map<string, Character>;
  wandById: Map<string, Wand>;
  onboarding: { wand: WandTestContent; sorting: SortingTestContent };
  daily: DailyQuizContent[];
  weekly: WeeklyQuizContent[];
  story: StoryChapterContent[];
  study: StudyContent;
}

const HOUSE_SLUGS = ['vspolokh', 'tumana', 'zerkala', 'korney'] as const;

const colorsSchema = z.object({
  primary: z.string().min(4),
  soft: z.string().min(4),
  deep: z.string().min(4),
});

const houseSchema = z.object({
  slug: z.enum(HOUSE_SLUGS),
  name: z.string().min(2),
  element: z.string().min(2),
  wind: z.string().min(2),
  motto: z.string().min(2),
  latinMotto: z.string().min(2),
  symbol: z.enum(['lion', 'badger', 'raven', 'snake']),
  symbolName: z.string().min(2),
  colors: colorsSchema,
  description: z.string().min(10),
  lore: z.string().min(10),
  traits: z.array(z.string().min(2)).min(3),
  shadow: z.string().min(2),
  order: z.number().int().positive(),
});

const characterSchema = z.object({
  id: z.string().min(2),
  name: z.string().min(2),
  title: z.string().min(2),
  description: z.string().min(10),
  portrait: z.string().min(2).optional(),
  houseSlug: z.enum(['vspolokh', 'tumana', 'zerkala', 'korney']).optional(),
  gender: z.enum(['male', 'female']).optional(),
  skin: z.string().min(4),
  hair: z.string().min(4),
  eyes: z.string().min(4),
  accent: z.string().min(4),
  hairStyle: z.enum(['short', 'braid', 'long', 'curly']),
  order: z.number().int().positive(),
});

const wandSchema = z.object({
  id: z.string().min(2),
  name: z.string().min(2),
  wood: z.string().min(2),
  core: z.string().min(2),
  length: z.string().min(2),
  property: z.string().min(2),
  description: z.string().min(10),
  color: z.string().min(4),
});

const itemSchema = z.object({
  id: z.string().min(2),
  name: z.string().min(2),
  type: z.enum(['hat', 'mantle', 'wand', 'broom', 'pet']),
  rarity: z.enum(['common', 'rare', 'epic', 'mythic']),
  lootable: z.boolean(),
  houseSlug: z.enum(HOUSE_SLUGS).optional(),
  color: z.string().min(4).optional(),
  trim: z.string().min(4).optional(),
  glyph: z.string().min(2).optional(),
  variant: z.number().int().min(1).max(9).optional(),
  description: z.string().min(10),
  flavor: z.string().min(5),
});

const chestSchema = z.object({
  id: z.string().min(2),
  name: z.string().min(2),
  subtitle: z.string().min(2),
  description: z.string().min(10),
  accent: z.string().min(4),
  sources: z.array(z.string().min(2)).min(1),
  entries: z.array(z.object({ itemId: z.string().min(2), weight: z.number().positive() })).min(1),
  pity: z.object({ every: z.number().int().positive(), itemId: z.string().min(2) }).nullable(),
});

const configSchema = z.object({
  academyName: z.string().min(2),
  tagline: z.string().min(2),
  seasonName: z.string().min(2),
  seasonTagline: z.string().min(2),
  timezone: z.string().min(2),
  dailyPoints: z.array(z.number().int().positive()).min(1),
  weeklyPointsPerQuestion: z.number().int().positive(),
  weeklyRequiredPractices: z.number().int().positive(),
  studyCooldownHours: z.number().int().positive(),
  weeklyChestId: z.string().min(2),
  welcomeChestId: z.string().min(2),
  dustChests: z
    .array(z.object({ chestId: z.string().min(2), price: z.number().int().positive(), weeklyLimit: z.number().int().positive().optional() }))
    .min(1),
  starsChests: z.array(z.object({ chestId: z.string().min(2), price: z.number().int().positive() })).min(1),
  referral: z.object({ rewardChestId: z.string().min(2), thresholdPoints: z.number().int().positive() }),
  chapterRewardDust: z.number().int().nonnegative(),
  leaderboardSize: z.number().int().positive(),
  streakRewards: z.array(z.object({ day: z.number().int().positive(), chestId: z.string().min(2) })),
});

const onboardingOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(2),
});

const wandTestSchema = z.object({
  key: z.literal('wand'),
  title: z.string().min(2),
  intro: z.string().min(5),
  questions: z
    .array(
      z.object({
        id: z.string().min(1),
        prompt: z.string().min(5),
        options: z
          .array(onboardingOptionSchema.extend({ wands: z.record(z.string(), z.number()) }))
          .min(2),
      }),
    )
    .min(1),
});

const sortingTestSchema = z.object({
  key: z.literal('sorting'),
  title: z.string().min(2),
  intro: z.string().min(5),
  questions: z
    .array(
      z.object({
        id: z.string().min(1),
        prompt: z.string().min(5),
        options: z
          .array(onboardingOptionSchema.extend({ houses: z.record(z.string(), z.number()) }))
          .min(2),
      }),
    )
    .min(1),
});

const quizQuestionSchema = z.object({
  id: z.string().min(1),
  topic: z.string().min(2),
  prompt: z.string().min(5),
  options: z.array(z.string().min(1)).min(2),
  correctIndex: z.number().int().nonnegative(),
  explanation: z.string().min(5),
});

const quizSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(2),
  questions: z.array(quizQuestionSchema).min(1),
});

const RUNE_GLYPHS = ['flame', 'wave', 'wind', 'stone', 'star', 'moon', 'ice', 'bolt', 'leaf', 'eye', 'bell', 'key'] as const;
const STUDY_GLYPHS = ['leaf', 'drop', 'ember', 'root', 'flower', 'berry', 'mushroom', 'thorn', 'moss', 'crystal', 'feather', 'amber'] as const;

const studyProgressSchema = z.object({
  startLength: z.number().int().min(3).max(20),
  maxLength: z.number().int().min(3).max(20),
  basePoints: z.number().int().positive(),
  pointsPerLevel: z.number().int().nonnegative(),
});

const studySchema = z.object({
  spells: z.object({
    title: z.string().min(2),
    subtitle: z.string().min(2),
    ...studyProgressSchema.shape,
    startLength: z.number().int().min(3).max(12),
    maxLength: z.number().int().min(3).max(12),
    showMs: z.number().int().min(1000).max(30000),
    timeLimitSec: z.number().int().min(5).max(60),
    runes: z
      .array(
        z.object({
          id: z.string().min(1),
          name: z.string().min(2),
          color: z.string().min(4),
          glyph: z.enum(RUNE_GLYPHS),
        }),
      )
      .min(4)
      .max(12),
  }),
  potion: z.object({
    title: z.string().min(2),
    subtitle: z.string().min(2),
    ...studyProgressSchema.shape,
    startLength: z.number().int().min(3).max(12),
    maxLength: z.number().int().min(3).max(12),
    boardSize: z.number().int().min(3).max(12),
    showMs: z.number().int().min(1000).max(30000),
    collectSec: z.number().int().min(5).max(120),
    stirSec: z.number().int().min(5).max(60),
    recipes: z
      .array(z.object({ id: z.string().min(1), name: z.string().min(2), description: z.string().min(5) }))
      .min(1),
    ingredients: z
      .array(
        z.object({
          id: z.string().min(1),
          name: z.string().min(2),
          color: z.string().min(4),
          glyph: z.enum(STUDY_GLYPHS),
        }),
      )
      .min(4)
      .max(12),
  }),
  astrology: z.object({
    title: z.string().min(2),
    subtitle: z.string().min(2),
    ...studyProgressSchema.shape,
    startLength: z.number().int().min(3).max(20),
    maxLength: z.number().int().min(3).max(20),
    starCount: z.number().int().min(5).max(30),
    showMsPerStar: z.number().int().min(100).max(2000),
    baseTimeSec: z.number().int().min(5).max(90),
    secondsPerStar: z.number().int().min(1).max(5),
  }),
});

const storyBlockSchema = z.object({
  type: z.enum(['p', 'quote', 'dialogue']),
  text: z.string().min(3),
  speaker: z.string().min(2).optional(),
});

const storyChapterSchema = z.object({
  id: z.string().min(1),
  number: z.number().int().positive(),
  title: z.string().min(2),
  subtitle: z.string().min(2),
  summary: z.string().min(10),
  unlockPracticeCount: z.number().int().nonnegative(),
  readingMinutes: z.number().int().positive(),
  blocks: z.array(storyBlockSchema).min(1),
  choice: z.object({
    prompt: z.string().min(5),
    options: z.array(z.object({ id: z.string().min(1), label: z.string().min(2), outcome: z.string().min(5) })).min(2),
  }),
});

export class ContentValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Контент не прошёл проверку:\n- ${issues.join('\n- ')}`);
    this.name = 'ContentValidationError';
  }
}

export function findContentDir(explicit?: string): string {
  if (explicit) return path.resolve(explicit);
  if (process.env.CONTENT_DIR) return path.resolve(process.env.CONTENT_DIR);
  const candidates = [path.resolve(process.cwd(), 'content'), path.resolve(process.cwd(), '..', 'content'), path.resolve(process.cwd(), '..', '..', 'content')];
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, 'config.json'))) return candidate;
  }
  throw new Error(`Не найден каталог content. Искал: ${candidates.join(', ')}`);
}

function readJson(file: string): unknown {
  let raw: string;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch {
    throw new Error(`Не удалось прочитать файл ${file}`);
  }
  try {
    // UTF-8 BOM не должен ломать парсер, если файл редактировали в Блокноте.
    return JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch (error) {
    throw new Error(`Некорректный JSON в ${file}: ${(error as Error).message}`);
  }
}

function parseWith<T>(schema: z.ZodType<T>, file: string, issues: string[]): T | null {
  const result = schema.safeParse(readJson(file));
  if (!result.success) {
    for (const issue of result.error.issues) {
      issues.push(`${path.basename(file)}: ${issue.path.join('.') || '(корень)'} — ${issue.message}`);
    }
    return null;
  }
  return result.data;
}

function listJsonFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort((a, b) => a.localeCompare(b, 'en'));
}

export function loadContent(explicitDir?: string): AppContent {
  const contentDir = findContentDir(explicitDir);
  const issues: string[] = [];
  const read = <T>(schema: z.ZodType<T>, ...parts: string[]): T | null => parseWith(schema, path.join(contentDir, ...parts), issues);

  const config = read(configSchema, 'config.json');
  const housesRaw = read(z.array(houseSchema).length(4), 'houses.json');
  const charactersRaw = read(z.array(characterSchema).length(12), 'characters.json');
  const wands = read(z.array(wandSchema).min(1), 'wands.json');
  const items = read(z.array(itemSchema), 'items.json');
  const chests = read(z.array(chestSchema), 'chests.json');
  const wandTest = read(wandTestSchema, 'onboarding', 'wand-test.json');
  const sortingTest = read(sortingTestSchema, 'onboarding', 'sorting-test.json');
  const study = read(studySchema, 'study.json');

  const daily: DailyQuizContent[] = [];
  for (const file of listJsonFiles(path.join(contentDir, 'daily'))) {
    const parsed = read(quizSchema, 'daily', file);
    if (parsed) daily.push(parsed);
  }
  const weekly: WeeklyQuizContent[] = [];
  for (const file of listJsonFiles(path.join(contentDir, 'weekly'))) {
    const parsed = read(quizSchema, 'weekly', file);
    if (parsed) weekly.push(parsed);
  }
  const story: StoryChapterContent[] = [];
  for (const file of listJsonFiles(path.join(contentDir, 'story'))) {
    const parsed = read(storyChapterSchema, 'story', file);
    if (parsed) story.push(parsed);
  }

  if (issues.length > 0) throw new ContentValidationError(issues);
  if (!config || !housesRaw || !charactersRaw || !wands || !items || !chests || !wandTest || !sortingTest || !study) {
    throw new ContentValidationError(['Не удалось загрузить обязательные файлы контента']);
  }
  if (daily.length === 0) issues.push('daily/: нужен хотя бы один ежедневный набор вопросов');
  if (weekly.length === 0) issues.push('weekly/: нужен хотя бы один еженедельный набор вопросов');
  if (story.length === 0) issues.push('story/: нужна хотя бы одна глава');

  // --- Ссылочная целостность и правила игры ---
  const houseSlugs = new Set(housesRaw.map((h) => h.slug));
  for (const slug of HOUSE_SLUGS) if (!houseSlugs.has(slug)) issues.push(`houses.json: отсутствует дом «${slug}»`);
  if (new Set(housesRaw.map((h) => h.order)).size !== 4) issues.push('houses.json: поле order должно быть уникальным (1..4)');
  if (new Set(housesRaw.map((h) => h.symbol)).size !== 4) issues.push('houses.json: символы домов не должны повторяться');
  const houses = [...housesRaw].sort((a, b) => a.order - b.order);

  const characters = [...charactersRaw].sort((a, b) => a.order - b.order);
  if (new Set(characters.map((c) => c.id)).size !== characters.length) issues.push('characters.json: id персонажей должны быть уникальны');
  if (new Set(characters.map((c) => c.order)).size !== characters.length) issues.push('characters.json: поле order должно быть уникальным');

  const wandIds = new Set(wands.map((w) => w.id));
  if (wandIds.size !== wands.length) issues.push('wands.json: id палочек должны быть уникальны');

  const itemById = new Map<string, Item>();
  for (const item of items) {
    if (itemById.has(item.id)) issues.push(`items.json: повторяется id «${item.id}»`);
    if (item.type === 'mantle' && item.houseSlug && !houseSlugs.has(item.houseSlug)) {
      issues.push(`items.json: у «${item.id}» неизвестный дом «${item.houseSlug}»`);
    }
    itemById.set(item.id, item);
  }
  const lootableItems = items.filter((i) => i.lootable);
  if (lootableItems.length === 0) issues.push('items.json: нет предметов для сундуков (lootable: true)');
  for (const item of items) {
    if (item.rarity !== 'common' && !item.lootable) issues.push(`items.json: редкий и выше предмет «${item.id}» должен участвовать в сундуках`);
    if (!item.color) issues.push(`items.json: у «${item.id}» не указан color`);
  }
  const itemTypes = ['hat', 'mantle', 'wand', 'broom', 'pet'] as const;
  const rarities = ['common', 'rare', 'epic', 'mythic'] as const;
  for (const type of itemTypes) {
    for (const rarity of rarities) {
      if (rarity === 'common') {
        // Обычные вещи: 4 стартовых (lootable: false) и 4 выпадающих из сундуков (lootable: true).
        const starterCount = items.filter((item) => item.type === type && item.rarity === 'common' && !item.lootable).length;
        const dropCount = items.filter((item) => item.type === type && item.rarity === 'common' && item.lootable).length;
        if (starterCount !== 4) issues.push(`items.json: для ${type}/common стартовых должно быть 4 варианта, сейчас ${starterCount}`);
        if (dropCount !== 4) issues.push(`items.json: для ${type}/common выпадающих должно быть 4 варианта, сейчас ${dropCount}`);
        continue;
      }
      const count = items.filter((item) => item.type === type && item.rarity === rarity).length;
      if (count !== 4) issues.push(`items.json: для ${type}/${rarity} должно быть 4 варианта, сейчас ${count}`);
    }
  }
  for (const house of houses) {
    const starter = items.find((i) => i.rarity === 'common' && i.type === 'mantle' && i.houseSlug === house.slug);
    if (!starter) issues.push(`items.json: нет стартовой мантии для дома «${house.slug}»`);
  }
  const starterBroomItem = items.find((i) => i.id === 'broom-starter');
  if (!starterBroomItem || starterBroomItem.type !== 'broom' || starterBroomItem.rarity !== 'common' || starterBroomItem.lootable) {
    issues.push('items.json: нужна стартовая обычная метла broom-starter (lootable: false)');
  }

  const chestById = new Map<string, Chest>();
  for (const chest of chests) {
    if (chestById.has(chest.id)) issues.push(`chests.json: повторяется id «${chest.id}»`);
    chestById.set(chest.id, chest);
    for (const entry of chest.entries) {
      const item = itemById.get(entry.itemId);
      if (!item) issues.push(`chests.json: сундук «${chest.id}» ссылается на несуществующий предмет «${entry.itemId}»`);
      else if (!item.lootable) issues.push(`chests.json: сундук «${chest.id}» содержит стартовый предмет «${entry.itemId}»`);
    }
    if (chest.pity) {
      if (!chest.entries.some((e) => e.itemId === chest.pity!.itemId)) {
        issues.push(`chests.json: гарантированный предмет «${chest.pity.itemId}» не входит в сундук «${chest.id}»`);
      }
      if (!chestById.has(chest.id)) continue;
    }
  }
  if (!chestById.has(config.welcomeChestId)) issues.push(`config.json: welcomeChestId «${config.welcomeChestId}» не найден в chests.json`);
  if (!chestById.has(config.weeklyChestId)) issues.push(`config.json: weeklyChestId «${config.weeklyChestId}» не найден в chests.json`);
  for (const offer of config.dustChests) {
    if (!chestById.has(offer.chestId)) issues.push(`config.json: dustChests → «${offer.chestId}» не найден в chests.json`);
  }
  if (new Set(config.dustChests.map((offer) => offer.chestId)).size !== config.dustChests.length) {
    issues.push('config.json: dustChests не должен повторять один и тот же сундук');
  }
  for (const offer of config.starsChests) {
    if (!chestById.has(offer.chestId)) issues.push(`config.json: starsChests → «${offer.chestId}» не найден в chests.json`);
  }
  if (new Set(config.starsChests.map((offer) => offer.chestId)).size !== config.starsChests.length) {
    issues.push('config.json: starsChests не должен повторять один и тот же сундук');
  }
  if (!chestById.has(config.referral.rewardChestId)) {
    issues.push(`config.json: referral.rewardChestId «${config.referral.rewardChestId}» не найден в chests.json`);
  }
  const chestItemIds = new Set(chests.flatMap((chest) => chest.entries.map((entry) => entry.itemId)));
  for (const item of items) {
    if (item.lootable && !chestItemIds.has(item.id)) {
      issues.push(`chests.json: выпадающий предмет «${item.id}» не входит ни в один сундук`);
    }
  }
  for (const reward of config.streakRewards) {
    if (!chestById.has(reward.chestId)) issues.push(`config.json: streakRewards → «${reward.chestId}» не найден в chests.json`);
  }
  if (new Set(config.streakRewards.map((r) => r.day)).size !== config.streakRewards.length) {
    issues.push('config.json: дни наград за серию не должны повторяться');
  }
  // Магические занятия («Обучение»).
  const runeIds = new Set<string>();
  for (const rune of study.spells.runes) {
    if (runeIds.has(rune.id)) issues.push(`study.json: повторяется id руны «${rune.id}»`);
    runeIds.add(rune.id);
  }
  if (study.spells.startLength > study.spells.maxLength) {
    issues.push('study.json: стартовая длина заклинаний больше максимальной');
  }
  if (study.spells.maxLength > study.spells.runes.length) {
    issues.push('study.json: рун меньше, чем максимальная длина связки');
  }
  const ingredientIds = new Set<string>();
  for (const ingredient of study.potion.ingredients) {
    if (ingredientIds.has(ingredient.id)) issues.push(`study.json: повторяется id ингредиента «${ingredient.id}»`);
    ingredientIds.add(ingredient.id);
  }
  if (study.potion.startLength > study.potion.maxLength) {
    issues.push('study.json: стартовая длина рецепта больше максимальной');
  }
  if (study.potion.boardSize > study.potion.ingredients.length) {
    issues.push('study.json: boardSize не может быть больше числа ингредиентов');
  }
  if (study.potion.maxLength > study.potion.boardSize * 2) {
    issues.push('study.json: рецепт не может быть длиннее двух копий каждого ингредиента на доске');
  }
  if (new Set(study.potion.recipes.map((recipe) => recipe.id)).size !== study.potion.recipes.length) {
    issues.push('study.json: id рецептов должны быть уникальны');
  }
  if (study.astrology.startLength > study.astrology.maxLength) {
    issues.push('study.json: стартовая звёздная последовательность больше максимальной');
  }
  if (study.astrology.maxLength > study.astrology.starCount) {
    issues.push('study.json: длина последовательности астрологии не может быть больше числа звёзд');
  }

  // Проверка тестов палочки и распределения.
  const seenWandOptions = new Set<string>();
  const wandTotals = new Map<string, number>();
  for (const q of wandTest.questions) {
    if (seenWandOptions.has(q.id)) issues.push(`wand-test.json: повторяется id вопроса «${q.id}»`);
    seenWandOptions.add(q.id);
    for (const option of q.options) {
      for (const [wandId, weight] of Object.entries(option.wands)) {
        if (!wandIds.has(wandId)) issues.push(`wand-test.json: неизвестная палочка «${wandId}»`);
        wandTotals.set(wandId, (wandTotals.get(wandId) ?? 0) + weight);
      }
    }
  }
  for (const wandId of wandIds) {
    if ((wandTotals.get(wandId) ?? 0) <= 0) issues.push(`wand-test.json: палочка «${wandId}» не может выпасть ни при каком ответе`);
  }

  const seenSortingOptions = new Set<string>();
  const houseTotals = new Map<string, number>();
  for (const q of sortingTest.questions) {
    if (seenSortingOptions.has(q.id)) issues.push(`sorting-test.json: повторяется id вопроса «${q.id}»`);
    seenSortingOptions.add(q.id);
    for (const option of q.options) {
      for (const [slug, weight] of Object.entries(option.houses)) {
        if (!houseSlugs.has(slug as HouseSlug)) issues.push(`sorting-test.json: неизвестный дом «${slug}»`);
        houseTotals.set(slug, (houseTotals.get(slug) ?? 0) + weight);
      }
    }
  }
  for (const slug of houseSlugs) {
    if ((houseTotals.get(slug) ?? 0) <= 0) issues.push(`sorting-test.json: дом «${slug}» не может победить ни при каком ответе`);
  }

  // Проверка вопросов практик.
  const allQuestionIds = new Set<string>();
  const validateQuizSet = (set: DailyQuizContent, label: string, expectedCount?: number) => {
    if (expectedCount !== undefined && set.questions.length !== expectedCount) {
      issues.push(`${label}: должно быть ${expectedCount} вопроса(ов), сейчас ${set.questions.length}`);
    }
    set.questions.forEach((q, index) => {
      const qLabel = `${label} → ${q.id}`;
      if (allQuestionIds.has(q.id)) issues.push(`${label}: id вопроса «${q.id}» уже используется в другом наборе`);
      allQuestionIds.add(q.id);
      if (q.correctIndex >= q.options.length) issues.push(`${qLabel}: correctIndex=${q.correctIndex} вне диапазона вариантов`);
      if (new Set(q.options).size !== q.options.length) issues.push(`${qLabel}: варианты ответа повторяются`);
      if (!q.topic) issues.push(`${qLabel}: не указана тема`);
      if (index > 0 && expectedCount !== undefined && q.id === set.questions[index - 1].id) issues.push(`${qLabel}: повтор id`);
    });
  };
  daily.forEach((set, index) => validateQuizSet(set, `daily/${set.id || index}`, config.dailyPoints.length));
  weekly.forEach((set, index) => validateQuizSet(set, `weekly/${set.id || index}`));
  if (new Set(daily.map((s) => s.id)).size !== daily.length) issues.push('daily/: id наборов должны быть уникальны');
  if (new Set(weekly.map((s) => s.id)).size !== weekly.length) issues.push('weekly/: id наборов должны быть уникальны');

  // Сюжет.
  const chapterIds = new Set<string>();
  let previousUnlock = -1;
  story.forEach((chapter, index) => {
    if (chapterIds.has(chapter.id)) issues.push(`story/${chapter.id}: повторяется id главы`);
    chapterIds.add(chapter.id);
    if (chapter.number !== index + 1) issues.push(`story/: главы должны быть пронумерованы подряд (ожидалась ${index + 1}, получена ${chapter.number})`);
    if (chapter.unlockPracticeCount < previousUnlock) issues.push(`story/${chapter.id}: unlockPracticeCount не может уменьшаться`);
    previousUnlock = chapter.unlockPracticeCount;
    if (new Set(chapter.choice.options.map((o) => o.id)).size !== chapter.choice.options.length) {
      issues.push(`story/${chapter.id}: id вариантов выбора должны быть уникальны`);
    }
  });

  if (issues.length > 0) throw new ContentValidationError(issues);

  return {
    contentDir,
    config,
    houses,
    characters,
    wands,
    items,
    chests,
    itemById,
    chestById,
    houseBySlug: new Map(houses.map((h) => [h.slug, h])),
    characterById: new Map(characters.map((c) => [c.id, c])),
    wandById: new Map(wands.map((w) => [w.id, w])),
    onboarding: { wand: wandTest, sorting: sortingTest },
    daily,
    weekly,
    story,
    study,
  };
}
