import type { DailyVisitDay, DailyVisitState } from '../../shared/types';
import { addDays, nextDayResetAt, weekInfo } from '../time';
import type { AppContext } from '../context';

interface VisitRow {
  visit_day: string;
  week_key: string;
  streak_day: number;
  points: number;
  chest_id: string;
}

export function visitPoints(day: number): number {
  return 25 * Math.min(7, Math.max(1, day));
}

export function visitChestId(day: number): string {
  if (day >= 7) return 'star';
  if (day === 4 || day === 6) return 'forged';
  return 'travel';
}

function chestName(ctx: AppContext, chestId: string): string {
  return ctx.content.chestById.get(chestId)?.name ?? chestId;
}

export function visitSchedule(ctx: AppContext): DailyVisitDay[] {
  return Array.from({ length: 7 }, (_, index) => {
    const day = index + 1;
    const chestId = visitChestId(day);
    return { day, points: visitPoints(day), chestId, chestName: chestName(ctx, chestId) };
  });
}

function lastVisit(ctx: AppContext, playerId: number): VisitRow | undefined {
  return ctx.db
    .prepare('SELECT visit_day, week_key, streak_day, points, chest_id FROM daily_visits WHERE player_id = ? ORDER BY visit_day DESC LIMIT 1')
    .get(playerId) as VisitRow | undefined;
}

function todayVisit(ctx: AppContext, playerId: number, day: string): VisitRow | undefined {
  return ctx.db
    .prepare('SELECT visit_day, week_key, streak_day, points, chest_id FROM daily_visits WHERE player_id = ? AND visit_day = ?')
    .get(playerId, day) as VisitRow | undefined;
}

function nextStreakDay(last: VisitRow | undefined, today: string, weekKey: string): number {
  if (!last) return 1;
  if (last.week_key !== weekKey) return 1;
  if (addDays(last.visit_day, 1) !== today) return 1;
  return Math.min(7, Math.max(1, Number(last.streak_day)) + 1);
}

export function buildDailyVisitState(ctx: AppContext, playerId: number): DailyVisitState {
  const now = ctx.clock();
  const info = weekInfo(now, ctx.content.config.timezone);
  const introSeen = Boolean(ctx.db.prepare('SELECT 1 AS ok FROM daily_visit_intro WHERE player_id = ?').get(playerId));
  const today = todayVisit(ctx, playerId, info.gameDay);
  if (today) {
    const chestId = today.chest_id;
    return {
      gameDay: info.gameDay,
      claimedToday: true,
      streakDay: Number(today.streak_day),
      points: Number(today.points),
      chestId,
      chestName: chestName(ctx, chestId),
      nextAvailableAt: nextDayResetAt(now, ctx.content.config.timezone).toISOString(),
      schedule: visitSchedule(ctx),
      introSeen,
    };
  }
  const day = nextStreakDay(lastVisit(ctx, playerId), info.gameDay, info.weekKey);
  const chestId = visitChestId(day);
  return {
    gameDay: info.gameDay,
    claimedToday: false,
    streakDay: day,
    points: visitPoints(day),
    chestId,
    chestName: chestName(ctx, chestId),
    nextAvailableAt: null,
    schedule: visitSchedule(ctx),
    introSeen,
  };
}

export interface ClaimVisitResult {
  streakDay: number;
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
  const day = nextStreakDay(lastVisit(ctx, playerId), info.gameDay, info.weekKey);
  const points = visitPoints(day);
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
    pointsAwarded: points,
    chestId,
    gameDay: info.gameDay,
    weekKey: info.weekKey,
    nextAvailableAt: nextDayResetAt(now, ctx.content.config.timezone).toISOString(),
  };
}
