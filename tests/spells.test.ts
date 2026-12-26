import { describe, expect, it } from 'vitest';
import { loadContent } from '../server/content';
import { gradeSpellStroke, sampleSpellPath, type SpellPoint } from '../server/game/spells';

const content = loadContent();
const options = {
  tolerance: content.study.spells.tolerance,
  minCoverage: content.study.spells.minCoverage,
  maxStrayRatio: content.study.spells.maxStrayRatio,
};

describe('заклятья: фигуры и проверка росчерка', () => {
  for (const figure of content.study.spells.figures) {
    it(`фигура «${figure.name}» проходится точным росчерком`, () => {
      const sampled = sampleSpellPath(figure.path);
      expect(sampled.points.length).toBeGreaterThan(20);
      const grade = gradeSpellStroke(figure.path, sampled.points, options);
      expect(grade.passed).toBe(true);
      expect(grade.reason).toBe('ok');
      expect(grade.accuracy).toBeCloseTo(1, 2);
    });
  }

  it('небольшое дрожание руки не мешает засчитать фигуру', () => {
    const wave = content.study.spells.figures.find((figure) => figure.id === 'wave')!;
    const shifted: SpellPoint[] = sampleSpellPath(wave.path).points.map(([x, y]) => [x + 10, y - 8]);
    const grade = gradeSpellStroke(wave.path, shifted, options);
    expect(grade.passed).toBe(true);
  });

  it('росчерк не с начала, не до конца или в сторону не засчитывается', () => {
    const wave = content.study.spells.figures.find((figure) => figure.id === 'wave')!;
    const points = sampleSpellPath(wave.path).points;

    expect(gradeSpellStroke(wave.path, [...points].reverse(), options)).toMatchObject({
      passed: false,
      reason: 'start',
    });

    expect(
      gradeSpellStroke(wave.path, points.slice(0, Math.ceil(points.length / 2)), options),
    ).toMatchObject({ passed: false, reason: 'incomplete' });

    const farAway: SpellPoint[] = points.map(([x, y]) => [x + 60, y]);
    expect(gradeSpellStroke(wave.path, farAway, options)).toMatchObject({ passed: false, reason: 'start' });

    expect(gradeSpellStroke(wave.path, [], options)).toMatchObject({ passed: false, reason: 'empty' });
    expect(gradeSpellStroke(wave.path, [[28, 128]], options)).toMatchObject({ passed: false, reason: 'empty' });
  });

  it('парсер пути сообщает о неподдерживаемой команде', () => {
    expect(() => sampleSpellPath('M 0 0 Q 10 10 20 20')).toThrow(/неподдерживаемая команда/);
  });
});
