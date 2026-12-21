// Типы, общие для сервера и веб-клиента. Контент приходит с сервера, поэтому
// клиент не хранит правильные ответы и шансы сундуков.

export type HouseSlug = 'vspolokh' | 'tumana' | 'zerkala' | 'korney';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type ItemType = 'mantle' | 'wand' | 'broom' | 'pet' | 'frame';
export type EquipmentSlot = ItemType;
export type Stage = 'letter' | 'wand_test' | 'wand_result' | 'character' | 'sorting_test' | 'sorting_result' | 'ready';

export type HairStyle = 'short' | 'braid' | 'long' | 'curly';

/** Персонаж каталога; новые игроки выбирают один из двух портретов своего дома. */
export interface Character {
  id: string;
  name: string;
  title: string;
  description: string;
  /** Optional full-body generated portrait, stored under /students/. */
  portrait?: string;
  /** House-inspired costume for portrait art; sorting remains an independent quiz. */
  houseSlug?: HouseSlug;
  gender?: 'male' | 'female';
  skin: string;
  hair: string;
  eyes: string;
  accent: string;
  hairStyle: HairStyle;
  order: number;
}

export interface HouseColors {
  primary: string;
  soft: string;
  deep: string;
}

export interface House {
  slug: HouseSlug;
  name: string;
  element: string;
  wind: string;
  motto: string;
  /** Девиз на латыни — для гербовой ленты. */
  latinMotto: string;
  symbol: 'lion' | 'badger' | 'raven' | 'snake';
  symbolName: string;
  colors: HouseColors;
  description: string;
  lore: string;
  traits: string[];
  shadow: string;
  order: number;
}

export interface Wand {
  id: string;
  name: string;
  wood: string;
  core: string;
  length: string;
  property: string;
  description: string;
  color: string;
}

export interface Item {
  id: string;
  name: string;
  type: ItemType;
  rarity: Rarity;
  lootable: boolean;
  houseSlug?: HouseSlug;
  /** Цвет предмета для отрисовки на персонаже и в плитке. */
  color?: string;
  /** Дополнительный цвет отделки (мантия, метла). */
  trim?: string;
  description: string;
  flavor: string;
}

export interface ChestEntry {
  itemId: string;
  weight: number;
}

export interface Chest {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  accent: string;
  sources: string[];
  entries: ChestEntry[];
  pity: { every: number; itemId: string } | null;
}

export interface StreakReward {
  day: number;
  chestId: string;
}

export interface Config {
  academyName: string;
  tagline: string;
  seasonName: string;
  seasonTagline: string;
  timezone: string;
  dailyPoints: number[];
  weeklyPointsPerQuestion: number;
  weeklyRequiredPractices: number;
  /** Через сколько часов обновляется пара магических занятий (делитель 24). */
  studySlotHours: number;
  /** Максимум очков дому за каждое занятие. */
  studyPoints: Record<StudySubject, number>;
  weeklyChestId: string;
  welcomeChestId: string;
  /** Базовый сундук, который можно купить за пыль. */
  dustChestId: string;
  /** Цена базового сундука в пыли. */
  dustChestPrice: number;
  chapterRewardDust: number;
  leaderboardSize: number;
  streakRewards: StreakReward[];
}

export type PublicConfig = Omit<Config, 'welcomeChestId' | 'weeklyChestId' | 'streakRewards'>;

export interface OnboardingOptionContent {
  id: string;
  text: string;
}

export interface WandOptionContent extends OnboardingOptionContent {
  wands: Record<string, number>;
}

export interface SortingOptionContent extends OnboardingOptionContent {
  houses: Partial<Record<HouseSlug, number>>;
}

export interface OnboardingQuestionContent<TOption> {
  id: string;
  prompt: string;
  options: TOption[];
}

export interface WandTestContent {
  key: 'wand';
  title: string;
  intro: string;
  questions: OnboardingQuestionContent<WandOptionContent>[];
}

export interface SortingTestContent {
  key: 'sorting';
  title: string;
  intro: string;
  questions: OnboardingQuestionContent<SortingOptionContent>[];
}

export interface QuizQuestionContent {
  id: string;
  topic: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DailyQuizContent {
  id: string;
  title: string;
  questions: QuizQuestionContent[];
}

export type WeeklyQuizContent = DailyQuizContent;

export interface StoryBlock {
  type: 'p' | 'quote' | 'dialogue';
  text: string;
  speaker?: string;
}

export interface StoryChoiceOptionContent {
  id: string;
  label: string;
  outcome: string;
}

export interface StoryChapterContent {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  summary: string;
  unlockPracticeCount: number;
  readingMinutes: number;
  blocks: StoryBlock[];
  choice: {
    prompt: string;
    options: StoryChoiceOptionContent[];
  };
}

// ---------- Публичные DTO API ----------

export interface PublicQuestion {
  id: string;
  topic?: string;
  prompt: string;
  options: string[];
}

export interface PublicQuiz {
  key: string;
  kind: 'wand' | 'sorting' | 'daily' | 'weekly';
  title: string;
  intro?: string;
  questions: PublicQuestion[];
}

export interface GrantedChest {
  chestId: string;
  name: string;
  sourceLabel: string;
}

export interface QuizFeedback {
  questionId: string;
  topic: string;
  prompt: string;
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface PracticeResult {
  kind: 'daily' | 'weekly';
  quizKey: string;
  title: string;
  score: number;
  maxScore: number;
  pointsAwarded: number;
  correctCount: number;
  totalCount: number;
  feedback: QuizFeedback[];
  chestsGranted: GrantedChest[];
  streakAfter?: number;
  gameDay: string;
  weekKey: string;
}

export interface PlayerState {
  id: number;
  firstName: string;
  username: string | null;
  displayName: string;
  characterId: string | null;
  houseSlug: HouseSlug | null;
  stage: Stage;
  starterWandId: string | null;
  dust: number;
  streakCurrent: number;
  streakBest: number;
  lastPracticeDay: string | null;
  practiceCount: number;
  createdAt: string;
}

export interface MeResponse {
  player: PlayerState;
  house: House | null;
  starterWand: Wand | null;
  /** Выбранный персонаж и каталог для выбора/смены образа. */
  character: Character | null;
  characters: Character[];
  /** Надетые предметы (с учётом стартовых мантии, метлы и палочки). */
  equipped: Record<EquipmentSlot, Item | null>;
  houses: House[];
  config: PublicConfig;
  gameDay: string;
  weekKey: string;
  /** Момент (ISO), когда обновятся задания дня — ближайшая полночь по времени академии. */
  resetAt: string;
  unopenedChestsCount: number;
}

export interface WandScoreRow {
  wandId: string;
  name: string;
  score: number;
  percent: number;
}

export interface WandResultResponse {
  wand: Wand;
  scores: WandScoreRow[];
  confirmed: boolean;
}

export interface SortingScoreRow {
  houseSlug: HouseSlug;
  name: string;
  score: number;
  percent: number;
  color: string;
}

export interface SortingResultResponse {
  house: House;
  scores: SortingScoreRow[];
  confirmed: boolean;
}

export interface SubmitAnswerPayload {
  quizKey: string;
  answers: Record<string, number>;
}

export interface DailyPracticeResponse {
  status: 'available' | 'completed';
  gameDay: string;
  quiz?: PublicQuiz & { maxScore: number; questionPoints: number[] };
  result?: PracticeResult;
}

export interface WeeklyPracticeResponse {
  status: 'locked' | 'available' | 'completed';
  weekKey: string;
  practicesDone: number;
  practicesRequired: number;
  quiz?: PublicQuiz & { maxScore: number };
  result?: PracticeResult;
}

export interface HomeResponse {
  daily: {
    status: 'available' | 'completed';
    title: string;
    score?: number;
    maxScore: number;
    pointsAwarded?: number;
  };
  weekly: {
    status: 'locked' | 'available' | 'completed';
    title: string;
    practicesDone: number;
    practicesRequired: number;
    score?: number;
    maxScore: number;
    pointsAwarded?: number;
  };
  story: {
    unlocked: number;
    completed: number;
    total: number;
    next: StoryChapterSummary | null;
  };
  cup: {
    leaderName: string | null;
    leaderColor: string | null;
    playerHouseRank: number | null;
    playerHouseAverage: number | null;
    playerWeeklyPoints: number;
    /** Короткая таблица для визуальной гонки на главной. */
    standings: {
      slug: HouseSlug;
      name: string;
      symbol: House['symbol'];
      color: string;
      soft: string;
      average: number;
      rank: number;
      isPlayerHouse: boolean;
    }[];
  };
  unopenedChestsCount: number;
}

export interface StoryChapterSummary {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  summary: string;
  unlockPracticeCount: number;
  readingMinutes: number;
  unlocked: boolean;
  completed: boolean;
  selectedChoiceId: string | null;
  rewardDust: number;
}

export interface StoryListResponse {
  chapters: StoryChapterSummary[];
  practiceCount: number;
  completedCount: number;
  nextChapterId: string | null;
}

export interface StoryChapterResponse {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  summary: string;
  unlockPracticeCount: number;
  readingMinutes: number;
  rewardDust: number;
  blocks: StoryBlock[];
  choice: {
    prompt: string;
    options: { id: string; label: string; outcome?: string }[];
  };
  unlocked: boolean;
  completed: boolean;
  selectedChoiceId: string | null;
  selectedOutcome: string | null;
}

export interface StoryChooseResponse {
  chapterId: string;
  choiceId: string;
  outcome: string;
  dustAwarded: number;
  dust: number;
}

export interface HouseCupRow {
  slug: HouseSlug;
  name: string;
  symbol: House['symbol'];
  colors: HouseColors;
  rank: number;
  totalPoints: number;
  activeMembers: number;
  average: number;
  isPlayerHouse: boolean;
  topContributors: { name: string; points: number; isPlayer: boolean }[];
}

export interface HouseCupResponse {
  weekKey: string;
  weekStart: string;
  weekEnd: string;
  timezone: string;
  houses: HouseCupRow[];
  player: {
    houseSlug: HouseSlug | null;
    weeklyPoints: number;
    weeklyRank: number | null;
    activeMembers: number;
    average: number;
    /** Все очки игрока за всё время (личная копилка). */
    allTimePoints: number;
    /** Суммарные очки родного дома за текущую неделю. */
    houseTotalPoints: number;
    /** Доля игрока в очках дома за неделю, в процентах (0–100). */
    contributionShare: number;
  };
  rules: string;
}

export interface WardrobeItem {
  item: Item;
  quantity: number;
  equipped: boolean;
}

export interface UnopenedChest {
  id: number;
  chestId: string;
  chest: Chest;
  sourceLabel: string;
  acquiredAt: string;
}

export interface OpenedChestRecord {
  id: number;
  chestId: string;
  chestName: string;
  itemId: string;
  itemName: string;
  rarity: Rarity;
  openedAt: string;
}

export interface WardrobeResponse {
  dust: number;
  starterWand: Wand;
  equipment: Record<EquipmentSlot, string | null>;
  inventory: WardrobeItem[];
  unopened: UnopenedChest[];
  recentOpened: OpenedChestRecord[];
  chests: Chest[];
  /** Каталог всех предметов — нужен, чтобы показывать названия в шансах сундуков. */
  catalog: Item[];
}

export interface OpenChestResponse {
  chest: { id: number; chestId: string; name: string };
  item: Item;
  isDuplicate: boolean;
  dustGained: number;
  dust: number;
  inventoryItem: WardrobeItem;
  openedAt: string;
}

export interface EquipResponse {
  equipment: Record<EquipmentSlot, string | null>;
}

export interface BuyDustChestResponse {
  chest: UnopenedChest;
  dust: number;
  price: number;
}

// ---------- Магические занятия («Обучение») ----------

export type StudySubject = 'spells' | 'potion' | 'herbology';

export interface StudyRune {
  id: string;
  name: string;
  color: string;
  glyph: string;
}

export interface StudyIngredient {
  id: string;
  name: string;
  color: string;
  glyph: string;
}

export interface StudyRecipe {
  id: string;
  name: string;
  description: string;
}

export interface StudyBasket {
  id: string;
  name: string;
  hint: string;
}

/** Растение, которое видит клиент (без правильной корзины). */
export interface StudyPlant {
  id: string;
  name: string;
  hint: string;
  color: string;
  glyph: string;
}

export interface StudyPlantContent extends StudyPlant {
  basket: string;
}

export interface StudyContent {
  spells: {
    title: string;
    subtitle: string;
    sequenceLength: number;
    showMs: number;
    timeLimitSec: number;
    runes: StudyRune[];
  };
  potion: {
    title: string;
    subtitle: string;
    recipeLength: number;
    boardSize: number;
    showMs: number;
    collectSec: number;
    stirSec: number;
    recipes: StudyRecipe[];
    ingredients: StudyIngredient[];
  };
  herbology: {
    title: string;
    subtitle: string;
    plantCount: number;
    timeLimitSec: number;
    baskets: StudyBasket[];
    plants: StudyPlantContent[];
  };
}

export interface SpellTask {
  subject: 'spells';
  taskKey: string;
  title: string;
  maxPoints: number;
  showMs: number;
  timeLimitSec: number;
  runes: StudyRune[];
  sequence: StudyRune[];
}

export interface PotionTask {
  subject: 'potion';
  taskKey: string;
  title: string;
  maxPoints: number;
  showMs: number;
  collectSec: number;
  stirSec: number;
  recipeName: string;
  recipeDescription: string;
  recipe: StudyIngredient[];
  board: StudyIngredient[];
}

export interface HerbologyTask {
  subject: 'herbology';
  taskKey: string;
  title: string;
  maxPoints: number;
  timeLimitSec: number;
  plantCount: number;
  plants: StudyPlant[];
  baskets: StudyBasket[];
}

export type StudyTask = SpellTask | PotionTask | HerbologyTask;

export interface StudyResult {
  subject: StudySubject;
  taskKey: string;
  title: string;
  score: number;
  maxScore: number;
  pointsAwarded: number;
  correctCount: number;
  totalCount: number;
  note: string;
  gameDay: string;
  weekKey: string;
}

export interface StudySubjectState {
  subject: StudySubject;
  title: string;
  subtitle: string;
  maxPoints: number;
  status: 'available' | 'completed';
  task?: StudyTask;
  result?: StudyResult;
}

export interface StudySession {
  key: string;
  slot: number;
  totalSlots: number;
  startsAt: string;
  endsAt: string;
}

export interface StudyResponse {
  session: StudySession;
  subjects: StudySubjectState[];
}

export type StudySubmission =
  | { taskKey: string; input: string[] }
  | { taskKey: string; collected: string[]; stirred: boolean }
  | { taskKey: string; answers: Record<string, string> };

export interface ApiErrorShape {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
