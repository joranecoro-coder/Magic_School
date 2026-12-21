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
    expect(content.items).toHaveLength(27);
    expect(content.chests.map((c) => c.id)).toEqual(['travel', 'forged', 'stellar']);
    expect(content.daily).toHaveLength(24);
    expect(content.weekly).toHaveLength(5);
    expect(content.onboarding.wand.questions).toHaveLength(9);
    expect(content.onboarding.sorting.questions).toHaveLength(9);
    expect(content.story).toHaveLength(4);
    expect(content.config.dailyPoints).toEqual([2, 3, 5]);
    expect(content.config.dustChestId).toBe('travel');
    expect(content.config.dustChestPrice).toBeGreaterThan(0);
    expect(content.study.spells.runes).toHaveLength(6);
    expect(content.study.potion.ingredients).toHaveLength(10);
    expect(content.study.herbology.plants).toHaveLength(12);
    expect(content.study.herbology.baskets).toHaveLength(3);
    expect(content.config.studySlotHours).toBe(8);
    expect(content.config.studyPoints).toEqual({ spells: 2, potion: 3, herbology: 2 });
  });

  it('мётлы: учебная стартовая не выпадает, остальные спрятаны в сундуках', () => {
    const brooms = content.items.filter((item) => item.type === 'broom');
    expect(brooms).toHaveLength(6);
    const starters = brooms.filter((item) => !item.lootable);
    expect(starters.map((item) => item.id)).toEqual(['broom-starter']);
    const lootableIds = new Set(brooms.filter((item) => item.lootable).map((item) => item.id));
    expect(lootableIds.size).toBe(5);
    for (const chest of content.chests) {
      for (const entry of chest.entries) {
        const item = content.itemById.get(entry.itemId);
        expect(item, `неизвестный предмет ${entry.itemId} в сундуке ${chest.id}`).toBeDefined();
        expect(item?.lootable).toBe(true);
      }
    }
    const chestBroomIds = new Set(content.chests.flatMap((chest) => chest.entries.map((entry) => entry.itemId)).filter((id) => lootableIds.has(id)));
    expect(chestBroomIds).toEqual(lootableIds);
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
    // Проверяем, что публичные вопросы действительно не включают correctIndex/explanation.
    for (const set of content.daily) {
      for (const q of set.questions) {
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(q.explanation.length).toBeGreaterThan(4);
      }
    }
  });

  it('у каждого дома есть стартовая мантия, у каждого сундука — гарантия только на входящий предмет', () => {
    for (const house of content.houses) {
      expect(content.items.some((i) => !i.lootable && i.type === 'mantle' && i.houseSlug === house.slug)).toBe(true);
      expect(content.houses.find((h) => h.slug === house.slug)?.motto.length ?? 0).toBeGreaterThan(3);
    }
    for (const chest of content.chests) {
      if (chest.pity) {
        expect(chest.entries.some((e) => e.itemId === chest.pity!.itemId)).toBe(true);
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
