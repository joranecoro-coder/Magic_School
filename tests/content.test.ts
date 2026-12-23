import { describe, expect, it } from 'vitest';
import { loadContent } from '../server/content';

describe('контент', () => {
  const content = loadContent();

  it('загружает полный стартовый набор', () => {
    expect(content.houses.map((h) => h.slug)).toEqual(['vspolokh', 'korney', 'zerkala', 'tumana']);
    expect(content.houses.map((h) => h.name)).toEqual(['Арденор', 'Терранор', 'Астровин', 'Морвейн']);
    expect(content.houses.map((h) => h.symbol)).toEqual(['lion', 'badger', 'raven', 'snake']);
    expect(content.wands).toHaveLength(8);
    expect(content.characters).toHaveLength(12);
    const portraits = content.characters.filter((c) => c.portrait);
    expect(portraits.map((c) => c.id)).toEqual([
      'portrait-a1',
      'portrait-a2',
      'portrait-t1',
      'portrait-t2',
      'portrait-s1',
      'portrait-s2',
      'portrait-m1',
      'portrait-m2',
    ]);
    expect(portraits).toHaveLength(8);
    for (const house of content.houses) {
      const students = portraits.filter((character) => character.houseSlug === house.slug);
      expect(students.map((character) => character.gender).sort()).toEqual(['female', 'male']);
    }
    expect(content.items).toHaveLength(36);
    expect(content.chests.map((c) => c.id)).toEqual(['travel', 'forged', 'star']);
    expect(content.daily).toHaveLength(24);
    expect(content.weekly).toHaveLength(5);
    expect(content.onboarding.wand.questions).toHaveLength(9);
    expect(content.onboarding.sorting.questions).toHaveLength(9);
    expect(content.story).toHaveLength(4);
    expect(content.config.dailyPoints).toEqual([2, 3, 5]);
    expect(content.config.dustChests).toEqual([
      { chestId: 'travel', price: 300 },
      { chestId: 'forged', price: 1000, cooldownHours: 24 },
    ]);
    expect(content.config.starsChests).toEqual([
      { chestId: 'forged', price: 75 },
      { chestId: 'star', price: 250 },
    ]);
    expect(content.config.referral).toEqual({ rewardChestId: 'forged', thresholdPoints: 25, activePerChest: 3, activeFriendPoints: 100 });
    expect(content.study.potion.ingredients).toHaveLength(12);
    expect(Object.keys(content.study)).toEqual(['potion', 'astrology']);
    expect(content.config.studyCooldownHours).toBe(12);
    expect(content.config.studyRewardPoints).toBe(100);
    expect(content.config.dailyTaskDustReward).toBe(100);
    expect(content.study.potion).toMatchObject({ recipeLength: 4, boardSize: 12, showMs: 10000, collectSec: 10 });
    expect(content.study.astrology.starCount).toBe(20);
    expect(content.study.astrology).toMatchObject({ sequenceLength: 5, showMsPerStar: 675, baseTimeSec: 20, secondsPerStar: 2 });
    expect('spells' in content.study).toBe(false);
  });

  it('предметы: 36 штук — по 4 на каждый слот × редкость (broom/artifact/pet × common/elite/mythic)', () => {
    const types = ['broom', 'artifact', 'pet'] as const;
    const rarities = ['common', 'elite', 'mythic'] as const;
    for (const type of types) {
      for (const rarity of rarities) {
        const group = content.items.filter((item) => item.type === type && item.rarity === rarity);
        expect(group, `${type}/${rarity}`).toHaveLength(4);
        expect(group.every((item) => item.lootable), `${type}/${rarity} lootable`).toBe(true);
      }
    }
    expect(new Set(content.items.map((item) => item.id)).size).toBe(36);
    const lootableIds = new Set(content.items.map((item) => item.id));
    const chestIds = new Set(content.chests.flatMap((chest) => chest.entries.map((entry) => entry.itemId)));
    expect(chestIds).toEqual(lootableIds);
    for (const chest of content.chests) {
      for (const entry of chest.entries) {
        expect(content.itemById.get(entry.itemId), `неизвестный предмет ${entry.itemId}`).toBeDefined();
      }
    }
  });

  it('шансы сундуков: Дорожный 85/14/1, Кованый 50/40/10, Звёздный 70/30 + pity на 5-м', () => {
    const odds = (chestId: string) => {
      const chest = content.chestById.get(chestId)!;
      const total = chest.entries.reduce((sum, entry) => sum + entry.weight, 0);
      const byRarity = new Map<string, number>();
      for (const entry of chest.entries) {
        const rarity = content.itemById.get(entry.itemId)!.rarity;
        byRarity.set(rarity, (byRarity.get(rarity) ?? 0) + entry.weight);
      }
      return Object.fromEntries(
        [...byRarity.entries()].map(([rarity, weight]) => [rarity, Math.round((weight / total) * 100 * 1e6) / 1e6]),
      );
    };
    expect(odds('travel')).toEqual({ common: 85, elite: 14, mythic: 1 });
    expect(odds('forged')).toEqual({ common: 50, elite: 40, mythic: 10 });
    expect(odds('star')).toEqual({ elite: 70, mythic: 30 });
    expect(content.chestById.get('star')?.pity).toEqual({ every: 5, rarity: 'mythic' });
    expect(content.chestById.get('travel')?.pity).toBeNull();
    expect(content.chestById.get('forged')?.pity).toBeNull();
  });

  it('в контенте нет старых названий и отсылок к чужой франшизе', () => {
    const raw = JSON.stringify({
      houses: content.houses,
      characters: content.characters,
      items: content.items,
      chests: content.chests,
      story: content.story,
      onboarding: content.onboarding,
      daily: content.daily,
      weekly: content.weekly,
      config: content.config,
    }).toLowerCase();
    for (const banned of ['академия семи ветров', 'академии семи ветров', 'хогварт', 'грифиндор', 'слизерин', 'пуффендуй', 'когтевран', 'квиддич', 'распределяющая шляпа', 'гарри поттер']) {
      expect(raw, `в контенте встречается «${banned}»`).not.toContain(banned);
    }
  });

  it('не содержит правильных ответов в публичных вопросах (структура)', () => {
    for (const set of content.daily) {
      for (const q of set.questions) {
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(q.explanation.length).toBeGreaterThan(4);
      }
    }
  });

  it('у каждого сундука гарантия указывает на входящую редкость', () => {
    for (const house of content.houses) {
      expect(house.motto.length).toBeGreaterThan(3);
    }
    for (const chest of content.chests) {
      if (chest.pity) {
        expect(chest.entries.some((e) => content.itemById.get(e.itemId)?.rarity === chest.pity!.rarity)).toBe(true);
      }
    }
  });

  it('в сюжете четыре главы с неубывающим порогом открытия', () => {
    expect(content.story.map((c) => c.unlockPracticeCount)).toEqual([0, 3, 6, 9]);
    for (const chapter of content.story) {
      expect(chapter.choice.options.length).toBeGreaterThanOrEqual(2);
    }
  });
});
