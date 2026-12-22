import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { BindReferralResponse } from '../../shared/types';
import { transaction } from '../db';
import { bindReferral, buildReferralsResponse } from '../game/referrals';
import type { AppContext } from '../context';
import { parseBody, requireReady } from './helpers';

const bindSchema = z.object({ code: z.string().trim().min(1).max(64) });

export function registerReferralsRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get('/referrals', async (req) => {
    requireReady(req);
    return buildReferralsResponse(ctx, req.player);
  });

  // Привязка доступна сразу после первого входа (в том числе во время онбординга):
  // друг должен успеть привязаться до того, как начнёт зарабатывать очки.
  app.post('/referrals/bind', async (req) => {
    const body = parseBody(bindSchema, req.body);
    return transaction(ctx.db, () => bindReferral(ctx, req.player, body.code));
  });
}

export type { BindReferralResponse };
