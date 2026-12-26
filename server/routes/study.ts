import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { StudyResponse, StudyResult, StudySubject, StudySubjectState } from '../../shared/types';
import { getPlayerById, grantChests, type AppContext, type PlayerRow } from '../context';
import { transaction } from '../db';
import { conflict, notFound } from '../errors';
import { STUDY_SUBJECTS } from '../../shared/constants';
import { equippedCoefficientHundredths } from '../game/equipment';
import { maybeRewardReferrer } from '../game/referrals';
import { buildStudyTask, gradeStudyTask } from '../game/study';
import { resolveStudyRound, type StudyAttemptRow } from '../game/study-rounds';
import { weekInfo } from '../time';
import { parseBody, requireReady } from './helpers';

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

const spellSubmitSchema = z.object({
  taskKey: z.string().min(1),
  stroke: z
    .array(z.tuple([z.number().finite().min(-100).max(500), z.number().finite().min(-100).max(400)]))
    .min(1)
    .max(2000),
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
  stroke?: [number, number][];
  elapsedMs: number;
};

function latestAttempt(ctx: AppContext, playerId: number, subject: StudySubject): StudyAttemptRow | undefined {
  return ctx.db
    .prepare(
      `SELECT id, task_key, session_key, attempt_number, score, result_json, created_at FROM study_attempts
       WHERE player_id = ? AND subject = ?
       ORDER BY created_at DESC, id DESC LIMIT 1`,
    )
    .get(playerId, subject) as StudyAttemptRow | undefined;
}

function allDailySubjectsPassed(ctx: AppContext, playerId: number, gameDay: string): boolean {
  const row = ctx.db
    .prepare(
      `SELECT COUNT(DISTINCT subject) AS count FROM study_attempts
       WHERE player_id = ? AND game_day = ? AND score > 0
         AND subject IN ('potion', 'astrology', 'spells')`,
    )
    .get(playerId, gameDay) as { count: number };
  return Number(row.count) >= STUDY_SUBJECTS.length;
}

/** Ежедневные задания: до трёх попыток, только полное прохождение даёт очки; кулдаун 12 часов. */
export function buildStudy(ctx: AppContext, player: PlayerRow): StudyResponse {
  const now = ctx.clock();
  const config = ctx.content.config;
  const cooldownHours = config.studyCooldownHours;
  const rewardPoints = config.studyRewardPoints;
  const info = weekInfo(now, config.timezone);

  const subjects: StudySubjectState[] = STUDY_SUBJECTS.map((subject) => {
    const meta = ctx.content.study[subject];
    const latest = latestAttempt(ctx, player.id, subject);
    const round = resolveStudyRound(subject, latest, cooldownHours, now);
    if (round.status === 'cooldown' && latest) {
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
        nextAvailableAt: round.nextAvailableAt,
        attemptNumber: round.attemptNumber,
        attemptsRemaining: round.attemptsRemaining,
        result,
      };
    }
    return {
      subject,
      title: meta.title,
      subtitle: meta.subtitle,
      maxPoints: rewardPoints,
      status: 'available',
      attemptNumber: round.attemptNumber,
      attemptsRemaining: round.attemptsRemaining,
      task: buildStudyTask(ctx.content, subject, player.id, round.sessionKey),
    };
  });

  return {
    cooldownHours,
    rewardPoints,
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
    const round = resolveStudyRound(subject, latest, ctx.content.config.studyCooldownHours, now);
    if (round.status === 'cooldown') {
      throw conflict('STUDY_COOLDOWN', 'Занятие ещё восстанавливается. Загляни позже.', {
        nextAvailableAt: round.nextAvailableAt,
      });
    }
    if (taskKey !== round.taskKey) {
      throw conflict('STUDY_CHANGED', 'Занятие уже обновилось. Открой новое.');
    }
    const task = buildStudyTask(ctx.content, subject, fresh.id, round.sessionKey);
    const timeLimitMs = task.timeLimitSec * 1000;
    const existing = ctx.db
      .prepare('SELECT task_key, started_at FROM study_sessions WHERE player_id = ? AND subject = ?')
      .get(fresh.id, subject) as { task_key: string; started_at: string } | undefined;
    // Повторный start для той же попытки не перезаписывает время: таймер продолжает идти.
    if (existing && existing.task_key === round.taskKey) {
      const startedAtMs = new Date(existing.started_at).getTime();
      if (Number.isFinite(startedAtMs)) {
        const elapsedMs = Math.max(0, now.getTime() - startedAtMs);
        return {
          startedAt: existing.started_at,
          remainingMs: Math.max(0, timeLimitMs - elapsedMs),
        };
      }
    }
    const nowIso = now.toISOString();
    ctx.db
      .prepare(
        `INSERT INTO study_sessions (player_id, subject, task_key, started_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(player_id, subject) DO UPDATE SET task_key = excluded.task_key, started_at = excluded.started_at`,
      )
      .run(fresh.id, subject, round.taskKey, nowIso);
    return { startedAt: nowIso, remainingMs: timeLimitMs };
  });

  app.post<{ Params: { subject: string } }>('/study/:subject/submit', async (req) => {
    requireReady(req);
    const subject = req.params.subject as StudySubject;
    if (!STUDY_SUBJECTS.includes(subject)) throw notFound('Такого занятия нет');

    const body: StudySubmitBody =
      subject === 'potion'
        ? parseBody(potionSubmitSchema, req.body)
        : subject === 'astrology'
          ? parseBody(inputSubmitSchema, req.body)
          : parseBody(spellSubmitSchema, req.body);

    const now = ctx.clock();
    const config = ctx.content.config;
    const info = weekInfo(now, config.timezone);
    const cooldownMs = config.studyCooldownHours * 60 * 60 * 1000;
    const nowIso = now.toISOString();

    return transaction(ctx.db, () => {
      const fresh = getPlayerById(ctx.db, req.player.id) ?? req.player;
      if (!fresh.house_slug) throw conflict('NO_HOUSE', 'Сначала пройдите распределение');

      const latest = latestAttempt(ctx, fresh.id, subject);
      const round = resolveStudyRound(subject, latest, config.studyCooldownHours, now);
      if (round.status === 'cooldown') {
        throw conflict('STUDY_COOLDOWN', 'Занятие ещё восстанавливается. Загляни позже.', {
          nextAvailableAt: round.nextAvailableAt,
        });
      }
      if (body.taskKey !== round.taskKey) {
        throw conflict('STUDY_CHANGED', 'Занятие уже обновилось. Открой новое.');
      }

      const session = ctx.db
        .prepare('SELECT task_key, started_at FROM study_sessions WHERE player_id = ? AND subject = ?')
        .get(fresh.id, subject) as { task_key: string; started_at: string } | undefined;
      if (!session || session.task_key !== round.taskKey) {
        throw conflict('STUDY_NOT_STARTED', 'Сначала начни задание заново.');
      }
      const startedAtMs = new Date(session.started_at).getTime();
      if (!Number.isFinite(startedAtMs)) throw conflict('STUDY_NOT_STARTED', 'Сначала начни задание заново.');
      const serverElapsedMs = Math.max(0, now.getTime() - startedAtMs);
      const minPlayMs = subject === 'potion' ? 800 : subject === 'astrology' ? 400 : 350;
      if (serverElapsedMs < minPlayMs) {
        throw conflict('STUDY_TOO_FAST', 'Слишком быстро — начни задание заново.');
      }

      const result = gradeStudyTask({
        content: ctx.content,
        subject,
        playerId: fresh.id,
        sessionKey: round.sessionKey,
        elapsedMs: serverElapsedMs,
        attemptNumber: round.attemptNumber,
        gameDay: info.gameDay,
        weekKey: info.weekKey,
        submission: body as unknown as Record<string, unknown>,
      });
      const success = result.score > 0;
      const coefficientHundredths = equippedCoefficientHundredths(ctx.content, ctx.db, fresh.id);
      result.coefficient = coefficientHundredths / 100;
      result.pointsAwarded = success ? Math.round((result.score * coefficientHundredths) / 100) : 0;
      result.personalPointsAwarded = result.pointsAwarded;
      result.attemptsRemaining = success ? 0 : round.attemptsRemaining - 1;
      if (success || result.attemptsRemaining === 0) {
        result.nextAvailableAt = new Date(now.getTime() + cooldownMs).toISOString();
      }

      ctx.db
        .prepare(
          `INSERT INTO study_attempts
            (player_id, task_key, subject, session_key, attempt_number, game_day, week_key, score, max_score, points_awarded, result_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          fresh.id,
          round.taskKey,
          subject,
          round.sessionKey,
          round.attemptNumber,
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
            result.personalPointsAwarded! * 100,
            round.taskKey,
            info.gameDay,
            info.weekKey,
            nowIso,
          );
        ctx.db.prepare('UPDATE players SET practice_count = practice_count + 1 WHERE id = ?').run(fresh.id);
        maybeRewardReferrer(ctx, fresh.id, nowIso);

        // Бонус за все три задания, полностью пройденные в один игровой день.
        if (allDailySubjectsPassed(ctx, fresh.id, info.gameDay)) {
          const [bonus] = grantChests(
            ctx.db,
            ctx.content,
            fresh.id,
            [
              {
                chestId: 'travel',
                sourceKey: `study-all:${info.gameDay}`,
                sourceLabel: 'Бонус за все 3 задания за день',
              },
            ],
            nowIso,
          );
          if (bonus) result.bonusChest = bonus;
        }
      }
      ctx.db.prepare('DELETE FROM study_sessions WHERE player_id = ? AND subject = ?').run(fresh.id, subject);

      return result;
    });
  });
}
