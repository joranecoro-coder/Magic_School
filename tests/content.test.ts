import { describe, expect, it } from 'vitest';
import { loadContent } from '../server/content';

describe('контент', () => {
  const content = loadContent();

  it('загружает полный стартовый набор', () => {
    expect(content.houses.map((h) => h.slug)).toEqual(['vspolokh', 'korney', 'zerkala', 'tumana']);
    expect(content.houses.map((h) => h.name)).toEqual(['Арденор', 'Терранор', 'Астровин', 'Морвейн']);
    expect(content.houses.map((h) => h.symbol)).toEqual(['lion', 'badger', 'raven', 'snake']);
    expect(content.wands).toHaveLength(22);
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
    expect(content.onboarding.wand.questions).toHaveLength(6);
    expect(content.onboarding.wand.questions[1]?.options[0]?.text).toBe('Раскаты первого грома');
    expect(content.onboarding.sorting.questions).toHaveLength(8);
    expect(content.story).toHaveLength(4);
    for (const character of content.characters) {
      expect('name' in character).toBe(false);
    }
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
    expect(Object.keys(content.study)).toEqual(['potion', 'astrology', 'spells']);
    expect(content.config.studyCooldownHours).toBe(12);
    expect(content.config.studyRewardPoints).toBe(100);
    expect(content.study.potion).toMatchObject({ recipeLength: 4, boardSize: 8, showMs: 10000, collectSec: 10 });
    expect(content.study.astrology.starCount).toBe(20);
    expect(content.study.astrology).toMatchObject({ sequenceLength: 5, showMsPerStar: 675, baseTimeSec: 20, secondsPerStar: 2 });
    expect(content.study.spells).toMatchObject({
      title: 'Заклятья',
      showMs: 3000,
      traceSec: 12,
      tolerance: 26,
      minCoverage: 0.85,
      maxStrayRatio: 0.25,
    });
    expect(content.study.spells.figures).toHaveLength(18);
    expect(content.study.spells.figures.every((figure) => figure.id && figure.name && figure.path.startsWith('M '))).toBe(true);
  });

  it('предметы: 36 штук — 4 типа (метла, артефакт, питомец, гримуар) × 4 обычных / 3 элитных / 2 мифических', () => {
    const types = ['broom', 'artifact', 'pet', 'grimoire'] as const;
    const counts = { common: 4, elite: 3, mythic: 2 } as const;
    for (const type of types) {
      for (const rarity of ['common', 'elite', 'mythic'] as const) {
        const group = content.items.filter((item) => item.type === type && item.rarity === rarity);
        expect(group, `${type}/${rarity}`).toHaveLength(counts[rarity]);
        expect(group.every((item) => item.lootable), `${type}/${rarity} lootable`).toBe(true);
      }
      expect(content.items.filter((item) => item.type === type)).toHaveLength(9);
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

  it('шансы сундуков: Дорожный 80/17/3, Кованый 50/35/15, Звёздный 60/40 + pity на 5-м', () => {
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
    expect(odds('travel')).toEqual({ common: 80, elite: 17, mythic: 3 });
    expect(odds('forged')).toEqual({ common: 50, elite: 35, mythic: 15 });
    expect(odds('star')).toEqual({ elite: 60, mythic: 40 });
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
      config: content.config,
    }).toLowerCase();
    for (const banned of ['академия семи ветров', 'академии семи ветров', 'хогварт', 'грифиндор', 'слизерин', 'пуффендуй', 'когтевран', 'квиддич', 'распределяющая шляпа', 'гарри поттер', 'кайрен', 'нерис']) {
      expect(raw, `в контенте встречается «${banned}»`).not.toContain(banned);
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
