import type { FastifyInstance } from 'fastify';
import type { DailyTaskView, DailyTasksResponse, StudyResult } from '../../shared/types';
import type { AppContext, PlayerRow } from '../context';
import { equippedCoefficientHundredths } from '../game/equipment';
import { STUDY_SUBJECTS } from '../game/study';
import { requireReady } from './helpers';

interface StudyAttemptRow {
  id: number;
  result_json: string;
  created_at: string;
}

function latestStudyAttempt(ctx: AppContext, playerId: number, subject: string): StudyAttemptRow | undefined {
  return ctx.db
    .prepare(
      `SELECT id, result_json, created_at FROM study_attempts
        WHERE player_id = ? AND subject = ?
        ORDER BY created_at DESC, id DESC LIMIT 1`,
    )
    .get(playerId, subject) as StudyAttemptRow | undefined;
}

/** Два ежедневных задания: зельеварение и астрология; после прохождения — кулдаун 12 часов. */
export function buildDailyTasks(ctx: AppContext, player: PlayerRow): DailyTasksResponse {
  const now = ctx.clock();
  const config = ctx.content.config;
  const cooldownMs = config.studyCooldownHours * 60 * 60 * 1000;
  const tasks: DailyTaskView[] = [];

  for (const subject of STUDY_SUBJECTS) {
    const meta = ctx.content.study[subject];
    const latest = latestStudyAttempt(ctx, player.id, subject);
    const availableAtMs = latest ? new Date(latest.created_at).getTime() + cooldownMs : 0;
    if (latest && now.getTime() < availableAtMs) {
      let result: StudyResult | undefined;
      try {
        result = JSON.parse(latest.result_json) as StudyResult;
      } catch {
        result = undefined;
      }
      tasks.push({
        id: subject,
        title: meta.title,
        subtitle: result?.title ?? meta.subtitle,
        status: 'cooldown',
        nextAvailableAt: new Date(availableAtMs).toISOString(),
        maxPoints: config.studyRewardPoints,
        dustReward: config.dailyTaskDustReward,
        result: result
          ? {
              score: result.score,
              maxScore: result.maxScore,
              pointsAwarded: result.pointsAwarded,
              dustAwarded: result.dustAwarded,
            }
          : undefined,
      });
    } else {
      tasks.push({
        id: subject,
        title: meta.title,
        subtitle: meta.subtitle,
        status: 'available',
        maxPoints: config.studyRewardPoints,
        dustReward: config.dailyTaskDustReward,
      });
    }
  }

  return {
    cooldownHours: config.studyCooldownHours,
    basePoints: config.studyRewardPoints,
    dustReward: config.dailyTaskDustReward,
    multiplier: equippedCoefficientHundredths(ctx.content, ctx.db, player.id) / 100,
    tasks,
  };
}

export function registerDailyTasksRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get('/daily-tasks', async (req) => {
    requireReady(req);
    return buildDailyTasks(ctx, req.player);
  });
}
