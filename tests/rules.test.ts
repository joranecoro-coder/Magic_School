import { describe, expect, it } from 'vitest';
import { loadContent } from '../server/content';
import {
  MAX_EQUIPMENT_COEFFICIENT_HUNDREDTHS,
  MAX_STUDY_ATTEMPTS,
  STUDY_SUBJECTS,
  equipmentCoefficientHundredths,
  studyAttemptReward,
} from '../shared/constants';
import {
  academyGenitiveName,
  botHelpText,
  botWelcomeStudyLine,
  chestsRuleText,
  dailyVisitNote,
  dailyVisitRuleText,
  houseStudyRatingNote,
  houseStudyRule,
  letterStudyRuleText,
  multiplierRuleText,
  profileRules,
  studyHomeMeta,
  studyIntroRule,
  studyShortRule,
  studyTaskCountText,
  studyTaskNames,
  studyTaskTitles,
  STUDY_SUBJECT_TITLES,
} from '../shared/rules';

const content = loadContent();

describe('единый источник правил', () => {
  it('названия и количество заданий совпадают с контентом', () => {
    expect(STUDY_SUBJECTS.map((subject) => STUDY_SUBJECT_TITLES[subject])).toEqual(
      STUDY_SUBJECTS.map((subject) => content.study[subject].title),
    );
    expect(studyTaskCountText()).toBe('три задания');
    expect(studyTaskTitles()).toBe('Зельеварение, Астрология и Заклятья');
    expect(studyTaskNames()).toBe('зельеварение, астрология и заклятья');
  });

  it('правила профиля собираются из конфига и констант', () => {
    const rules = profileRules(content.config);
    expect(rules.map((rule) => rule.title)).toEqual([
      'Поступление',
      'Ежедневные задания',
      'Ежедневный вход',
      'Множитель',
      'Кубок школы',
      'Сундуки и вечная коллекция',
      'Друзья',
    ]);
    const all = rules.map((rule) => `${rule.title}. ${rule.text}`).join(' ');
    expect(all).toContain('100 / 75 / 50');
    expect(all).toContain('×1.60');
    expect(all).toContain('при первом запуске игры');
    expect(all).toContain('«Дорожный» — 300 пыли');
    expect(all).toContain('75 ⭐');
    expect(all).toContain('250 ⭐');
  });

  it('тексты экранов, письма и бота берутся из общих функций', () => {
    expect(studyHomeMeta(content.config)).toContain('100 / 75 / 50 очков');
    expect(studyShortRule(content.config)).toContain('до 3 попыток');
    expect(studyShortRule(content.config)).toContain('Частичный результат очков не даёт');
    expect(multiplierRuleText()).toBe(
      'База ×1.00; надетые предметы дают +0.05 (обычный), +0.10 (элитный) и +0.15 (мифический), максимум ×1.60. Палочка множитель не меняет.',
    );
    expect(houseStudyRatingNote()).toContain('зельеварение, астрология и заклятья');
    expect(houseStudyRule(content.config)).toContain('×1.60');
    expect(dailyVisitRuleText()).toContain('+25…+175 очков');
    expect(dailyVisitRuleText()).toContain('день засчитывается при первом запуске игры');
    expect(dailyVisitRuleText()).toContain('+100 очков в обычные дни');
    expect(dailyVisitRuleText()).toContain('+150 в «Кованые»');
    expect(dailyVisitRuleText()).toContain('+175 в «Звёздный»');
    expect(dailyVisitRuleText()).toContain('один пропущенный день серию не сбрасывает');
    expect(dailyVisitRuleText()).toContain('два пропущенных подряд начинают её с первого дня');
    expect(dailyVisitNote()).toContain('при первом запуске игры');
    expect(dailyVisitNote()).toContain('Один пропущенный день серию не сбрасывает');
    expect(dailyVisitNote()).toContain('+100 в обычные дни');
    expect(studyShortRule(content.config)).toContain('бонусный «Дорожный сундук»');
    expect(studyIntroRule(content.config.studyRewardPoints)).toContain('бонусный «Дорожный сундук»');
    expect(chestsRuleText(content.config)).toContain('неоткрытые выпадают в 3 раза чаще уже открытых');
    expect(academyGenitiveName('Академия Полуночного Колокола')).toBe('Академии Полуночного Колокола');
    expect(academyGenitiveName('Школа Магии')).toBe('Школы Магии');
    expect(letterStudyRuleText()).toContain('три задания');
    expect(botWelcomeStudyLine()).toContain('три задания');
    expect(botHelpText()).toContain('три задания');
  });

  it('максимальный множитель ограничен 1.60, награды 100/75/50', () => {
    expect(MAX_EQUIPMENT_COEFFICIENT_HUNDREDTHS).toBe(160);
    expect(MAX_STUDY_ATTEMPTS).toBe(3);
    expect([1, 2, 3].map((attempt) => studyAttemptReward(100, attempt))).toEqual([100, 75, 50]);
    const maxed = equipmentCoefficientHundredths({
      broom: { rarity: 'mythic' },
      artifact: { rarity: 'mythic' },
      pet: { rarity: 'mythic' },
      grimoire: { rarity: 'mythic' },
    });
    expect(maxed).toBe(160);
  });
});
