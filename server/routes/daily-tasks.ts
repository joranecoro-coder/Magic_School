import type { FastifyInstance } from 'fastify';
import type { DailyTaskView, DailyTasksResponse, StudyResult } from '../../shared/types';
import type { AppContext, PlayerRow } from '../context';
import { equippedCoefficientHundredths } from '../game/equipment';
import { STUDY_SUBJECTS } from '../../shared/constants';
import { resolveStudyRound, type StudyAttemptRow } from '../game/study-rounds';
import { requireReady } from './helpers';

function latestStudyAttempt(ctx: AppContext, playerId: number, subject: string): StudyAttemptRow | undefined {
  return ctx.db
    .prepare(
      `SELECT id, task_key, session_key, attempt_number, score, result_json, created_at FROM study_attempts
       WHERE player_id = ? AND subject = ?
       ORDER BY created_at DESC, id DESC LIMIT 1`,
    )
    .get(playerId, subject) as StudyAttemptRow | undefined;
}

/** Три ежедневных задания: зельеварение, астрология и заклятья; после прохождения — кулдаун 12 часов. */
export function buildDailyTasks(ctx: AppContext, player: PlayerRow): DailyTasksResponse {
  const now = ctx.clock();
  const config = ctx.content.config;
  const tasks: DailyTaskView[] = [];

  for (const subject of STUDY_SUBJECTS) {
    const meta = ctx.content.study[subject];
    const latest = latestStudyAttempt(ctx, player.id, subject);
    const round = resolveStudyRound(subject, latest, config.studyCooldownHours, now);
    if (round.status === 'cooldown' && latest) {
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
        nextAvailableAt: round.nextAvailableAt,
        maxPoints: config.studyRewardPoints,
        attemptNumber: round.attemptNumber,
        attemptsRemaining: round.attemptsRemaining,
        result: result
          ? {
              score: result.score,
              maxScore: result.maxScore,
              pointsAwarded: result.pointsAwarded,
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
        attemptNumber: round.attemptNumber,
        attemptsRemaining: round.attemptsRemaining,
      });
    }
  }

  return {
    cooldownHours: config.studyCooldownHours,
    basePoints: config.studyRewardPoints,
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
