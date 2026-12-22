import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { StudyResponse, StudyResult, StudySubject, StudySubjectState } from '../../shared/types';
import { getPlayerById, type AppContext, type PlayerRow } from '../context';
import { transaction } from '../db';
import { conflict, notFound } from '../errors';
import { equippedCoefficientHundredths, personalAwardHundredths } from '../game/equipment';
import { maybeRewardReferrer } from '../game/referrals';
import {
  buildStudyTask,
  gradeStudyTask,
  STUDY_SUBJECTS,
  studyPointsForLevel,
  studySessionKey,
  studyTaskKey,
} from '../game/study';
import { weekInfo } from '../time';
import { parseBody, requireReady } from './helpers';

interface StudyAttemptHistoryRow {
  id: number;
  task_key: string;
  session_key: string;
  result_json: string;
  created_at: string;
}

interface StudyProgressRow {
  level: number;
}

const spellsSubmitSchema = z.object({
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

type StudySubmitBody = {
  taskKey: string;
  input?: string[];
  collected?: string[];
  stirred?: boolean;
  elapsedMs: number;
};

function clampLevel(ctx: AppContext, subject: StudySubject, value: number): number {
  const config = ctx.content.study[subject];
  const integer = Math.trunc(value);
  return Math.min(config.maxLength, Math.max(config.startLength, Number.isFinite(integer) ? integer : config.startLength));
}

function latestAttempt(ctx: AppContext, playerId: number, subject: StudySubject): StudyAttemptHistoryRow | undefined {
  return ctx.db
    .prepare(
      `SELECT id, task_key, session_key, result_json, created_at FROM study_attempts
       WHERE player_id = ? AND subject = ?
       ORDER BY created_at DESC, id DESC LIMIT 1`,
    )
    .get(playerId, subject) as StudyAttemptHistoryRow | undefined;
}

function currentLevel(
  ctx: AppContext,
  playerId: number,
  subject: StudySubject,
  latest: StudyAttemptHistoryRow | undefined,
): number {
  const progress = ctx.db
    .prepare('SELECT level FROM study_progress WHERE player_id = ? AND subject = ?')
    .get(playerId, subject) as StudyProgressRow | undefined;
  if (progress) return clampLevel(ctx, subject, Number(progress.level));
  // Совместимость со старой астрологией: серия хранилась в последнем результате.
  if (subject === 'astrology' && latest) {
    try {
      const previous = JSON.parse(latest.result_json) as StudyResult;
      if (typeof previous.nextSequenceLength === 'number') {
        return clampLevel(ctx, subject, previous.nextSequenceLength);
      }
    } catch {
      // Повреждённый старый результат игнорируем и начинаем с базового уровня.
    }
  }
  return ctx.content.study[subject].startLength;
}

function cooldownEndsAt(latest: StudyAttemptHistoryRow | undefined, cooldownHours: number): number {
  if (!latest) return 0;
  const createdAt = new Date(latest.created_at).getTime();
  return Number.isFinite(createdAt) ? createdAt + cooldownHours * 60 * 60 * 1000 : 0;
}

/** Сводка магических занятий: у каждого предмета свой уровень и 12-часовое восстановление. */
export function buildStudy(ctx: AppContext, player: PlayerRow): StudyResponse {
  const now = ctx.clock();
  const cooldownHours = ctx.content.config.studyCooldownHours;

  const subjects: StudySubjectState[] = STUDY_SUBJECTS.map((subject) => {
    const meta = ctx.content.study[subject];
    const latest = latestAttempt(ctx, player.id, subject);
    const level = currentLevel(ctx, player.id, subject, latest);
    const maxPoints = studyPointsForLevel(ctx.content, subject, level);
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
        level,
        maxLevel: meta.maxLength,
        maxPoints,
        status: 'cooldown',
        nextAvailableAt: new Date(availableAtMs).toISOString(),
        result,
      };
    }
    const sessionKey = studySessionKey(subject, latest?.id ?? 0, level);
    return {
      subject,
      title: meta.title,
      subtitle: meta.subtitle,
      level,
      maxLevel: meta.maxLength,
      maxPoints,
      status: 'available',
      task: buildStudyTask(ctx.content, subject, player.id, sessionKey, level, maxPoints),
    };
  });

  return { cooldownHours, subjects };
}

export function registerStudyRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get('/study', async (req) => {
    requireReady(req);
    return buildStudy(ctx, req.player);
  });

  app.post<{ Params: { subject: string } }>('/study/:subject/submit', async (req) => {
    requireReady(req);
    const subject = req.params.subject as StudySubject;
    if (!STUDY_SUBJECTS.includes(subject)) throw notFound('Такого занятия нет');

    let body: StudySubmitBody;
    if (subject === 'spells') body = parseBody(spellsSubmitSchema, req.body);
    else if (subject === 'potion') body = parseBody(potionSubmitSchema, req.body);
    else body = parseBody(spellsSubmitSchema, req.body);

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
      const level = currentLevel(ctx, fresh.id, subject, latest);
      const sessionKey = studySessionKey(subject, latest?.id ?? 0, level);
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

      const maxPoints = studyPointsForLevel(ctx.content, subject, level);
      const result = gradeStudyTask({
        content: ctx.content,
        subject,
        playerId: fresh.id,
        sessionKey,
        level,
        maxPoints,
        elapsedMs: body.elapsedMs,
        gameDay: info.gameDay,
        weekKey: info.weekKey,
        submission: body as unknown as Record<string, unknown>,
      });
      const coefficientHundredths = equippedCoefficientHundredths(ctx.content, ctx.db, fresh.id, fresh.house_slug);
      const personalHundredths = personalAwardHundredths(result.pointsAwarded, coefficientHundredths);
      result.coefficient = coefficientHundredths / 100;
      result.personalPointsAwarded = personalHundredths / 100;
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

      const nextLevel = result.nextLevel ?? level;
      ctx.db
        .prepare(
          `INSERT INTO study_progress (player_id, subject, level, updated_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(player_id, subject) DO UPDATE SET level = excluded.level, updated_at = excluded.updated_at`,
        )
        .run(fresh.id, subject, nextLevel, nowIso);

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
            personalHundredths,
            expectedKey,
            info.gameDay,
            info.weekKey,
            nowIso,
          );
        maybeRewardReferrer(ctx, fresh.id, nowIso);
      }

      return result;
    });
  });
}
