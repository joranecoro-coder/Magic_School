import type { FastifyInstance } from 'fastify';
import type { HomeResponse, StoryChapterSummary } from '../../shared/types';
import { buildMe, unopenedChestsCount, type AppContext, type PlayerRow } from '../context';
import { ensureDemoSeed } from '../seed';
import { buildHouseCup } from './house';
import { dailySummary, weeklySummary } from './practice';
import { sendMe, route } from './helpers';

export function buildHome(ctx: AppContext, player: PlayerRow): HomeResponse {
  const daily = dailySummary(ctx, player);
  const weekly = weeklySummary(ctx, player);
  const choiceRows = ctx.db.prepare('SELECT chapter_id, choice_id FROM story_choices WHERE player_id = ?').all(player.id) as unknown as {
    chapter_id: string;
    choice_id: string;
  }[];
  const chosen = new Map(choiceRows.map((row) => [row.chapter_id, row.choice_id]));
  const chapters: StoryChapterSummary[] = ctx.content.story.map((chapter) => ({
    id: chapter.id,
    number: chapter.number,
    title: chapter.title,
    subtitle: chapter.subtitle,
    summary: chapter.summary,
    unlockPracticeCount: chapter.unlockPracticeCount,
    readingMinutes: chapter.readingMinutes,
    unlocked: player.practice_count >= chapter.unlockPracticeCount,
    completed: chosen.has(chapter.id),
    selectedChoiceId: chosen.get(chapter.id) ?? null,
    rewardDust: ctx.content.config.chapterRewardDust,
  }));
  const cup = buildHouseCup(ctx, player);
  const leader = cup.houses.find((house) => house.rank === 1) ?? cup.houses[0];
  const ownHouse = cup.houses.find((house) => house.isPlayerHouse);

  return {
    daily: daily.status === 'completed'
      ? { status: 'completed', title: daily.title, score: daily.score, maxScore: daily.maxScore, pointsAwarded: daily.pointsAwarded }
      : { status: 'available', title: daily.title, maxScore: daily.maxScore },
    weekly: weekly.status === 'completed'
      ? {
          status: 'completed',
          title: weekly.title,
          practicesDone: weekly.practicesDone,
          practicesRequired: weekly.practicesRequired,
          score: weekly.score,
          maxScore: weekly.maxScore,
          pointsAwarded: weekly.pointsAwarded,
        }
      : {
          status: weekly.status,
          title: weekly.title,
          practicesDone: weekly.practicesDone,
          practicesRequired: weekly.practicesRequired,
          maxScore: weekly.maxScore,
        },
    story: {
      unlocked: chapters.filter((chapter) => chapter.unlocked).length,
      completed: chapters.filter((chapter) => chapter.completed).length,
      total: chapters.length,
      next: chapters.find((chapter) => chapter.unlocked && !chapter.completed) ?? null,
    },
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
