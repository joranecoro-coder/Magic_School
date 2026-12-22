import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { StudyResponse, StudyResult, StudySubject, StudySubjectState } from '../../shared/types';
import { getPlayerById, type AppContext, type PlayerRow } from '../context';
import { transaction } from '../db';
import { conflict, notFound } from '../errors';
import { equippedCoefficientHundredths, personalAwardHundredths } from '../game/equipment';
import { buildStudyTask, gradeStudyTask, nextAstrologySequenceLength, STUDY_SUBJECTS, studyTaskKey } from '../game/study';
import { studySlotInfo } from '../time';
import { parseBody, requireReady } from './helpers';

interface StudyAttemptRow {
  id: number;
  task_key: string;
  result_json: string;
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

const creaturesSubmitSchema = z.object({
  taskKey: z.string().min(1),
  answers: z.record(z.string(), z.string()),
  elapsedMs: z.number().min(0).max(120_000),
});

type StudySubmitBody = {
  taskKey: string;
  input?: string[];
  collected?: string[];
  stirred?: boolean;
  answers?: Record<string, string>;
  elapsedMs: number;
};

function astrologyLengthForSlot(ctx: AppContext, playerId: number, slot: ReturnType<typeof studySlotInfo>): number {
  const previousInstant = new Date(new Date(slot.startsAt).getTime() - 1);
  const previousSlot = studySlotInfo(previousInstant, ctx.content.config.timezone, ctx.content.config.studySlotHours);
  const lastAttempt = ctx.db
    .prepare(
      `SELECT session_key, result_json FROM study_attempts
       WHERE player_id = ? AND subject = 'astrology'
       ORDER BY created_at DESC, id DESC LIMIT 1`,
    )
    .get(playerId) as { session_key: string; result_json: string } | undefined;
  return nextAstrologySequenceLength(lastAttempt, previousSlot.key, ctx.content.study.astrology);
}

/** Сводка магических занятий текущей пары: четыре предмета и их состояние. */
export function buildStudy(ctx: AppContext, player: PlayerRow): StudyResponse {
  const now = ctx.clock();
  const config = ctx.content.config;
  const slot = studySlotInfo(now, config.timezone, config.studySlotHours);
  const astrologySequenceLength = astrologyLengthForSlot(ctx, player.id, slot);

  const subjects: StudySubjectState[] = STUDY_SUBJECTS.map((subject) => {
    const meta = ctx.content.study[subject];
    const maxPoints = subject === 'astrology' ? astrologySequenceLength : config.studyPoints[subject];
    const key = studyTaskKey(slot.key, subject);
    const attempt = ctx.db
      .prepare('SELECT id, task_key, result_json FROM study_attempts WHERE player_id = ? AND task_key = ?')
      .get(player.id, key) as StudyAttemptRow | undefined;
    if (attempt) {
      return {
        subject,
        title: meta.title,
        subtitle: meta.subtitle,
        maxPoints,
        status: 'completed',
        result: JSON.parse(attempt.result_json) as StudyResult,
      };
    }
    return {
      subject,
      title: meta.title,
      subtitle: meta.subtitle,
      maxPoints,
      status: 'available',
        task: buildStudyTask(ctx.content, subject, player.id, slot.key, maxPoints, astrologySequenceLength),
    };
  });

  return {
    session: {
      key: slot.key,
      slot: slot.slot,
      totalSlots: slot.totalSlots,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
    },
    subjects,
  };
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
    else if (subject === 'creatures') body = parseBody(creaturesSubmitSchema, req.body);
    else body = parseBody(spellsSubmitSchema, req.body);

    const now = ctx.clock();
    const config = ctx.content.config;
    const slot = studySlotInfo(now, config.timezone, config.studySlotHours);
    const expectedKey = studyTaskKey(slot.key, subject);
    if (body.taskKey !== expectedKey) {
      throw conflict('STUDY_CHANGED', 'Занятие уже обновилось. Открой новое.');
    }
    const nowIso = now.toISOString();

    return transaction(ctx.db, () => {
      const existing = ctx.db
        .prepare('SELECT id FROM study_attempts WHERE player_id = ? AND task_key = ?')
        .get(req.player.id, expectedKey);
      if (existing) throw conflict('ALREADY_DONE', 'Это занятие уже пройдено');

      const fresh = getPlayerById(ctx.db, req.player.id) ?? req.player;
      if (!fresh.house_slug) throw conflict('NO_HOUSE', 'Сначала пройдите распределение');

      const astrologySequenceLength =
        subject === 'astrology' ? astrologyLengthForSlot(ctx, fresh.id, slot) : undefined;
      const maxPoints = astrologySequenceLength ?? config.studyPoints[subject];
      const result = gradeStudyTask({
        content: ctx.content,
        subject,
        playerId: fresh.id,
        sessionKey: slot.key,
        maxPoints,
        minPoints: config.studyMinimumPoints,
        elapsedMs: body.elapsedMs,
        astrologySequenceLength,
        gameDay: slot.gameDay,
        weekKey: slot.weekKey,
        submission: body as unknown as Record<string, unknown>,
      });
      const coefficientHundredths = equippedCoefficientHundredths(ctx.content, ctx.db, fresh.id, fresh.house_slug);
      const personalHundredths = personalAwardHundredths(result.pointsAwarded, coefficientHundredths);
      result.coefficient = coefficientHundredths / 100;
      result.personalPointsAwarded = personalHundredths / 100;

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
          slot.key,
          slot.gameDay,
          slot.weekKey,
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
            personalHundredths,
            expectedKey,
            slot.gameDay,
            slot.weekKey,
            nowIso,
          );
      }

      return result;
    });
  });
}
