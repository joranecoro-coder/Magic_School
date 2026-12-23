import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { StudyResponse, StudyResult, StudySubject, StudySubjectState } from '../../shared/types';
import { getPlayerById, type AppContext, type PlayerRow } from '../context';
import { transaction } from '../db';
import { conflict, notFound } from '../errors';
import { dailyTaskReward } from '../game/equipment';
import { maybeRewardReferrer } from '../game/referrals';
import { buildStudyTask, gradeStudyTask, STUDY_SUBJECTS, studySessionKey, studyTaskKey } from '../game/study';
import { weekInfo } from '../time';
import { parseBody, requireReady } from './helpers';

interface StudyAttemptHistoryRow {
  id: number;
  task_key: string;
  session_key: string;
  result_json: string;
  created_at: string;
}

const inputSubmitSchema = z.object({
  taskKey: z.string().min(1),
  input: z.array(z.string().min(1)).max(20),
  elapsedMs: z.number().min(0).max(120_000),
});

const potionSubmitSchema = z.object({
  taskKey: z.string().min(1),
  collected: z.array(z.string().min(1)).max(16),
  stirred: z.boolean(),
  elapsedMs: z.number().min(0).max(120_000),
});

const startSchema = z.object({
  taskKey: z.string().min(1),
});

type StudySubmitBody = {
  taskKey: string;
  input?: string[];
  collected?: string[];
  stirred?: boolean;
  elapsedMs: number;
};

function latestAttempt(ctx: AppContext, playerId: number, subject: StudySubject): StudyAttemptHistoryRow | undefined {
  return ctx.db
    .prepare(
      `SELECT id, task_key, session_key, result_json, created_at FROM study_attempts
       WHERE player_id = ? AND subject = ?
       ORDER BY created_at DESC, id DESC LIMIT 1`,
    )
    .get(playerId, subject) as StudyAttemptHistoryRow | undefined;
}

function cooldownEndsAt(latest: StudyAttemptHistoryRow | undefined, cooldownHours: number): number {
  if (!latest) return 0;
  const createdAt = new Date(latest.created_at).getTime();
  return Number.isFinite(createdAt) ? createdAt + cooldownHours * 60 * 60 * 1000 : 0;
}

/** Сводка ежедневных занятий: 100 × множитель очков и пыли, частичный успех — 50%, кулдаун 12 часов. */
export function buildStudy(ctx: AppContext, player: PlayerRow): StudyResponse {
  const now = ctx.clock();
  const config = ctx.content.config;
  const cooldownHours = config.studyCooldownHours;
  const rewardPoints = config.studyRewardPoints;
  const info = weekInfo(now, config.timezone);

  const subjects: StudySubjectState[] = STUDY_SUBJECTS.map((subject) => {
    const meta = ctx.content.study[subject];
    const latest = latestAttempt(ctx, player.id, subject);
    const availableAtMs = cooldownEndsAt(latest, cooldownHours);
    if (latest && now.getTime() < availableAtMs) {
      let result: StudyResult | undefined;
      try {
        result = JSON.parse(latest.result_json) as StudyResult;
      } catch {
        result = undefined;
      }
      return {
        subject,
        title: meta.title,
        subtitle: meta.subtitle,
        maxPoints: rewardPoints,
        status: 'cooldown',
        nextAvailableAt: new Date(availableAtMs).toISOString(),
        result,
      };
    }
    const sessionKey = studySessionKey(subject, latest?.id ?? 0);
    return {
      subject,
      title: meta.title,
      subtitle: meta.subtitle,
      maxPoints: rewardPoints,
      status: 'available',
      task: buildStudyTask(ctx.content, subject, player.id, sessionKey),
    };
  });

  return {
    cooldownHours,
    rewardPoints,
    dustReward: config.dailyTaskDustReward,
    subjects,
  };
}

export function registerStudyRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get('/study', async (req) => {
    requireReady(req);
    return buildStudy(ctx, req.player);
  });

  // Клиент сообщает серверу момент реального старта активной фазы задания.
  // Время прохождения затем считается только на сервере.
  app.post<{ Params: { subject: string } }>('/study/:subject/start', async (req) => {
    requireReady(req);
    const subject = req.params.subject as StudySubject;
    if (!STUDY_SUBJECTS.includes(subject)) throw notFound('Такого занятия нет');
    const { taskKey } = parseBody(startSchema, req.body);
    const fresh = getPlayerById(ctx.db, req.player.id) ?? req.player;
    if (!fresh.house_slug) throw conflict('NO_HOUSE', 'Сначала пройдите распределение');

    const now = ctx.clock();
    const latest = latestAttempt(ctx, fresh.id, subject);
    const sessionKey = studySessionKey(subject, latest?.id ?? 0);
    const expectedKey = studyTaskKey(sessionKey, subject);
    if (taskKey !== expectedKey) {
      throw conflict('STUDY_CHANGED', 'Занятие уже обновилось. Открой новое.');
    }
    const availableAtMs = cooldownEndsAt(latest, ctx.content.config.studyCooldownHours);
    if (latest && now.getTime() < availableAtMs) {
      throw conflict('STUDY_COOLDOWN', 'Занятие ещё восстанавливается. Загляни позже.', {
        nextAvailableAt: new Date(availableAtMs).toISOString(),
      });
    }
    const nowIso = now.toISOString();
    ctx.db
      .prepare(
        `INSERT INTO study_sessions (player_id, subject, task_key, started_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(player_id, subject) DO UPDATE SET task_key = excluded.task_key, started_at = excluded.started_at`,
      )
      .run(fresh.id, subject, expectedKey, nowIso);
    return { startedAt: nowIso };
  });

  app.post<{ Params: { subject: string } }>('/study/:subject/submit', async (req) => {
    requireReady(req);
    const subject = req.params.subject as StudySubject;
    if (!STUDY_SUBJECTS.includes(subject)) throw notFound('Такого занятия нет');

    const body: StudySubmitBody =
      subject === 'potion' ? parseBody(potionSubmitSchema, req.body) : parseBody(inputSubmitSchema, req.body);

    const now = ctx.clock();
    const config = ctx.content.config;
    const info = weekInfo(now, config.timezone);
    const cooldownMs = config.studyCooldownHours * 60 * 60 * 1000;
    const nowIso = now.toISOString();

    return transaction(ctx.db, () => {
      const existing = ctx.db
        .prepare('SELECT id FROM study_attempts WHERE player_id = ? AND task_key = ?')
        .get(req.player.id, body.taskKey);
      if (existing) throw conflict('ALREADY_DONE', 'Это занятие уже пройдено');

      const fresh = getPlayerById(ctx.db, req.player.id) ?? req.player;
      if (!fresh.house_slug) throw conflict('NO_HOUSE', 'Сначала пройдите распределение');

      const latest = latestAttempt(ctx, fresh.id, subject);
      const sessionKey = studySessionKey(subject, latest?.id ?? 0);
      const expectedKey = studyTaskKey(sessionKey, subject);
      if (body.taskKey !== expectedKey) {
        throw conflict('STUDY_CHANGED', 'Занятие уже обновилось. Открой новое.');
      }
      const availableAtMs = cooldownEndsAt(latest, config.studyCooldownHours);
      if (latest && now.getTime() < availableAtMs) {
        throw conflict('STUDY_COOLDOWN', 'Занятие ещё восстанавливается. Загляни позже.', {
          nextAvailableAt: new Date(availableAtMs).toISOString(),
        });
      }

      const session = ctx.db
        .prepare('SELECT task_key, started_at FROM study_sessions WHERE player_id = ? AND subject = ?')
        .get(fresh.id, subject) as { task_key: string; started_at: string } | undefined;
      if (!session || session.task_key !== expectedKey) {
        throw conflict('STUDY_NOT_STARTED', 'Сначала начни задание заново.');
      }
      const startedAtMs = new Date(session.started_at).getTime();
      if (!Number.isFinite(startedAtMs)) throw conflict('STUDY_NOT_STARTED', 'Сначала начни задание заново.');
      const serverElapsedMs = Math.max(0, now.getTime() - startedAtMs);
      const minPlayMs = subject === 'potion' ? 800 : 400;
      if (serverElapsedMs < minPlayMs) {
        throw conflict('STUDY_TOO_FAST', 'Слишком быстро — начни задание заново.');
      }

      const result = gradeStudyTask({
        content: ctx.content,
        subject,
        playerId: fresh.id,
        sessionKey,
        elapsedMs: serverElapsedMs,
        gameDay: info.gameDay,
        weekKey: info.weekKey,
        submission: body as unknown as Record<string, unknown>,
      });
      const success = result.score > 0;
      const rewardFactor = result.maxScore > 0 ? result.score / result.maxScore : 0;
      const reward = dailyTaskReward(ctx.content, ctx.db, fresh.id, result.score, ctx.content.config.dailyTaskDustReward);
      const dustAwarded = success
        ? Math.round((ctx.content.config.dailyTaskDustReward * rewardFactor * reward.coefficientHundredths) / 100)
        : 0;
      result.coefficient = reward.coefficientHundredths / 100;
      result.pointsAwarded = success ? reward.pointsAwarded : 0;
      result.personalPointsAwarded = result.pointsAwarded;
      result.dustAwarded = dustAwarded;
      result.nextAvailableAt = new Date(now.getTime() + cooldownMs).toISOString();

      ctx.db
        .prepare(
          `INSERT INTO study_attempts
            (player_id, task_key, subject, session_key, game_day, week_key, score, max_score, points_awarded, result_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          fresh.id,
          expectedKey,
          subject,
          sessionKey,
          info.gameDay,
          info.weekKey,
          result.score,
          result.maxScore,
          result.pointsAwarded,
          JSON.stringify(result),
          nowIso,
        );

      if (result.pointsAwarded > 0) {
        ctx.db
          .prepare(
            `INSERT INTO point_ledger
              (player_id, house_slug, delta, personal_delta_hundredths, reason, source_key, game_day, week_key, created_at)
             VALUES (?, ?, ?, ?, 'study', ?, ?, ?, ?)`,
          )
          .run(
            fresh.id,
            fresh.house_slug,
            result.pointsAwarded,
            reward.personalHundredths,
            expectedKey,
            info.gameDay,
            info.weekKey,
            nowIso,
          );
        if (result.dustAwarded && result.dustAwarded > 0) {
          ctx.db.prepare('UPDATE players SET dust = dust + ?, practice_count = practice_count + 1 WHERE id = ?').run(result.dustAwarded, fresh.id);
        } else {
          ctx.db.prepare('UPDATE players SET practice_count = practice_count + 1 WHERE id = ?').run(fresh.id);
        }
        maybeRewardReferrer(ctx, fresh.id, nowIso);
      }
      ctx.db.prepare('DELETE FROM study_sessions WHERE player_id = ? AND subject = ?').run(fresh.id, subject);

      return result;
    });
  });
}
