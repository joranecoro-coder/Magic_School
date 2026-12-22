// Типы, общие для сервера и веб-клиента. Контент приходит с сервера, поэтому
// клиент не хранит правильные ответы и шансы сундуков.

export type HouseSlug = 'vspolokh' | 'tumana' | 'zerkala' | 'korney';
export type Rarity = 'common' | 'rare' | 'epic' | 'mythic';
export type ItemType = 'hat' | 'mantle' | 'wand' | 'broom' | 'pet';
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
  pity: { every: number; itemId: string } | null;
}

export interface StreakReward {
  day: number;
  chestId: string;
}

export interface DustChestOffer {
  chestId: string;
  price: number;
  /** Сколько раз в неделю можно обменять пыль на этот сундук; без поля — без лимита. */
  weeklyLimit?: number;
}

export interface DustChestUsage {
  used: number;
  weeklyLimit: number | null;
  remaining: number | null;
  /** Момент сброса недельного лимита (ISO); null, если лимита нет. */
  resetAt: string | null;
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
  /** Минимум за успешно завершённое занятие; скорость добавляет очки до максимума. */
  studyMinimumPoints: number;
  weeklyChestId: string;
  welcomeChestId: string;
  /** Сундуки, которые можно купить за пыль, их цены и недельные лимиты. */
  dustChests: DustChestOffer[];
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
  /** Суммарный коэффициент надетых вещей на момент награды. */
  coefficient?: number;
  /** Очки личного рейтинга с учётом коэффициента (может быть дробным). */
  personalPointsAwarded?: number;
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
  /** Суммарный коэффициент надетых вещей (обычные дают 1.0). */
  coefficient: number;
  inventory: WardrobeItem[];
  unopened: UnopenedChest[];
  recentOpened: OpenedChestRecord[];
  chests: Chest[];
  /** Каталог всех предметов — нужен, чтобы показывать названия в шансах сундуков. */
  catalog: Item[];
  /** Сколько обменов пыли на каждый сундук уже потрачено за текущую неделю. */
  dustChestUsage: Record<string, DustChestUsage>;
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

export interface DestroyItemResponse {
  item: Item;
  dustGained: number;
  dust: number;
  remaining: number;
}

// ---------- Магические занятия («Обучение») ----------

export type StudySubject = 'spells' | 'potion' | 'creatures' | 'astrology';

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

export type StudyTrack = 'paw' | 'bird' | 'hoof' | 'serpent' | 'crab' | 'webbed';

export interface StudyCreature {
  id: string;
  name: string;
  color: string;
  track: StudyTrack;
}

export interface StudyTrackRound {
  id: string;
  track: StudyTrack;
  color: string;
  options: StudyCreature[];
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
  creatures: {
    title: string;
    subtitle: string;
    creatureCount: number;
    optionCount: number;
    timeLimitSec: number;
    creatures: StudyCreature[];
  };
  astrology: {
    title: string;
    subtitle: string;
    starCount: number;
    initialSequenceLength: number;
    maxSequenceLength: number;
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

export interface SpellTask extends TimedStudyTask {
  subject: 'spells';
  showMs: number;
  runes: StudyRune[];
  sequence: StudyRune[];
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

export interface CreatureTracksTask extends TimedStudyTask {
  subject: 'creatures';
  rounds: StudyTrackRound[];
}

export interface StudyStar {
  id: string;
  x: number;
  y: number;
  size: number;
}

export interface AstrologyTask extends TimedStudyTask {
  subject: 'astrology';
  sequenceLength: number;
  maxSequenceLength: number;
  showMsPerStar: number;
  stars: StudyStar[];
  sequence: string[];
}

export type StudyTask = SpellTask | PotionTask | CreatureTracksTask | AstrologyTask;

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
  sequenceLength?: number;
  nextSequenceLength?: number;
  /** Суммарный коэффициент надетых вещей на момент награды. */
  coefficient?: number;
  /** Очки личного рейтинга с учётом коэффициента (может быть дробным). */
  personalPointsAwarded?: number;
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
  | { taskKey: string; input: string[]; elapsedMs: number }
  | { taskKey: string; collected: string[]; stirred: boolean; elapsedMs: number }
  | { taskKey: string; answers: Record<string, string>; elapsedMs: number };

export interface ApiErrorShape {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
