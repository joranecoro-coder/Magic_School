import {
  DAILY_VISIT_CHEST_SCHEDULE,
  DAILY_VISIT_DAYS,
  DAILY_VISIT_FORGED_POINTS,
  DAILY_VISIT_POINT_STEP,
  DAILY_VISIT_STABLE_POINTS,
  DAILY_VISIT_STAR_POINTS,
  MAX_EQUIPMENT_COEFFICIENT_HUNDREDTHS,
  MAX_STUDY_ATTEMPTS,
  RARITY_META,
  RARITY_ORDER,
  STUDY_SUBJECTS,
  UNOWNED_ITEM_WEIGHT_MULTIPLIER,
  studyAttemptReward,
} from './constants';
import type { Config, PublicConfig, StudySubject } from './types';

export interface RuleLine {
  title: string;
  text: string;
}

/** Названия ежедневных заданий — единый источник для контента, интерфейса и бота. */
export const STUDY_SUBJECT_TITLES: Record<StudySubject, string> = {
  potion: 'Зельеварение',
  astrology: 'Астрология',
  spells: 'Заклятья',
};

const COUNT_WORDS = ['ноль', 'одно', 'два', 'три', 'четыре', 'пять', 'шесть'];
const COUNT_GENITIVE = ['', 'одной', 'двух', 'трёх', 'четырёх', 'пяти', 'шести'];
const VISIT_CHEST_LABELS: Record<string, string> = {
  travel: 'Дорожный',
  forged: 'Кованый',
  star: 'Звёздный',
};

function joinAnd(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0]!;
  return `${items.slice(0, -1).join(', ')} и ${items[items.length - 1]}`;
}

function capitalizeFirst(text: string): string {
  return text ? `${text[0]!.toUpperCase()}${text.slice(1)}` : text;
}

/** Название академии в родительном падеже: «Академия ...» → «Академии ...». */
export function academyGenitiveName(academyName: string): string {
  const trimmed = academyName.trim();
  if (/^академия\s+/i.test(trimmed)) return trimmed.replace(/^академия\s+/i, 'Академии ');
  if (/^школа\s+/i.test(trimmed)) return trimmed.replace(/^школа\s+/i, 'Школы ');
  return trimmed;
}

function formatRuleNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(2).replace(/0+$/, '').replace('.', ',');
}

function formatFixed2(value: number): string {
  return value.toFixed(2);
}

function formatPlainDays(days: number[]): string {
  const ranges: string[] = [];
  let start = days[0]!;
  let previous = start;
  for (let index = 1; index <= days.length; index += 1) {
    const current = days[index];
    if (current !== undefined && current === previous + 1) {
      previous = current;
      continue;
    }
    ranges.push(start === previous ? `${start}` : `${start}–${previous}`);
    if (current !== undefined) {
      start = current;
      previous = current;
    }
  }
  return ranges.join(' и ');
}

function visitChestDaySummary(): string {
  const ids = [...new Set(DAILY_VISIT_CHEST_SCHEDULE)] as string[];
  return ids
    .map((chestId) => {
      const days = DAILY_VISIT_CHEST_SCHEDULE.map((id, index) => (id === chestId ? index + 1 : null)).filter(
        (day): day is number => day !== null,
      );
      return `дни ${formatPlainDays(days)} — «${VISIT_CHEST_LABELS[chestId] ?? chestId}»`;
    })
    .join(', ');
}

export function studyTaskCountText(): string {
  const count = STUDY_SUBJECTS.length;
  const word = COUNT_WORDS[count] ?? String(count);
  return `${word} ${count === 1 ? 'задание' : 'задания'}`;
}

export function studyTaskNames(): string {
  return joinAnd(STUDY_SUBJECTS.map((subject) => STUDY_SUBJECT_TITLES[subject].toLowerCase()));
}

export function studyTaskTitles(): string {
  return joinAnd(STUDY_SUBJECTS.map((subject) => STUDY_SUBJECT_TITLES[subject]));
}

function studyAttemptsNominative(): string {
  const count: number = MAX_STUDY_ATTEMPTS;
  const word = COUNT_WORDS[count] ?? String(count);
  return `${word} ${count === 1 ? 'попытка' : 'попытки'}`;
}

function studyAttemptsGenitive(): string {
  const count: number = MAX_STUDY_ATTEMPTS;
  const word = COUNT_GENITIVE[count] ?? String(count);
  return `${word} ${count === 1 ? 'неудачи' : 'неудач'}`;
}

export function studyRewardLadder(basePoints: number): string {
  return Array.from({ length: MAX_STUDY_ATTEMPTS }, (_, index) => studyAttemptReward(basePoints, index + 1)).join(' / ');
}

export function studyHomeMeta(config: Pick<Config, 'studyRewardPoints' | 'studyCooldownHours'>): string {
  return `${studyRewardLadder(config.studyRewardPoints)} очков × множитель · до ${MAX_STUDY_ATTEMPTS} попыток · кулдаун ${config.studyCooldownHours} ч · за все 3 задания за день — «Дорожный» сундук`;
}

export function studyDailyBonusText(): string {
  return `Пройди все ${studyTaskCountText()} за один день — получишь бонусный «Дорожный сундук».`;
}

export function studyIntroRule(basePoints: number): string {
  return `За полное прохождение получаешь очки факультету: ${studyAttemptReward(basePoints, 1)} с первой попытки, ${studyAttemptReward(basePoints, 2)} со второй и ${studyAttemptReward(basePoints, 3)} с третьей, умноженные на множитель экипировки. Частичный результат очков не даёт, но попытку можно повторить. Если за один день полностью пройдены все ${studyTaskCountText()}, начисляется бонусный «Дорожный сундук».`;
}

export function studyShortRule(config: Pick<Config, 'studyRewardPoints' | 'studyCooldownHours'>): string {
  return `За полное прохождение начисляется ${studyRewardLadder(config.studyRewardPoints)} очков факультету × множитель экипировки — в зависимости от попытки. Даётся до ${MAX_STUDY_ATTEMPTS} попыток; после прохождения или ${studyAttemptsGenitive()} задание снова откроется через ${config.studyCooldownHours} часов. Частичный результат очков не даёт. За все ${studyTaskCountText()} за один день — бонусный «Дорожный сундук».`;
}

export function studyTaskRuleLines(cooldownHours: number, multiplier: number): string[] {
  return [
    `${STUDY_SUBJECT_TITLES.potion}: 10 секунд на показ рецепта, 10 секунд на сбор ингредиентов строго по порядку, затем кнопка «Перемешать».`,
    `${STUDY_SUBJECT_TITLES.astrology}: звёзды вспыхивают голубым — запомни порядок и повтори его.`,
    `${STUDY_SUBJECT_TITLES.spells}: фигура показывается один раз — повтори её одним росчерком от золотой точки.`,
    `Множитель растёт от надетых метлы, артефакта, питомца и книги (сейчас ×${formatRuleNumber(multiplier)}).`,
    `На каждое задание даётся до ${MAX_STUDY_ATTEMPTS} попыток. После прохождения или ${studyAttemptsGenitive()} неудач оно снова откроется через ${cooldownHours} часов.`,
    `За все ${studyTaskCountText()} за один календарный день — бонусный «Дорожный сундук».`,
  ];
}

export function houseStudyRatingNote(): string {
  return `В рейтинг попадают лучшие ученики факультета (топ-5) по очкам факультету за текущую неделю: ${studyTaskNames()} — за полное прохождение, с учётом множителя экипировки.`;
}

export function houseStudyRule(config: Pick<Config, 'studyRewardPoints' | 'studyCooldownHours'>): string {
  const maxCoefficient = formatFixed2(MAX_EQUIPMENT_COEFFICIENT_HUNDREDTHS / 100);
  return `${studyTaskTitles()} при полном прохождении приносят ${studyRewardLadder(config.studyRewardPoints)} очков факультету в зависимости от попытки, с учётом множителя экипировки. Даётся до ${MAX_STUDY_ATTEMPTS} попыток, затем кулдаун ${config.studyCooldownHours} часов; частичный результат очков не даёт. Надетые метла, артефакт, питомец и книга увеличивают множитель до ×${maxCoefficient}.`;
}

export function multiplierRuleText(): string {
  const bonuses = RARITY_ORDER.map((rarity) => {
    const meta = RARITY_META[rarity];
    return `+${formatFixed2(meta.bonus)} (${meta.label.toLowerCase()})`;
  });
  const maxCoefficient = formatFixed2(MAX_EQUIPMENT_COEFFICIENT_HUNDREDTHS / 100);
  return `База ×1.00; надетые предметы дают ${joinAnd(bonuses)}, максимум ×${maxCoefficient}. Палочка множитель не меняет.`;
}

export function dailyVisitRuleText(): string {
  const minPoints = DAILY_VISIT_POINT_STEP;
  const maxPoints = DAILY_VISIT_POINT_STEP * DAILY_VISIT_DAYS;
  return `Награда за первый вход в игру: +${minPoints}…+${maxPoints} очков и сундук (${visitChestDaySummary()}). Дальше каждые ${DAILY_VISIT_DAYS} дней круг повторяется: +${DAILY_VISIT_STABLE_POINTS} очков в обычные дни, +${DAILY_VISIT_FORGED_POINTS} в «Кованые» и +${DAILY_VISIT_STAR_POINTS} в «Звёздный». Личная серия идёт по календарным дням: день засчитывается при первом запуске игры, новая неделя её не сбрасывает; один пропущенный день серию не сбрасывает, два пропущенных подряд начинают её с первого дня.`;
}

export function dailyVisitNote(): string {
  const forgedDays = DAILY_VISIT_CHEST_SCHEDULE.map((id, index) => (id === 'forged' ? `${index + 1}-й` : null)).filter(
    (day): day is string => day !== null,
  );
  const starDays = DAILY_VISIT_CHEST_SCHEDULE.map((id, index) => (id === 'star' ? `${index + 1}-й` : null)).filter(
    (day): day is string => day !== null,
  );
  return `На ${joinAnd(forgedDays)} день — «Кованый сундук», на ${joinAnd(starDays)} — «Звёздный». После ${DAILY_VISIT_DAYS}-го дня круг повторяется: +${DAILY_VISIT_STABLE_POINTS} в обычные дни, +${DAILY_VISIT_FORGED_POINTS} в «Кованые», +${DAILY_VISIT_STAR_POINTS} в «Звёздный». День серии засчитывается при первом запуске игры. Один пропущенный день серию не сбрасывает, два подряд — начинают её заново.`;
}

export function cupRuleText(): string {
  return 'Недельная гонка факультетов: все очки учеников за неделю суммируются, среднее не считается. Вкладка «Кубок факультетов» показывает гонку, «Рейтинг факультета» — лучших учеников недели.';
}

export function chestsRuleText(config: PublicConfig): string {
  const travel = config.dustChests.find((offer) => offer.chestId === 'travel')?.price ?? 300;
  const forgedDust = config.dustChests.find((offer) => offer.chestId === 'forged');
  const forgedPrice = forgedDust?.price ?? 1000;
  const forgedCooldown = forgedDust?.cooldownHours ?? 24;
  const forgedStars = config.starsChests.find((offer) => offer.chestId === 'forged')?.price ?? 75;
  const starStars = config.starsChests.find((offer) => offer.chestId === 'star')?.price ?? 250;
  const dusts = RARITY_ORDER.map((rarity) => `${RARITY_META[rarity].label.toLowerCase()} +${RARITY_META[rarity].dust}`).join(', ');
  return `Все 36 предметов открываются из сундуков и остаются в коллекции навсегда. Дубликаты распыляются в пыль: ${dusts}. Шансы редкостей не меняются, но среди предметов одной редкости неоткрытые выпадают в ${UNOWNED_ITEM_WEIGHT_MULTIPLIER} раза чаще уже открытых. «Дорожный» — ${travel} пыли, «Кованый» — ${forgedPrice} пыли раз в ${forgedCooldown} часа, ${forgedStars} ⭐ или бесплатно за каждых ${config.referral.activePerChest} активных друзей, «Звёздный» — ${starStars} ⭐ с гарантией мифического предмета на 5-м открытии.`;
}

export function friendsRuleText(config: PublicConfig): string {
  return `Активный друг — тот, кто набрал ${config.referral.thresholdPoints} очков факультету. За каждого активного друга ты получаешь +${config.referral.activeFriendPoints} очков факультету и +${config.referral.activeFriendPoints} личных очков. Каждые ${config.referral.activePerChest} активных друга дают бесплатный «Кованый сундук».`;
}

export function profileRules(config: PublicConfig): RuleLine[] {
  return [
    {
      title: 'Поступление',
      text: 'Письмо → палочка → распределение → персонаж. Персонаж, палочка и факультет выбираются один раз и остаются на весь сезон.',
    },
    {
      title: 'Ежедневные задания',
      text: `${capitalizeFirst(studyTaskCountText())}: ${studyTaskNames()}. ${studyShortRule(config)} В «Заклятьях» фигура показывается один раз, затем её нужно повторить росчерком палочки.`,
    },
    { title: 'Ежедневный вход', text: dailyVisitRuleText() },
    { title: 'Множитель', text: multiplierRuleText() },
    { title: 'Кубок школы', text: cupRuleText() },
    { title: 'Сундуки и вечная коллекция', text: chestsRuleText(config) },
    { title: 'Друзья', text: friendsRuleText(config) },
  ];
}

export function letterStudyRuleText(): string {
  return `Каждый день тебя ждут ${studyTaskCountText()} — ${studyTaskNames()}: за полное прохождение ты получаешь очки факультету. На каждое задание есть ${studyAttemptsNominative()}. За все задания, пройденные за один день, — бонусный «Дорожный сундук».`;
}

export function botWelcomeStudyLine(): string {
  return `Каждый день — ${studyTaskCountText()}: ${studyTaskNames()}. За полное прохождение они приносят очки факультету.`;
}

export function botHelpText(): string {
  return `Нажми «Открыть академию» в меню или отправь /start, чтобы войти в академию. Внутри — ${studyTaskCountText()}, сундуки, вечная коллекция, гардероб и Кубок школы.`;
}
