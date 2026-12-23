// Типы, общие для сервера и веб-клиента. Контент приходит с сервера, поэтому
// клиент не хранит правильные ответы и шансы сундуков.

export type HouseSlug = 'vspolokh' | 'tumana' | 'zerkala' | 'korney';
export type Rarity = 'common' | 'elite' | 'mythic';
export type ItemType = 'wand' | 'broom' | 'pet' | 'artifact';
/** Надеваемые слоты гардероба. Палочка одна на игрока и в слоты не входит. */
export type EquipmentSlot = 'broom' | 'pet' | 'artifact';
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
  /** Дополнительный цвет отделки (метла, питомец, артефакт). */
  trim?: string;
  /** Ключ варианта отрисовки внутри слота. */
  glyph?: string;
  /** Вариант 1–4 для подбора силуэта. */
  variant?: number;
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
  /** Гарантия редкости: например, каждый 5-й «Звёздный» сундук даёт mythic. */
  pity: { every: number; rarity: Rarity } | null;
}

/** Шанс конкретного предмета в сундуке (в процентах, сумма по сундуку — 100). */
export interface ChestOddsEntry {
  itemId: string;
  percent: number;
}

/** Суммарный шанс редкости в сундуке (в процентах, сумма — 100). */
export interface ChestRarityOdds {
  rarity: Rarity;
  percent: number;
}

/** Сундук для клиента: только вероятности, без внутренних весов. */
export interface ChestView extends Omit<Chest, 'entries'> {
  entries: ChestOddsEntry[];
  rarityOdds: ChestRarityOdds[];
}

export interface StreakReward {
  day: number;
  chestId: string;
}

export interface StarsChestOffer {
  chestId: string;
  /** Цена в Telegram Stars (валюта XTR). */
  price: number;
}

export interface ReferralConfig {
  rewardChestId: string;
  thresholdPoints: number;
  /** Сколько активных рефералов дают один бесплатный сундук. */
  activePerChest: number;
  /** Сколько очков факультету и личных очков получает пригласивший за каждого активного друга. */
  activeFriendPoints: number;
}

export interface DustChestOffer {
  chestId: string;
  price: number;
  /** Кулдаун покупки за пыль в часах; без поля — без ограничения. */
  cooldownHours?: number;
}

export interface ChestCooldownState {
  nextAvailableAt: string | null;
  retryAfterSeconds: number;
}

export interface ReferralFreeState {
  activeReferrals: number;
  activePerChest: number;
  freeEarned: number;
  freeUsed: number;
  freeAvailable: number;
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
  /** Через сколько часов после выполнения ежедневное задание снова доступно. */
  studyCooldownHours: number;
  /** Базовые очки дому за выполнение ежедневного задания (умножаются на коэффициент). */
  studyRewardPoints: number;
  /** Фиксированная награда Магической пылью за одно ежедневное задание. */
  dailyTaskDustReward: number;
  /** Сколько очков дому даёт ежедневный вход на вкладку «Занятия». */
  studyEntryPoints: number;
  /** Сундук за ежедневный вход на вкладку «Занятия». */
  studyEntryChestId: string;
  weeklyChestId: string;
  welcomeChestId: string;
  /** Сундуки, которые можно купить за пыль, их цены и недельные лимиты. */
  dustChests: DustChestOffer[];
  /** Сундуки, которые можно купить за Telegram Stars, и их цены в звёздах. */
  starsChests: StarsChestOffer[];
  /** Реферальная награда: сундук за достижение порога очков приглашённым. */
  referral: ReferralConfig;
  chapterRewardDust: number;
  leaderboardSize: number;
  streakRewards: StreakReward[];
}

export type PublicConfig = Omit<Config, 'welcomeChestId' | 'weeklyChestId' | 'streakRewards' | 'studyEntryChestId'>;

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
  /** Суммарный коэффициент надетых вещей на момент награды. */
  coefficient?: number;
  /** Очки личного рейтинга с учётом коэффициента (может быть дробным). */
  personalPointsAwarded?: number;
  /** Начислено Магической пыли за задание. */
  dustAwarded?: number;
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
  /** Личные очки с учётом коэффициента образа; не уменьшают вклад дома. */
  personalPoints: number;
  createdAt: string;
}

export interface MeResponse {
  player: PlayerState;
  house: House | null;
  starterWand: Wand | null;
  /** Выбранный персонаж и каталог для выбора/смены образа. */
  character: Character | null;
  characters: Character[];
  /** Надетые предметы из вечной коллекции (по одному на слот). */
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
  nextAvailableAt?: string;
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

export interface DailyVisitDay {
  day: number;
  points: number;
  chestId: string;
  chestName: string;
}

export interface DailyVisitState {
  gameDay: string;
  claimedToday: boolean;
  streakDay: number;
  points: number;
  chestId: string;
  chestName: string;
  nextAvailableAt: string | null;
  schedule: DailyVisitDay[];
  introSeen: boolean;
}

export interface ClaimDailyVisitResponse {
  claimed: boolean;
  streakDay: number;
  pointsAwarded: number;
  chestsGranted: GrantedChest[];
  dailyVisit: DailyVisitState;
}

export interface HomeResponse {
  dailyVisit: DailyVisitState;
  cup: {
    leaderName: string | null;
    leaderColor: string | null;
    playerHouseRank: number | null;
    playerWeeklyPoints: number;
    /** Короткая таблица для визуальной гонки на главной. */
    standings: {
      slug: HouseSlug;
      name: string;
      symbol: House['symbol'];
      color: string;
      soft: string;
      totalPoints: number;
      rank: number;
      isPlayerHouse: boolean;
    }[];
  };
  unopenedChestsCount: number;
  hasWelcomeChest: boolean;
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
    /** Все очки вклада игрока в дом за всё время (без коэффициента). */
    allTimePoints: number;
    /** Личные очки за неделю с учётом коэффициента образа. */
    personalWeeklyPoints: number;
    /** Личные очки за всё время с учётом коэффициента образа. */
    personalAllTimePoints: number;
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
  /** Итоговый множитель: 1.00 + бонусы надетых вещей (максимум 1.45). */
  coefficient: number;
  multiplier: number;
  equipped: Record<EquipmentSlot, Item | null>;
  inventory: WardrobeItem[];
  unopened: UnopenedChest[];
  recentOpened: OpenedChestRecord[];
  chests: ChestView[];
  /** Каталог всех 36 предметов — нужен, чтобы показывать названия в шансах сундуков. */
  catalog: Item[];
  chestCooldowns: Record<string, ChestCooldownState>;
  referralFree: ReferralFreeState;
}

export interface CollectionItemView extends Item {
  is_unlocked: boolean;
}

export interface CollectionProgress {
  unlocked: number;
  total: number;
}

export interface CollectionResponse {
  items: CollectionItemView[];
  equipped: Record<EquipmentSlot, Item | null>;
  equipment: Record<EquipmentSlot, string | null>;
  multiplier: number;
  coefficient: number;
  progress: Record<Rarity, CollectionProgress>;
  dust: number;
}

export interface OpenChestResponse {
  chest: { id: number; chestId: string; name: string };
  item: Item;
  rarity: Rarity;
  is_duplicate: boolean;
  isDuplicate: boolean;
  dust_gained: number;
  dustGained: number;
  dust: number;
  is_upgrade: boolean;
  opened_at: string;
}

export interface EquipResponse {
  equipment: Record<EquipmentSlot, string | null>;
  equipped: Record<EquipmentSlot, Item | null>;
  multiplier: number;
  coefficient: number;
}

export interface BuyDustChestResponse {
  chest: UnopenedChest;
  dust: number;
  price: number;
}

export interface DestroyItemResponse {
  item: Item;
  dustGained: number;
  dust: number;
  remaining: number;
}

// ---------- Занятия ----------

export type StudySubject = 'potion' | 'astrology';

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

export interface StudyContent {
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
  astrology: {
    title: string;
    subtitle: string;
    starCount: number;
    sequenceLength: number;
    showMsPerStar: number;
    baseTimeSec: number;
    secondsPerStar: number;
  };
}

export interface TimedStudyTask {
  taskKey: string;
  title: string;
  maxPoints: number;
  timeLimitSec: number;
}

export interface PotionTask extends TimedStudyTask {
  subject: 'potion';
  showMs: number;
  collectSec: number;
  stirSec: number;
  recipeName: string;
  recipeDescription: string;
  recipe: StudyIngredient[];
  board: StudyIngredient[];
}

export interface StudyStar {
  id: string;
  x: number;
  y: number;
  size: number;
}

export interface AstrologyTask extends TimedStudyTask {
  subject: 'astrology';
  showMsPerStar: number;
  stars: StudyStar[];
  sequence: string[];
}

export type StudyTask = PotionTask | AstrologyTask;

export interface StudyResult {
  subject: StudySubject;
  taskKey: string;
  title: string;
  score: number;
  maxScore: number;
  pointsAwarded: number;
  correctCount: number;
  totalCount: number;
  elapsedMs: number;
  nextAvailableAt?: string;
  /** Суммарный коэффициент надетых вещей на момент награды. */
  coefficient?: number;
  /** Очки личного рейтинга с учётом коэффициента (может быть дробным). */
  personalPointsAwarded?: number;
  /** Начислено Магической пыли за задание. */
  dustAwarded?: number;
  note: string;
  gameDay: string;
  weekKey: string;
}

export interface DailyTaskView {
  id: 'potion' | 'astrology';
  title: string;
  subtitle: string;
  status: 'available' | 'cooldown';
  nextAvailableAt?: string;
  maxPoints: number;
  dustReward: number;
  result?: { score: number; maxScore: number; pointsAwarded: number; dustAwarded?: number };
}

export interface DailyTasksResponse {
  cooldownHours: number;
  basePoints: number;
  dustReward: number;
  multiplier: number;
  tasks: DailyTaskView[];
}

export interface StudySubjectState {
  subject: StudySubject;
  title: string;
  subtitle: string;
  maxPoints: number;
  status: 'available' | 'cooldown';
  nextAvailableAt?: string;
  task?: StudyTask;
  result?: StudyResult;
}

export interface StudyEntryRewardState {
  points: number;
  claimedToday: boolean;
}

export interface StudyResponse {
  cooldownHours: number;
  rewardPoints: number;
  dustReward: number;
  subjects: StudySubjectState[];
}

export interface StudyEntryResponse {
  gameDay: string;
  granted: boolean;
  /** Начислено сейчас; 0, если награда за этот игровой день уже получена. */
  pointsAwarded: number;
  personalPointsAwarded: number;
  chestsGranted: GrantedChest[];
}

export type StudySubmission =
  | { taskKey: string; input: string[]; elapsedMs: number }
  | { taskKey: string; collected: string[]; stirred: boolean; elapsedMs: number };

// ---------- Покупка сундуков за Telegram Stars ----------

export interface BuyChestResponse {
  mode: 'telegram' | 'demo';
  paymentId: number;
  chestId: string;
  chestName: string;
  stars: number;
  /** Для Telegram-режима — ссылка на счёт, которую открывает WebApp.openInvoice. */
  invoiceUrl?: string;
}

export interface PaymentStatusResponse {
  id: number;
  chestId: string;
  stars: number;
  status: 'pending' | 'paid' | 'failed';
  granted: boolean;
}

// ---------- Рефералы («Друзья») ----------

export interface ReferralInvited {
  id: number;
  displayName: string;
  houseSlug: HouseSlug | null;
  houseName: string | null;
  points: number;
  joinedAt: string;
  rewardGranted: boolean;
  rewardGrantedAt: string | null;
}

export interface ReferralsResponse {
  code: string;
  /** Готовая ссылка-приглашение; пустая строка — собрать на клиенте из code. */
  link: string;
  thresholdPoints: number;
  rewardChestId: string;
  rewardChestName: string;
  rewardChestAccent: string;
  invited: ReferralInvited[];
  totalInvited: number;
  rewardedCount: number;
  activePerChest: number;
  /** Награда пригласившему за каждого активного друга: очки факультету и личные очки. */
  activeFriendPoints: number;
  activeInvitedCount: number;
  freeChestsEarned: number;
  freeChestsUsed: number;
  freeChestsAvailable: number;
}

export interface BindReferralResponse {
  bound: boolean;
  reason: 'bound' | 'already_bound' | 'self' | 'not_eligible' | 'unknown_code';
}

export interface ApiErrorShape {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
