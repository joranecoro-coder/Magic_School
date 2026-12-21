import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { StudyResponse, StudyResult, StudySubject, StudySubjectState } from '../../shared/types';
import { getPlayerById, type AppContext, type PlayerRow } from '../context';
import { transaction } from '../db';
import { conflict, notFound } from '../errors';
import { buildStudyTask, gradeStudyTask, STUDY_SUBJECTS, studyTaskKey } from '../game/study';
import { studySlotInfo } from '../time';
import { parseBody, requireReady } from './helpers';

interface StudyAttemptRow {
  id: number;
  task_key: string;
  result_json: string;
}

const spellsSubmitSchema = z.object({
  taskKey: z.string().min(1),
  input: z.array(z.string().min(1)).max(12),
});

const potionSubmitSchema = z.object({
  taskKey: z.string().min(1),
  collected: z.array(z.string().min(1)).max(16),
  stirred: z.boolean(),
});

const herbologySubmitSchema = z.object({
  taskKey: z.string().min(1),
  answers: z.record(z.string(), z.string()),
});

type StudySubmitBody = {
  taskKey: string;
  input?: string[];
  collected?: string[];
  stirred?: boolean;
  answers?: Record<string, string>;
};

/** Сводка магических занятий текущей пары: три предмета и их состояние. */
export function buildStudy(ctx: AppContext, player: PlayerRow): StudyResponse {
  const now = ctx.clock();
  const config = ctx.content.config;
  const slot = studySlotInfo(now, config.timezone, config.studySlotHours);

  const subjects: StudySubjectState[] = STUDY_SUBJECTS.map((subject) => {
    const meta = ctx.content.study[subject];
    const maxPoints = config.studyPoints[subject];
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
      task: buildStudyTask(ctx.content, subject, player.id, slot.key, maxPoints),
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
    else body = parseBody(herbologySubmitSchema, req.body);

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

      const maxPoints = config.studyPoints[subject];
      const result = gradeStudyTask({
        content: ctx.content,
        subject,
        playerId: fresh.id,
        sessionKey: slot.key,
        maxPoints,
        gameDay: slot.gameDay,
        weekKey: slot.weekKey,
        submission: body as unknown as Record<string, unknown>,
      });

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
            `INSERT INTO point_ledger (player_id, house_slug, delta, reason, source_key, game_day, week_key, created_at)
             VALUES (?, ?, ?, 'study', ?, ?, ?, ?)`,
          )
          .run(fresh.id, fresh.house_slug, result.pointsAwarded, expectedKey, slot.gameDay, slot.weekKey, nowIso);
      }

      return result;
    });
  });
}
