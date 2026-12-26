import type { EquipmentSlot, Item, ItemType, Rarity, StudySubject } from './types';

export const RARITY_META: Record<
  Rarity,
  { label: string; adjective: string; dust: number; order: number; coefficient: number; bonus: number; color: string }
> = {
  common: { label: 'Обычный', adjective: 'Обычная находка', dust: 50, order: 1, coefficient: 1.05, bonus: 0.05, color: '#B8BDCC' },
  elite: { label: 'Элитный', adjective: 'Элитная находка', dust: 120, order: 2, coefficient: 1.1, bonus: 0.1, color: '#9B8CFF' },
  mythic: { label: 'Мифический', adjective: 'Мифическая находка', dust: 300, order: 3, coefficient: 1.15, bonus: 0.15, color: '#F2C05C' },
};

export const RARITY_ORDER: Rarity[] = ['common', 'elite', 'mythic'];

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  wand: 'Палочка',
  broom: 'Метла',
  pet: 'Питомец',
  artifact: 'Артефакт',
  grimoire: 'Гримуар',
};

/** Порядок типов в коллекции и гардеробе. */
export const ITEM_TYPE_ORDER: ItemType[] = ['broom', 'artifact', 'pet', 'grimoire', 'wand'];

export const SLOT_LABELS: Record<EquipmentSlot, string> = {
  broom: 'Метла',
  artifact: 'Артефакт',
  pet: 'Питомец',
  grimoire: 'Книга',
};

/** Слоты образа в гардеробе. Палочка одна на игрока и в слоты не входит. */
export const SLOT_ORDER: EquipmentSlot[] = ['broom', 'artifact', 'pet', 'grimoire'];

/** Порядок ежедневных заданий на вкладке «Задания». */
export const STUDY_SUBJECTS: StudySubject[] = ['potion', 'astrology', 'spells'];

/** Ежедневный вход: длина цикла, шаг очков и расписание сундуков по дням 1–7. */
export const DAILY_VISIT_DAYS = 7;
export const DAILY_VISIT_POINT_STEP = 25;
export const DAILY_VISIT_CHEST_SCHEDULE = ['travel', 'travel', 'travel', 'forged', 'travel', 'forged', 'star'] as const;
/** Стабильные награды после первого 7-дневного круга: обычный/«Кованый»/«Звёздный» сундук. */
export const DAILY_VISIT_STABLE_POINTS = 100;
export const DAILY_VISIT_FORGED_POINTS = 150;
export const DAILY_VISIT_STAR_POINTS = 175;

/** Рабочая область SVG-фигур заклятий (совпадает с content/study.json → spells.figures). */
export const SPELL_FIGURE_WIDTH = 340;
export const SPELL_FIGURE_HEIGHT = 220;

/** Максимальный множитель экипировки: 4 слота × +0.15 = 1.60. */
export const MAX_EQUIPMENT_COEFFICIENT_HUNDREDTHS = 160;

/** Неоткрытый предмет в пуле своей редкости весит в 3 раза больше уже открытого. */
export const UNOWNED_ITEM_WEIGHT_MULTIPLIER = 3;

/** Сколько попыток даётся на одно ежедневное задание до кулдауна. */
export const MAX_STUDY_ATTEMPTS = 3;

/** Процент базовой награды за полное прохождение с 1-й, 2-й и 3-й попытки. */
export const STUDY_ATTEMPT_REWARD_PERCENTS = [100, 75, 50] as const;

/** Базовые очки за полное прохождение с учётом номера попытки (без множителя экипировки). */
export function studyAttemptReward(basePoints: number, attemptNumber: number): number {
  const attempt = Math.min(MAX_STUDY_ATTEMPTS, Math.max(1, Math.trunc(attemptNumber)));
  return Math.round((basePoints * STUDY_ATTEMPT_REWARD_PERCENTS[attempt - 1]!) / 100);
}

/**
 * Итоговый множитель игрока: база 1.00 + бонусы надетых предметов
 * (обычный +0.05, элитный +0.10, мифический +0.15), максимум 1.60.
 * Возвращает сотые доли, чтобы не терять точность.
 */
export function equipmentCoefficientHundredths(equipped: Partial<Record<EquipmentSlot, { rarity: Rarity } | null>>): number {
  const total = Object.values(equipped).reduce((sum, item) => {
    if (!item) return sum;
    return sum + Math.round(RARITY_META[item.rarity].bonus * 100);
  }, 100);
  return Math.min(MAX_EQUIPMENT_COEFFICIENT_HUNDREDTHS, total);
}

/** Стартовых предметов больше нет: все 36 предметов открываются из сундуков. */
export function isProtectedStarterItem(_item: Pick<Item, 'rarity' | 'lootable'>): boolean {
  return false;
}

/** Личные очки в сотых: база × коэффициент, без округления до целых. */
export function personalPointsHundredths(basePoints: number, coefficientHundredths: number): number {
  return Math.round(basePoints * coefficientHundredths);
}
