import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { buildMe, getPlayerById, type AppContext, type PlayerRow } from '../context';
import { badRequest, conflict } from '../errors';
import { stageOf } from '../context';

declare module 'fastify' {
  interface FastifyRequest {
    player: PlayerRow;
    appContext: AppContext;
  }
}

export const answersSchema = z.object({
  answers: z.record(z.string(), z.number().int()),
});

export const submitAnswersSchema = z.object({
  quizKey: z.string().min(1).max(120),
  answers: z.record(z.string(), z.number().int()),
});

export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw badRequest(
      'VALIDATION_ERROR',
      'Проверьте правильность запроса',
      result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    );
  }
  return result.data;
}

export function requireStage(req: FastifyRequest, allowed: ReturnType<typeof stageOf>[]): void {
  const current = stageOf(req.player);
  if (!allowed.includes(current)) {
    throw conflict('STAGE_CONFLICT', 'Этот шаг сейчас недоступен. Обновите экран.', { stage: current });
  }
}

export function requireReady(req: FastifyRequest): void {
  if (stageOf(req.player) !== 'ready') {
    throw conflict('ONBOARDING_NOT_COMPLETE', 'Сначала завершите обучение в академии', { stage: stageOf(req.player) });
  }
}

export function requireHouse(player: PlayerRow): string {
  if (!player.house_slug) throw conflict('NO_HOUSE', 'Сначала пройдите распределение');
  return player.house_slug;
}

/** Проверяет, что на все вопросы дан ответ — целое число в пределах числа вариантов. */
export function assertCompleteAnswers(
  questions: { id: string; options: unknown[] }[],
  answers: Record<string, number>,
): void {
  for (const question of questions) {
    const selected = answers[question.id];
    if (selected === undefined) {
      throw badRequest('INCOMPLETE_ANSWERS', 'Ответьте на все вопросы перед отправкой');
    }
    if (!Number.isInteger(selected) || selected < 0 || selected >= question.options.length) {
      throw badRequest('INVALID_ANSWER', 'Некорректный вариант ответа');
    }
  }
}

export function sendMe(req: FastifyRequest, reply: FastifyReply, ctx: AppContext) {
  const fresh = getPlayerById(ctx.db, req.player.id) ?? req.player;
  return reply.send(buildMe(ctx, fresh));
}

/** Обёртка для async-обработчиков, чтобы синхронные ошибки не терялись. */
export function route<TReq extends FastifyRequest = FastifyRequest>(
  handler: (req: TReq, reply: FastifyReply) => unknown | Promise<unknown>,
) {
  return async (req: TReq, reply: FastifyReply) => {
    return handler(req, reply);
  };
}
