import {
  DAILY_VISIT_CHEST_SCHEDULE,
  DAILY_VISIT_DAYS,
  DAILY_VISIT_FORGED_POINTS,
  DAILY_VISIT_POINT_STEP,
  DAILY_VISIT_STABLE_POINTS,
  DAILY_VISIT_STAR_POINTS,
} from '../../shared/constants';
import type { DailyVisitDay, DailyVisitState } from '../../shared/types';
import { dayNumber, nextDayResetAt, weekInfo } from '../time';
import type { AppContext } from '../context';

interface VisitRow {
  visit_day: string;
  week_key: string;
  streak_day: number;
  points: number;
  chest_id: string;
}

interface ActivityDayRow {
  activity_day: string;
}

export function visitChestId(day: number): string {
  const index = Math.min(DAILY_VISIT_DAYS, Math.max(1, day)) - 1;
  return DAILY_VISIT_CHEST_SCHEDULE[index]!;
}

/** Очки за день круга: первый круг растёт 25…175, дальше — стабильные 100/150/175. */
export function visitPoints(day: number, cycle = 1): number {
  const cycleDay = Math.min(DAILY_VISIT_DAYS, Math.max(1, day));
  if (cycle <= 1) return DAILY_VISIT_POINT_STEP * cycleDay;
  const chestId = visitChestId(cycleDay);
  if (chestId === 'star') return DAILY_VISIT_STAR_POINTS;
  if (chestId === 'forged') return DAILY_VISIT_FORGED_POINTS;
  return DAILY_VISIT_STABLE_POINTS;
}

function chestName(ctx: AppContext, chestId: string): string {
  return ctx.content.chestById.get(chestId)?.name ?? chestId;
}

export function visitSchedule(ctx: AppContext, cycle = 1): DailyVisitDay[] {
  return Array.from({ length: DAILY_VISIT_DAYS }, (_, index) => {
    const day = index + 1;
    const chestId = visitChestId(day);
    return { day, points: visitPoints(day, cycle), chestId, chestName: chestName(ctx, chestId) };
  });
}

function todayVisit(ctx: AppContext, playerId: number, day: string): VisitRow | undefined {
  return ctx.db
    .prepare('SELECT visit_day, week_key, streak_day, points, chest_id FROM daily_visits WHERE player_id = ? AND visit_day = ?')
    .get(playerId, day) as VisitRow | undefined;
}

export interface VisitProgress {
  /** Всего дней в текущей серии (для расчёта круга и дня внутри круга). */
  totalDays: number;
  /** Номер 7-дневного круга: 1 — первый, 2+ — стабильный. */
  cycle: number;
  /** День внутри круга 1..7. */
  day: number;
}

/**
 * Личная серия считается по заходам в игру (`daily_activity`), а не по факту
 * получения награды. Один пропущенный день серию не сбрасывает (пауза),
 * два пропущенных подряд — начинают серию с первого дня.
 * После 7-го дня начинается новый 7-дневный круг со стабильными наградами.
 */
function entryProgress(ctx: AppContext, playerId: number, today: string): VisitProgress {
  const rows = ctx.db
    .prepare('SELECT activity_day FROM daily_activity WHERE player_id = ? AND activity_day <= ? ORDER BY activity_day DESC')
    .all(playerId, today) as unknown as ActivityDayRow[];

  // Сегодняшний заход уже засчитан вызывающим кодом; идём по прошлым заходам назад.
  let totalDays = 1;
  let previousDay = today;
  for (const row of rows) {
    if (row.activity_day === today) continue;
    const gap = dayNumber(previousDay) - dayNumber(row.activity_day);
    if (gap === 1 || gap === 2) {
      totalDays += 1;
      previousDay = row.activity_day;
      continue;
    }
    if (gap > 2) break;
  }

  return {
    totalDays,
    cycle: Math.floor((totalDays - 1) / DAILY_VISIT_DAYS) + 1,
    day: ((totalDays - 1) % DAILY_VISIT_DAYS) + 1,
  };
}

export function buildDailyVisitState(ctx: AppContext, playerId: number): DailyVisitState {
  const now = ctx.clock();
  const info = weekInfo(now, ctx.content.config.timezone);
  const progress = entryProgress(ctx, playerId, info.gameDay);
  const today = todayVisit(ctx, playerId, info.gameDay);
  if (today) {
    const chestId = today.chest_id;
    return {
      gameDay: info.gameDay,
      claimedToday: true,
      streakDay: progress.day,
      cycle: progress.cycle,
      points: Number(today.points),
      chestId,
      chestName: chestName(ctx, chestId),
      nextAvailableAt: nextDayResetAt(now, ctx.content.config.timezone).toISOString(),
      schedule: visitSchedule(ctx, progress.cycle),
    };
  }
  const day = progress.day;
  const chestId = visitChestId(day);
  return {
    gameDay: info.gameDay,
    claimedToday: false,
    streakDay: day,
    cycle: progress.cycle,
    points: visitPoints(day, progress.cycle),
    chestId,
    chestName: chestName(ctx, chestId),
    nextAvailableAt: null,
    schedule: visitSchedule(ctx, progress.cycle),
  };
}

export interface ClaimVisitResult {
  streakDay: number;
  cycle: number;
  pointsAwarded: number;
  chestId: string;
  gameDay: string;
  weekKey: string;
  nextAvailableAt: string;
}

/** Начисляет ежедневную награду внутри уже открытой транзакции. */
export function claimDailyVisitRow(ctx: AppContext, playerId: number, houseSlug: string, nowIso: string): ClaimVisitResult {
  const now = ctx.clock();
  const info = weekInfo(now, ctx.content.config.timezone);
  // Страховка, если награду получают в тот же день без предварительного /api/me или /api/home.
  ctx.db
    .prepare(
      `INSERT OR IGNORE INTO daily_activity (player_id, activity_day, week_key, house_slug, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(playerId, info.gameDay, info.weekKey, houseSlug, nowIso);
  const progress = entryProgress(ctx, playerId, info.gameDay);
  const day = progress.day;
  const points = visitPoints(day, progress.cycle);
  const chestId = visitChestId(day);
  ctx.db
    .prepare(
      `INSERT INTO daily_visits (player_id, visit_day, week_key, streak_day, points, chest_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(playerId, info.gameDay, info.weekKey, day, points, chestId, nowIso);
  ctx.db
    .prepare(
      `INSERT INTO point_ledger
         (player_id, house_slug, delta, personal_delta_hundredths, reason, source_key, game_day, week_key, created_at)
       VALUES (?, ?, ?, ?, 'daily', ?, ?, ?, ?)`,
    )
    .run(playerId, houseSlug, points, points * 100, `visit:${info.gameDay}`, info.gameDay, info.weekKey, nowIso);
  return {
    streakDay: day,
    cycle: progress.cycle,
    pointsAwarded: points,
    chestId,
    gameDay: info.gameDay,
    weekKey: info.weekKey,
    nextAvailableAt: nextDayResetAt(now, ctx.content.config.timezone).toISOString(),
  };
}
