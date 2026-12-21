import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type {
  StoryChapterResponse,
  StoryChapterSummary,
  StoryChooseResponse,
  StoryListResponse,
} from '../../shared/types';
import { getPlayerById, type AppContext, type PlayerRow } from '../context';
import { transaction, type Db } from '../db';
import { badRequest, conflict, forbidden, notFound } from '../errors';
import { parseBody, requireReady } from './helpers';

interface StoryChoiceRow {
  player_id: number;
  chapter_id: string;
  choice_id: string;
  completed_at: string;
}

const chooseSchema = z.object({ choiceId: z.string().min(1).max(60) });

function personalize(text: string, player: PlayerRow, ctx: AppContext): string {
  const house = player.house_slug ? ctx.content.houseBySlug.get(player.house_slug as never) : null;
  return text.replaceAll('{{name}}', player.display_name).replaceAll('{{house}}', house?.name ?? 'Академия');
}

function getChoice(db: Db, playerId: number, chapterId: string): StoryChoiceRow | undefined {
  return db.prepare('SELECT * FROM story_choices WHERE player_id = ? AND chapter_id = ?').get(playerId, chapterId) as StoryChoiceRow | undefined;
}

function toSummary(ctx: AppContext, player: PlayerRow, chapter: AppContext['content']['story'][number], choice: StoryChoiceRow | undefined): StoryChapterSummary {
  return {
    id: chapter.id,
    number: chapter.number,
    title: chapter.title,
    subtitle: chapter.subtitle,
    summary: chapter.summary,
    unlockPracticeCount: chapter.unlockPracticeCount,
    readingMinutes: chapter.readingMinutes,
    unlocked: player.practice_count >= chapter.unlockPracticeCount,
    completed: Boolean(choice),
    selectedChoiceId: choice?.choice_id ?? null,
    rewardDust: ctx.content.config.chapterRewardDust,
  };
}

function listForPlayer(ctx: AppContext, player: PlayerRow): StoryChapterSummary[] {
  return ctx.content.story.map((chapter) => toSummary(ctx, player, chapter, getChoice(ctx.db, player.id, chapter.id)));
}

export function registerStoryRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get('/story', async (req) => {
    requireReady(req);
    const chapters = listForPlayer(ctx, req.player);
    const response: StoryListResponse = {
      chapters,
      practiceCount: req.player.practice_count,
      completedCount: chapters.filter((c) => c.completed).length,
      nextChapterId: chapters.find((c) => c.unlocked && !c.completed)?.id ?? null,
    };
    return response;
  });

  app.get<{ Params: { chapterId: string } }>('/story/:chapterId', async (req) => {
    requireReady(req);
    const player = req.player;
    const chapter = ctx.content.story.find((c) => c.id === req.params.chapterId);
    if (!chapter) throw notFound('Глава не найдена');
    const choice = getChoice(ctx.db, player.id, chapter.id);
    const unlocked = player.practice_count >= chapter.unlockPracticeCount;
    const selectedOption = choice ? chapter.choice.options.find((o) => o.id === choice.choice_id) : undefined;

    const response: StoryChapterResponse = {
      id: chapter.id,
      number: chapter.number,
      title: chapter.title,
      subtitle: chapter.subtitle,
      summary: chapter.summary,
      unlockPracticeCount: chapter.unlockPracticeCount,
      readingMinutes: chapter.readingMinutes,
      rewardDust: ctx.content.config.chapterRewardDust,
      blocks: unlocked
        ? chapter.blocks.map((block) => ({
            ...block,
            text: personalize(block.text, player, ctx),
            ...(block.speaker ? { speaker: personalize(block.speaker, player, ctx) } : {}),
          }))
        : [],
      choice: {
        prompt: chapter.choice.prompt,
        options: chapter.choice.options.map((option) => ({
          id: option.id,
          label: option.label,
          ...(selectedOption && selectedOption.id === option.id ? { outcome: personalize(option.outcome, player, ctx) } : {}),
        })),
      },
      unlocked,
      completed: Boolean(choice),
      selectedChoiceId: choice?.choice_id ?? null,
      selectedOutcome: selectedOption ? personalize(selectedOption.outcome, player, ctx) : null,
    };
    return response;
  });

  app.post<{ Params: { chapterId: string } }>('/story/:chapterId/choose', async (req) => {
    requireReady(req);
    const player = req.player;
    const chapter = ctx.content.story.find((c) => c.id === req.params.chapterId);
    if (!chapter) throw notFound('Глава не найдена');
    const body = parseBody(chooseSchema, req.body);
    const option = chapter.choice.options.find((o) => o.id === body.choiceId);
    if (!option) throw badRequest('INVALID_CHOICE', 'Такого варианта выбора нет');
    if (player.practice_count < chapter.unlockPracticeCount) {
      throw forbidden(`Глава откроется после ${chapter.unlockPracticeCount} практик(и)`);
    }
    const nowIso = ctx.clock().toISOString();
    const dustReward = ctx.content.config.chapterRewardDust;

    return transaction(ctx.db, () => {
      const fresh = getPlayerById(ctx.db, player.id) ?? player;
      if (fresh.practice_count < chapter.unlockPracticeCount) {
        throw forbidden(`Глава откроется после ${chapter.unlockPracticeCount} практик(и)`);
      }
      if (getChoice(ctx.db, fresh.id, chapter.id)) {
        throw conflict('ALREADY_CHOSEN', 'Выбор в этой главе уже сделан');
      }
      ctx.db
        .prepare('INSERT INTO story_choices (player_id, chapter_id, choice_id, completed_at) VALUES (?, ?, ?, ?)')
        .run(fresh.id, chapter.id, option.id, nowIso);
      if (dustReward > 0) {
        ctx.db.prepare('UPDATE players SET dust = dust + ? WHERE id = ?').run(dustReward, fresh.id);
      }
      const response: StoryChooseResponse = {
        chapterId: chapter.id,
        choiceId: option.id,
        outcome: personalize(option.outcome, fresh, ctx),
        dustAwarded: dustReward,
        dust: fresh.dust + dustReward,
      };
      return response;
    });
  });
}
