import type { FastifyInstance } from 'fastify';
import type { HomeResponse } from '../../shared/types';
import { unopenedChestsCount, type AppContext, type PlayerRow } from '../context';
import { ensureDemoSeed } from '../seed';
import { buildHouseCup } from './house';
import { sendMe, route } from './helpers';

export function buildHome(ctx: AppContext, player: PlayerRow): HomeResponse {
  const cup = buildHouseCup(ctx, player);
  const leader = cup.houses.find((house) => house.rank === 1) ?? cup.houses[0];
  const ownHouse = cup.houses.find((house) => house.isPlayerHouse);

  return {
    cup: {
      leaderName: leader?.name ?? null,
      leaderColor: leader?.colors.primary ?? null,
      playerHouseRank: ownHouse?.rank ?? null,
      playerHouseAverage: ownHouse?.average ?? null,
      playerWeeklyPoints: cup.player.weeklyPoints,
      standings: cup.houses.map((house) => ({
        slug: house.slug,
        name: house.name,
        symbol: house.symbol,
        color: house.colors.primary,
        soft: house.colors.soft,
        average: house.average,
        rank: house.rank,
        isPlayerHouse: house.isPlayerHouse,
      })),
    },
    unopenedChestsCount: unopenedChestsCount(ctx.db, player.id),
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
}
