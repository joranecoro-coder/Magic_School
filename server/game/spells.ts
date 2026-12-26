export type SpellPoint = [number, number];

export interface SampledSpellPath {
  points: SpellPoint[];
  length: number;
}

export interface SpellGradeOptions {
  tolerance: number;
  minCoverage: number;
  maxStrayRatio: number;
}

export type SpellGradeReason = 'ok' | 'start' | 'incomplete' | 'stray' | 'empty' | 'invalid';

export interface SpellGrade {
  passed: boolean;
  accuracy: number;
  coverage: number;
  strayRatio: number;
  startedCorrectly: boolean;
  endReached: boolean;
  reason: SpellGradeReason;
}

const COMMAND_TOKEN = /^[A-Za-z]$/;
const NUMBER_TOKEN = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/;
const SAMPLE_STEP = 3;
const MAX_USER_SAMPLES = 30_000;

function distance(a: SpellPoint, b: SpellPoint): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/**
 * Разбирает SVG-путь поддерживаемых команд (M/L/C/Z, только абсолютные)
 * и превращает его в равномерную ломаную для проверки росчерка.
 */
export function sampleSpellPath(path: string, step = SAMPLE_STEP): SampledSpellPath {
  const tokens = path.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
  if (!tokens || tokens.length === 0) throw new Error('пустой путь фигуры');

  const points: SpellPoint[] = [];
  let length = 0;
  let index = 0;
  let command = '';
  let current: SpellPoint = [0, 0];
  let subpathStart: SpellPoint = [0, 0];

  const pushPoint = (x: number, y: number): void => {
    const last = points[points.length - 1];
    if (!last || Math.hypot(x - last[0], y - last[1]) > 1e-6) points.push([x, y]);
  };

  const lineTo = (target: SpellPoint): void => {
    const dist = distance(current, target);
    length += dist;
    const parts = Math.max(1, Math.ceil(dist / step));
    for (let part = 1; part <= parts; part += 1) {
      const t = part / parts;
      pushPoint(current[0] + (target[0] - current[0]) * t, current[1] + (target[1] - current[1]) * t);
    }
    current = target;
  };

  const curveTo = (c1: SpellPoint, c2: SpellPoint, target: SpellPoint): void => {
    const approx = distance(current, c1) + distance(c1, c2) + distance(c2, target);
    length += approx;
    const parts = Math.max(8, Math.ceil(approx / step));
    const [x0, y0] = current;
    for (let part = 1; part <= parts; part += 1) {
      const t = part / parts;
      const mt = 1 - t;
      const x =
        mt * mt * mt * x0 +
        3 * mt * mt * t * c1[0] +
        3 * mt * t * t * c2[0] +
        t * t * t * target[0];
      const y =
        mt * mt * mt * y0 +
        3 * mt * mt * t * c1[1] +
        3 * mt * t * t * c2[1] +
        t * t * t * target[1];
      pushPoint(x, y);
    }
    current = target;
  };

  while (index < tokens.length) {
    const token = tokens[index]!;
    if (COMMAND_TOKEN.test(token)) {
      command = token;
      index += 1;
      if (command === 'Z') {
        lineTo(subpathStart);
        command = '';
        continue;
      }
    }

    if (command !== 'M' && command !== 'L' && command !== 'C') {
      throw new Error(`неподдерживаемая команда пути «${command || token}»`);
    }

    const arity = command === 'C' ? 6 : 2;
    if (index + arity > tokens.length) throw new Error('недостаточно координат в пути фигуры');
    const values: number[] = [];
    for (let offset = 0; offset < arity; offset += 1) {
      const raw = tokens[index + offset]!;
      if (!NUMBER_TOKEN.test(raw)) throw new Error(`ожидалось число в пути фигуры, получено «${raw}»`);
      const value = Number(raw);
      if (!Number.isFinite(value)) throw new Error('нечисловая координата в пути фигуры');
      values.push(value);
    }
    index += arity;

    if (command === 'M') {
      const point: SpellPoint = [values[0]!, values[1]!];
      pushPoint(point[0], point[1]);
      current = point;
      subpathStart = point;
      // Следующая пара координат после M по спецификации SVG — это L.
      command = 'L';
    } else if (command === 'L') {
      lineTo([values[0]!, values[1]!]);
    } else {
      curveTo([values[0]!, values[1]!], [values[2]!, values[3]!], [values[4]!, values[5]!]);
    }
  }

  if (points.length < 2) throw new Error('путь фигуры должен содержать хотя бы один отрезок');
  return { points, length };
}

function buildUserSamples(rawStroke: readonly SpellPoint[]): SpellPoint[] | null {
  const stroke: SpellPoint[] = [];
  for (const point of rawStroke.slice(0, 4000)) {
    if (!Array.isArray(point) || point.length < 2) continue;
    const x = Number(point[0]);
    const y = Number(point[1]);
    if (Number.isFinite(x) && Number.isFinite(y)) stroke.push([x, y]);
  }
  if (stroke.length < 2) return null;

  const samples: SpellPoint[] = [stroke[0]!];
  for (let index = 1; index < stroke.length; index += 1) {
    const prev = stroke[index - 1]!;
    const next = stroke[index]!;
    const dist = distance(prev, next);
    if (!Number.isFinite(dist) || dist <= 0) continue;
    const parts = Math.max(1, Math.ceil(dist / SAMPLE_STEP));
    for (let part = 1; part <= parts; part += 1) {
      const t = part / parts;
      samples.push([prev[0] + (next[0] - prev[0]) * t, prev[1] + (next[1] - prev[1]) * t]);
      if (samples.length > MAX_USER_SAMPLES) return null;
    }
  }
  return samples.length >= 2 ? samples : null;
}

const EMPTY_GRADE: SpellGrade = {
  passed: false,
  accuracy: 0,
  coverage: 0,
  strayRatio: 1,
  startedCorrectly: false,
  endReached: false,
  reason: 'empty',
};

export function gradeSpellStroke(
  path: string,
  rawStroke: readonly SpellPoint[],
  options: SpellGradeOptions,
): SpellGrade {
  const template = sampleSpellPath(path).points;
  const user = buildUserSamples(rawStroke);
  if (!user) return EMPTY_GRADE;
  if (template.length < 2) return { ...EMPTY_GRADE, reason: 'invalid' };

  const tolerance = Math.max(1, options.tolerance);
  const startTolerance = tolerance * 1.35;
  const lastIndex = template.length - 1;
  const startedCorrectly = distance(user[0]!, template[0]!) <= startTolerance;
  const endReached = distance(user[user.length - 1]!, template[lastIndex]!) <= startTolerance;

  // Идём по росчерку и сдвигаем прогресс вперёд по фигуре, допуская мелкие откаты.
  const lookahead = Math.max(8, Math.round(template.length * 0.06));
  const toleranceSq = tolerance * tolerance;
  let progress = 0;
  let matched = 0;
  let stray = 0;

  for (const point of user) {
    let bestIndex = -1;
    let bestDistanceSq = toleranceSq;
    const from = Math.max(0, progress - 2);
    const to = Math.min(lastIndex, progress + lookahead);
    for (let index = from; index <= to; index += 1) {
      const target = template[index]!;
      const dx = point[0] - target[0];
      const dy = point[1] - target[1];
      const distSq = dx * dx + dy * dy;
      if (distSq <= bestDistanceSq) {
        bestDistanceSq = distSq;
        bestIndex = index;
      }
    }
    if (bestIndex >= 0) {
      matched += 1;
      if (bestIndex > progress) progress = bestIndex;
    } else {
      stray += 1;
    }
  }

  const coverage = progress / lastIndex;
  const strayRatio = matched + stray > 0 ? stray / (matched + stray) : 1;
  const accuracy = Math.max(0, Math.min(1, coverage * (1 - Math.min(1, strayRatio))));

  let reason: SpellGradeReason;
  if (!startedCorrectly) reason = 'start';
  else if (!endReached || coverage < options.minCoverage) reason = 'incomplete';
  else if (strayRatio > options.maxStrayRatio) reason = 'stray';
  else reason = 'ok';

  return {
    passed: reason === 'ok',
    accuracy,
    coverage,
    strayRatio,
    startedCorrectly,
    endReached,
    reason,
  };
}
