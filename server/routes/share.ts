import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { AppContext } from '../context';
import { badRequest } from '../errors';
import { putShareImage } from '../share-images';
import { parseBody, requireReady } from './helpers';

const uploadSchema = z.object({
  dataUrl: z.string().min(32).max(12_000_000),
});

export function registerShareRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.post('/share/image', { bodyLimit: 12 * 1024 * 1024 }, async (req) => {
    requireReady(req);
    const body = parseBody(uploadSchema, req.body);
    const match = /^data:image\/png;base64,(.+)$/i.exec(body.dataUrl);
    if (!match) throw badRequest('INVALID_IMAGE', 'Нужна картинка PNG');
    const data = Buffer.from(match[1]!, 'base64');
    if (data.length < 100 || data.length > 8 * 1024 * 1024) {
      throw badRequest('INVALID_IMAGE', 'Некорректный размер картинки');
    }
    const id = randomUUID();
    putShareImage(id, data);
    return { id, url: `${ctx.appUrl}/share/${id}.png` };
  });
}
