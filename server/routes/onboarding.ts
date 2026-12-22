import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type {
  House,
  HouseSlug,
  PublicQuiz,
  SortingResultResponse,
  SortingScoreRow,
  Stage,
  WandResultResponse,
  WandScoreRow,
} from '../../shared/types';
import { buildMe, getPlayerById, parseJson, type AppContext, type PlayerRow } from '../context';
import { badRequest, conflict } from '../errors';
import { resolveHouse, resolveWand, toPercentages } from '../game/onboarding';
import { shuffleWeightedQuestions } from '../game/quiz-order';
import { grantStarterCollection, setEquipmentSlot, starterBroom } from '../game/equipment';
import { transaction } from '../db';
import { assertCompleteAnswers, parseBody, requireStage, sendMe } from './helpers';

const answersSchema = z.object({
  answers: z.record(z.string(), z.number().int()),
});

const characterSchema = z.object({
  characterId: z.string().min(1).max(40),
});

function wandResult(ctx: AppContext, player: PlayerRow): WandResultResponse {
  const wand = ctx.content.wandById.get(player.starter_wand_id ?? '');
  if (!wand) throw conflict('NO_WAND_RESULT', 'Палочка ещё не выбрана');
  const rawScores = parseJson<Record<string, number>>(player.wand_scores_json, {});
  const ids = ctx.content.wands.map((w) => w.id);
  const rows: WandScoreRow[] = toPercentages(ids, rawScores)
    .map((row) => ({ wandId: row.id, name: ctx.content.wandById.get(row.id)!.name, score: row.score, percent: row.percent }))
    .sort((a, b) => b.score - a.score);
  return { wand, scores: rows, confirmed: Boolean(player.wand_confirmed_at) };
}

function sortingResult(ctx: AppContext, player: PlayerRow): SortingResultResponse {
  const house = player.house_slug ? ctx.content.houseBySlug.get(player.house_slug as HouseSlug) : undefined;
  if (!house) throw conflict('NO_HOUSE_RESULT', 'Дом ещё не выбран');
  const rawScores = parseJson<Record<string, number>>(player.sorting_scores_json, {});
  const order = ctx.content.houses.map((h) => h.slug);
  const rows: SortingScoreRow[] = toPercentages(order, rawScores)
    .map((row) => {
      const h = ctx.content.houseBySlug.get(row.id)!;
      return { houseSlug: row.id, name: h.name, score: row.score, percent: row.percent, color: h.colors.primary };
    })
    .sort((a, b) => b.score - a.score);
  return { house, scores: rows, confirmed: Boolean(player.house_confirmed_at) };
}

export function registerOnboardingRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.post('/onboarding/letter/read', async (req, reply) => {
    const player = req.player;
    if (!player.letter_read_at) {
      const nowIso = ctx.clock().toISOString();
      ctx.db.prepare('UPDATE players SET letter_read_at = ? WHERE id = ? AND letter_read_at IS NULL').run(nowIso, player.id);
    }
    return sendMe(req, reply, ctx);
  });

  // ---------- Персонаж ----------
  // Выбор один раз за игру: после подтверждения палочки и факультета.
  app.post('/character', async (req, reply) => {
    const player = req.player;
    if (player.character_id) {
      throw conflict('CHARACTER_LOCKED', 'Персонажа выбирают один раз при поступлении — изменить его уже нельзя');
    }
    if (!player.letter_read_at) throw conflict('STAGE_CONFLICT', 'Сначала откройте письмо');
    if (!player.wand_confirmed_at) throw conflict('STAGE_CONFLICT', 'Сначала пройдите и подтвердите испытание палочки');
    if (!player.house_confirmed_at || !player.house_slug) {
      throw conflict('STAGE_CONFLICT', 'Сначала пройдите и подтвердите распределение');
    }
    const { characterId } = parseBody(characterSchema, req.body);
    const character = ctx.content.characterById.get(characterId);
    if (!character) throw badRequest('UNKNOWN_CHARACTER', 'Такого персонажа нет в академии');
    if (!character.portrait || character.houseSlug !== player.house_slug) {
      throw badRequest('CHARACTER_HOUSE_MISMATCH', 'Выбери ученика своего факультета');
    }
    const update = ctx.db
      .prepare('UPDATE players SET character_id = ? WHERE id = ? AND character_id IS NULL')
      .run(characterId, player.id);
    if (Number(update.changes) !== 1) {
      throw conflict('CHARACTER_LOCKED', 'Персонажа выбирают один раз при поступлении — изменить его уже нельзя');
    }
    return sendMe(req, reply, ctx);
  });

  // ---------- Палочка ----------
  app.get('/onboarding/wand', async (req) => {
    requireStage(req, ['wand_test', 'wand_result']);
    const test = ctx.content.onboarding.wand;
    const questions = shuffleWeightedQuestions(test.questions, 'onboarding:wand');
    const quiz: PublicQuiz = {
      key: 'onboarding:wand',
      kind: 'wand',
      title: test.title,
      intro: test.intro,
      questions: questions.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        options: q.options.map((o) => o.text),
      })),
    };
    return { quiz };
  });

  app.post('/onboarding/wand/submit', async (req) => {
    const player = req.player;
    if (player.wand_confirmed_at) throw conflict('WAND_LOCKED', 'Палочка уже подтверждена и не может быть изменена');
    if (!player.letter_read_at) throw conflict('STAGE_CONFLICT', 'Сначала откройте письмо');
    const { answers } = parseBody(answersSchema, req.body);
    const test = ctx.content.onboarding.wand;
    const shuffledTest = { ...test, questions: shuffleWeightedQuestions(test.questions, 'onboarding:wand') };
    assertCompleteAnswers(shuffledTest.questions, answers);
    const wandIds = ctx.content.wands.map((w) => w.id);
    const resolution = resolveWand(shuffledTest, wandIds, answers);
    const nowIso = ctx.clock().toISOString();
    ctx.db
      .prepare('UPDATE players SET starter_wand_id = ?, wand_scores_json = ?, wand_confirmed_at = NULL WHERE id = ?')
      .run(resolution.resultId, JSON.stringify(resolution.scores), player.id);
    return wandResult(ctx, getPlayerById(ctx.db, player.id)!);
  });

  app.get('/onboarding/wand/result', async (req) => wandResult(ctx, req.player));

  app.post('/onboarding/wand/confirm', async (req, reply) => {
    const player = req.player;
    if (!player.starter_wand_id) throw conflict('NO_WAND_RESULT', 'Сначала пройдите испытание палочки');
    if (!player.wand_confirmed_at) {
      ctx.db.prepare('UPDATE players SET wand_confirmed_at = ? WHERE id = ?').run(ctx.clock().toISOString(), player.id);
    }
    return sendMe(req, reply, ctx);
  });

  // ---------- Распределение ----------
  app.get('/onboarding/sorting', async (req) => {
    requireStage(req, ['sorting_test', 'sorting_result']);
    const test = ctx.content.onboarding.sorting;
    const questions = shuffleWeightedQuestions(test.questions, 'onboarding:sorting');
    const quiz: PublicQuiz = {
      key: 'onboarding:sorting',
      kind: 'sorting',
      title: test.title,
      intro: test.intro,
      questions: questions.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        options: q.options.map((o) => o.text),
      })),
    };
    return { quiz };
  });

  app.post('/onboarding/sorting/submit', async (req) => {
    const player = req.player;
    if (player.house_confirmed_at) throw conflict('HOUSE_LOCKED', 'Дом уже подтверждён и не может быть изменён');
    if (!player.wand_confirmed_at) throw conflict('STAGE_CONFLICT', 'Сначала подтвердите палочку');
    const { answers } = parseBody(answersSchema, req.body);
    const test = ctx.content.onboarding.sorting;
    const shuffledTest = { ...test, questions: shuffleWeightedQuestions(test.questions, 'onboarding:sorting') };
    assertCompleteAnswers(shuffledTest.questions, answers);
    const houseOrder = ctx.content.houses.map((h) => h.slug);
    const resolution = resolveHouse(shuffledTest, houseOrder, answers);
    ctx.db
      .prepare('UPDATE players SET house_slug = ?, sorting_scores_json = ?, house_confirmed_at = NULL WHERE id = ?')
      .run(resolution.resultId, JSON.stringify(resolution.scores), player.id);
    return sortingResult(ctx, getPlayerById(ctx.db, player.id)!);
  });

  app.get('/onboarding/sorting/result', async (req) => sortingResult(ctx, req.player));

  app.post('/onboarding/sorting/confirm', async (req, reply) => {
    const player = req.player;
    if (!player.wand_confirmed_at) throw conflict('STAGE_CONFLICT', 'Сначала подтвердите палочку');
    const house = player.house_slug ? ctx.content.houseBySlug.get(player.house_slug as HouseSlug) : undefined;
    if (!house) throw conflict('NO_HOUSE_RESULT', 'Сначала пройдите распределение');
    if (!player.house_confirmed_at) {
      const nowIso = ctx.clock().toISOString();
      const starterMantle = ctx.content.items.find(
        (item) => item.rarity === 'common' && item.type === 'mantle' && item.houseSlug === house.slug,
      );
      if (!starterMantle) throw badRequest('CONTENT_ERROR', 'Не найдена стартовая мантия дома');
      const broom = starterBroom(ctx.content);
      if (!broom) throw badRequest('CONTENT_ERROR', 'Не найдена стартовая метла');
      const chest = ctx.content.chestById.get(ctx.content.config.welcomeChestId);
      if (!chest) throw badRequest('CONTENT_ERROR', 'Не найден приветственный сундук');

      transaction(ctx.db, () => {
        ctx.db
          .prepare('UPDATE players SET house_confirmed_at = ?, onboarding_completed_at = ? WHERE id = ?')
          .run(nowIso, nowIso, player.id);
        grantStarterCollection(ctx.db, ctx.content, player.id, house.slug, nowIso);
        setEquipmentSlot(ctx.db, player.id, 'mantle', starterMantle.id, nowIso);
        setEquipmentSlot(ctx.db, player.id, 'broom', broom.id, nowIso);
        ctx.db
          .prepare(
            `INSERT OR IGNORE INTO player_chests (player_id, chest_id, source_key, source_label, acquired_at)
             VALUES (?, ?, 'welcome', 'Приветственный подарок', ?)`,
          )
          .run(player.id, chest.id, nowIso);
      });
    }
    return sendMe(req, reply, ctx);
  });
}

export type OnboardingStage = Stage;
export type OnboardingHouse = House;
