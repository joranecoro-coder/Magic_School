import type { FastifyInstance } from 'fastify';
import type { HouseCupResponse, HouseCupRow, HouseSlug } from '../../shared/types';
import { personalPointsTotal, type AppContext, type PlayerRow } from '../context';
import { weekInfo } from '../time';
import { requireReady } from './helpers';

interface ContributorRow {
  player_id: number;
  display_name: string;
  points: number;
}

function houseWeekStats(ctx: AppContext, weekKey: string, houseSlug: HouseSlug): { total: number; active: number } {
  const totalRow = ctx.db
    .prepare('SELECT COALESCE(SUM(delta), 0) AS total FROM point_ledger WHERE week_key = ? AND house_slug = ?')
    .get(weekKey, houseSlug) as { total: number };
  // Активный участник — тот, кто на этой неделе выполнил хотя бы одно задание или занятие.
  const activeRow = ctx.db
    .prepare(
      `SELECT COUNT(DISTINCT player_id) AS count FROM (
         SELECT qa.player_id AS player_id
           FROM quiz_attempts qa
           JOIN players p ON p.id = qa.player_id
          WHERE qa.kind = 'daily' AND qa.week_key = ? AND p.house_slug = ?
         UNION
         SELECT sa.player_id AS player_id
           FROM study_attempts sa
           JOIN players p ON p.id = sa.player_id
          WHERE sa.week_key = ? AND p.house_slug = ?
         UNION
         SELECT sa.player_id AS player_id
           FROM study_attempts_archive sa
           JOIN players p ON p.id = sa.player_id
          WHERE sa.week_key = ? AND p.house_slug = ?
         UNION
         SELECT dv.player_id AS player_id
           FROM daily_visits dv
           JOIN players p ON p.id = dv.player_id
          WHERE dv.week_key = ? AND p.house_slug = ?
       )`,
    )
    .get(weekKey, houseSlug, weekKey, houseSlug, weekKey, houseSlug, weekKey, houseSlug) as { count: number };
  return { total: Number(totalRow.total), active: Number(activeRow.count) };
}

export function buildHouseCup(ctx: AppContext, player: PlayerRow): HouseCupResponse {
  const info = weekInfo(ctx.clock(), ctx.content.config.timezone);
  const houses = ctx.content.houses;

  const raw = houses.map((house) => {
    const stats = houseWeekStats(ctx, info.weekKey, house.slug);
    const exact = stats.active > 0 ? stats.total / stats.active : 0;
    return { house, ...stats, exact, average: Math.round(exact * 10) / 10 };
  });

  const sorted = [...raw].sort((a, b) => b.exact - a.exact || b.total - a.total || a.house.order - b.house.order);
  const ranks = new Map(sorted.map((entry, index) => [entry.house.slug, index + 1]));

  // Вклад игроков дома игрока (для лидерборда и личной позиции).
  let contributors: ContributorRow[] = [];
  if (player.house_slug) {
    contributors = (
      ctx.db
        .prepare(
          `SELECT pl.player_id, p.display_name, SUM(pl.delta) AS points
             FROM point_ledger pl
             JOIN players p ON p.id = pl.player_id
            WHERE pl.week_key = ? AND pl.house_slug = ?
            GROUP BY pl.player_id, p.display_name
            HAVING SUM(pl.delta) > 0
            ORDER BY points DESC, p.display_name ASC`,
        )
        .all(info.weekKey, player.house_slug) as unknown as ContributorRow[]
    ).map((row) => ({ ...row, points: Number(row.points), player_id: Number(row.player_id) }));
  }
  const leaderboardSize = ctx.content.config.leaderboardSize;
  const playerRankIndex = contributors.findIndex((c) => c.player_id === player.id);
  const playerWeeklyPoints = playerRankIndex >= 0 ? contributors[playerRankIndex]!.points : 0;

  const rows: HouseCupRow[] = raw.map((entry) => ({
    slug: entry.house.slug,
    name: entry.house.name,
    symbol: entry.house.symbol,
    colors: entry.house.colors,
    rank: ranks.get(entry.house.slug) ?? 0,
    totalPoints: entry.total,
    activeMembers: entry.active,
    average: entry.average,
    isPlayerHouse: entry.house.slug === player.house_slug,
    topContributors:
      entry.house.slug === player.house_slug
        ? contributors.slice(0, leaderboardSize).map((c) => ({
            name: c.player_id === player.id ? player.display_name : c.display_name,
            points: c.points,
            isPlayer: c.player_id === player.id,
          }))
        : [],
  }));
  // Порядок домов в ответе — всегда фиксированный порядок факультетов из content/houses.json
  // (Арденор, Терранор, Астровин, Морвейн), а не сортировка по местам: так столбики Кубка
  // никогда не перескакивают с места на место.

  const ownHouse = rows.find((row) => row.isPlayerHouse);
  const allTimeRow = ctx.db
    .prepare('SELECT COALESCE(SUM(delta), 0) AS total FROM point_ledger WHERE player_id = ?')
    .get(player.id) as { total: number };
  const allTimePoints = Number(allTimeRow.total);
  const houseTotalPoints = ownHouse?.totalPoints ?? 0;
  const contributionShare =
    houseTotalPoints > 0 ? Math.round((playerWeeklyPoints / houseTotalPoints) * 1000) / 10 : 0;
  return {
    weekKey: info.weekKey,
    weekStart: info.weekStart,
    weekEnd: info.weekEnd,
    timezone: ctx.content.config.timezone,
    houses: rows,
    player: {
      houseSlug: (player.house_slug as HouseSlug | null) ?? null,
      weeklyPoints: playerWeeklyPoints,
      weeklyRank: playerRankIndex >= 0 ? playerRankIndex + 1 : null,
      activeMembers: ownHouse?.activeMembers ?? 0,
      average: ownHouse?.average ?? 0,
      allTimePoints,
      personalWeeklyPoints: personalPointsTotal(ctx.db, player.id, info.weekKey),
      personalAllTimePoints: personalPointsTotal(ctx.db, player.id),
      houseTotalPoints,
      contributionShare,
    },
    rules:
      'В зачёт недели идёт средний вклад активного участника факультета: сумма очков делится на число учеников, которые на этой неделе выполнили хотя бы одно задание. Так большой факультет не побеждает только за счёт размера. При равенстве выше факультет с большим суммарным вкладом.',
  };
}

export function registerHouseRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get('/house-cup', async (req) => {
    requireReady(req);
    return buildHouseCup(ctx, req.player);
  });
}
