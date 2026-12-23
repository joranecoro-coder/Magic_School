import type { FastifyInstance } from 'fastify';
import type { ClaimDailyVisitResponse, HomeResponse } from '../../shared/types';
import { getPlayerById, grantChests, unopenedChestsCount, type AppContext, type PlayerRow } from '../context';
import { transaction } from '../db';
import { conflict } from '../errors';
import { buildDailyVisitState, claimDailyVisitRow } from '../game/daily-visits';
import { maybeRewardReferrer } from '../game/referrals';
import { ensureDemoSeed } from '../seed';
import { buildHouseCup } from './house';
import { requireReady, sendMe, route } from './helpers';

export function buildHome(ctx: AppContext, player: PlayerRow): HomeResponse {
  const cup = buildHouseCup(ctx, player);
  const leader = cup.houses.find((house) => house.rank === 1) ?? cup.houses[0];
  const ownHouse = cup.houses.find((house) => house.isPlayerHouse);
  const welcomeChest = ctx.db
    .prepare("SELECT 1 AS ok FROM player_chests WHERE player_id = ? AND source_key = 'welcome' AND opened_at IS NULL")
    .get(player.id);

  return {
    dailyVisit: buildDailyVisitState(ctx, player.id),
    cup: {
      leaderName: leader?.name ?? null,
      leaderColor: leader?.colors.primary ?? null,
      playerHouseRank: ownHouse?.rank ?? null,
      playerWeeklyPoints: cup.player.weeklyPoints,
      standings: cup.houses.map((house) => ({
        slug: house.slug,
        name: house.name,
        symbol: house.symbol,
        color: house.colors.primary,
        soft: house.colors.soft,
        totalPoints: house.totalPoints,
        rank: house.rank,
        isPlayerHouse: house.isPlayerHouse,
      })),
    },
    unopenedChestsCount: unopenedChestsCount(ctx.db, player.id),
    hasWelcomeChest: Boolean(welcomeChest),
  };
}

export function registerMiscRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get(
    '/me',
    route(async (req, reply) => {
      if (ctx.demoSeed) ensureDemoSeed(ctx);
      return sendMe(req, reply, ctx);
    }),
  );

  app.get(
    '/home',
    route(async (req) => buildHome(ctx, req.player)),
  );

  app.post('/home/visit/intro', async (req) => {
    requireReady(req);
    const nowIso = ctx.clock().toISOString();
    ctx.db
      .prepare('INSERT OR IGNORE INTO daily_visit_intro (player_id, seen_at) VALUES (?, ?)')
      .run(req.player.id, nowIso);
    return { introSeen: true };
  });

  app.post('/home/visit', async (req): Promise<ClaimDailyVisitResponse> => {
    requireReady(req);
    const nowIso = ctx.clock().toISOString();
    return transaction(ctx.db, () => {
      const fresh = getPlayerById(ctx.db, req.player.id) ?? req.player;
      if (!fresh.house_slug) throw conflict('NO_HOUSE', 'Сначала пройдите распределение');
      const state = buildDailyVisitState(ctx, fresh.id);
      if (state.claimedToday) throw conflict('ALREADY_CLAIMED', 'Награда за сегодня уже получена');
      const claimed = claimDailyVisitRow(ctx, fresh.id, fresh.house_slug, nowIso);
      const chestsGranted = grantChests(
        ctx.db,
        ctx.content,
        fresh.id,
        [
          {
            chestId: claimed.chestId,
            sourceKey: `visit:${claimed.gameDay}`,
            sourceLabel: `Ежедневный вход · день ${claimed.streakDay}`,
          },
        ],
        nowIso,
      );
      maybeRewardReferrer(ctx, fresh.id, nowIso);
      return {
        claimed: true,
        streakDay: claimed.streakDay,
        pointsAwarded: claimed.pointsAwarded,
        chestsGranted,
        dailyVisit: buildDailyVisitState(ctx, fresh.id),
      };
    });
  });
}
