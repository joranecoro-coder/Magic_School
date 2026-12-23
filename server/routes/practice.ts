import type { FastifyInstance } from 'fastify';
import type {
  DailyPracticeResponse,
  PracticeResult,
  WeeklyPracticeResponse,
} from '../../shared/types';
import {
  getPlayerById,
  grantChests,
  type AppContext,
  type PlayerRow,
} from '../context';
import { transaction, type Db } from '../db';
import { conflict } from '../errors';
import { dailyTaskReward, equippedCoefficientHundredths, personalAwardHundredths } from '../game/equipment';
import { maybeRewardReferrer } from '../game/referrals';
import {
  dailyQuizKey,
  gradePracticeQuiz,
  pickDailyQuiz,
  pickWeeklyQuiz,
  preparePracticeQuiz,
  publicDailyQuiz,
  publicWeeklyQuiz,
  weeklyQuizKey,
} from '../game/practice';
import { isNextDay, weekInfo } from '../time';
import { answersSchema, assertCompleteAnswers, parseBody, requireReady, submitAnswersSchema } from './helpers';

export interface AttemptRow {
  id: number;
  player_id: number;
  kind: 'daily' | 'weekly';
  quiz_key: string;
  game_day: string;
  week_key: string;
  score: number;
  max_score: number;
  correct_count: number;
  total_count: number;
  points_awarded: number;
  result_json: string;
  created_at: string;
}

export function getAttempt(db: Db, playerId: number, kind: 'daily' | 'weekly', quizKey: string): AttemptRow | undefined {
  return db
    .prepare('SELECT * FROM quiz_attempts WHERE player_id = ? AND kind = ? AND quiz_key = ?')
    .get(playerId, kind, quizKey) as AttemptRow | undefined;
}

function latestDailyAttempt(db: Db, playerId: number): AttemptRow | undefined {
  return db
    .prepare("SELECT * FROM quiz_attempts WHERE player_id = ? AND kind = 'daily' AND quiz_key LIKE 'daily:%' ORDER BY created_at DESC, id DESC LIMIT 1")
    .get(playerId) as AttemptRow | undefined;
}

export function countPracticesInWeek(db: Db, playerId: number, weekKey: string): number {
  const row = db
    .prepare("SELECT COUNT(*) AS count FROM quiz_attempts WHERE player_id = ? AND kind = 'daily' AND week_key = ?")
    .get(playerId, weekKey) as { count: number };
  return Number(row.count);
}

/** Сводка по практике за текущий день (для главного экрана). */
export function dailySummary(ctx: AppContext, player: PlayerRow) {
  const info = weekInfo(ctx.clock(), ctx.content.config.timezone);
  const quiz = pickDailyQuiz(ctx.content.daily, info.gameDay);
  const attempt = getAttempt(ctx.db, player.id, 'daily', dailyQuizKey(info.gameDay));
  const maxScore = ctx.content.config.dailyPoints.reduce((sum, n) => sum + n, 0);
  if (attempt) {
    return { status: 'completed' as const, title: quiz.title, score: attempt.score, maxScore, pointsAwarded: attempt.points_awarded };
  }
  return { status: 'available' as const, title: quiz.title, maxScore };
}

/** Сводка по большому практикуму текущей недели. */
export function weeklySummary(ctx: AppContext, player: PlayerRow) {
  const info = weekInfo(ctx.clock(), ctx.content.config.timezone);
  const quiz = pickWeeklyQuiz(ctx.content.weekly, info.weekKey);
  const attempt = getAttempt(ctx.db, player.id, 'weekly', weeklyQuizKey(info.weekKey));
  const practicesDone = countPracticesInWeek(ctx.db, player.id, info.weekKey);
  const practicesRequired = ctx.content.config.weeklyRequiredPractices;
  const maxScore = quiz.questions.length * ctx.content.config.weeklyPointsPerQuestion;
  if (attempt) {
    return {
      status: 'completed' as const,
      title: quiz.title,
      practicesDone,
      practicesRequired,
      score: attempt.score,
      maxScore,
      pointsAwarded: attempt.points_awarded,
    };
  }
  return {
    status: practicesDone >= practicesRequired ? ('available' as const) : ('locked' as const),
    title: quiz.title,
    practicesDone,
    practicesRequired,
    maxScore,
  };
}

export function registerPracticeRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get('/practice/daily', async (req) => {
    requireReady(req);
    const now = ctx.clock();
    const info = weekInfo(now, ctx.content.config.timezone);
    const key = dailyQuizKey(info.gameDay);
    const cooldownMs = ctx.content.config.studyCooldownHours * 60 * 60 * 1000;
    const quiz = preparePracticeQuiz(pickDailyQuiz(ctx.content.daily, info.gameDay), key);
    const attempt = getAttempt(ctx.db, req.player.id, 'daily', key);
    if (attempt) {
      const response: DailyPracticeResponse = {
        status: 'completed',
        gameDay: info.gameDay,
        nextAvailableAt: new Date(new Date(attempt.created_at).getTime() + cooldownMs).toISOString(),
        result: JSON.parse(attempt.result_json) as PracticeResult,
      };
      return response;
    }
    const latest = latestDailyAttempt(ctx.db, req.player.id);
    if (latest) {
      const availableAtMs = new Date(latest.created_at).getTime() + cooldownMs;
      if (now.getTime() < availableAtMs) {
        const response: DailyPracticeResponse = {
          status: 'completed',
          gameDay: info.gameDay,
          nextAvailableAt: new Date(availableAtMs).toISOString(),
          result: JSON.parse(latest.result_json) as PracticeResult,
        };
        return response;
      }
    }
    const response: DailyPracticeResponse = {
      status: 'available',
      gameDay: info.gameDay,
      quiz: publicDailyQuiz(quiz, ctx.content.config, key),
    };
    return response;
  });

  app.post('/practice/daily/submit', async (req) => {
    requireReady(req);
    const player = req.player;
    if (!player.house_slug) throw conflict('NO_HOUSE', 'Сначала пройдите распределение');
    const body = parseBody(submitAnswersSchema, req.body);
    const nowClock = ctx.clock();
    const cooldownMs = ctx.content.config.studyCooldownHours * 60 * 60 * 1000;
    const info = weekInfo(nowClock, ctx.content.config.timezone);
    const key = dailyQuizKey(info.gameDay);
    if (body.quizKey !== key) {
      throw conflict('DAY_CHANGED', 'День в академии сменился. Откройте новую практику.');
    }
    if (getAttempt(ctx.db, player.id, 'daily', key)) {
      throw conflict('ALREADY_DONE', 'Практика за сегодня уже выполнена');
    }
    const latestBefore = latestDailyAttempt(ctx.db, player.id);
    if (latestBefore) {
      const availableAtMs = new Date(latestBefore.created_at).getTime() + cooldownMs;
      if (nowClock.getTime() < availableAtMs) {
        throw conflict('DAILY_COOLDOWN', 'Практика ещё восстанавливается. Загляни позже.', {
          nextAvailableAt: new Date(availableAtMs).toISOString(),
        });
      }
    }
    const quiz = preparePracticeQuiz(pickDailyQuiz(ctx.content.daily, info.gameDay), key);
    assertCompleteAnswers(quiz.questions, body.answers);
    const graded = gradePracticeQuiz({
      kind: 'daily',
      quiz,
      config: ctx.content.config,
      quizKey: key,
      answers: body.answers,
      gameDay: info.gameDay,
      weekKey: info.weekKey,
    });
    const result = graded.result;
    const now = ctx.clock();
    const nowIso = now.toISOString();

    return transaction(ctx.db, () => {
      const fresh = getPlayerById(ctx.db, player.id) ?? player;
      if (getAttempt(ctx.db, fresh.id, 'daily', key)) {
        throw conflict('ALREADY_DONE', 'Практика за сегодня уже выполнена');
      }
      const latestInside = latestDailyAttempt(ctx.db, fresh.id);
      if (latestInside) {
        const availableAtMs = new Date(latestInside.created_at).getTime() + cooldownMs;
        if (ctx.clock().getTime() < availableAtMs) {
          throw conflict('DAILY_COOLDOWN', 'Практика ещё восстанавливается. Загляни позже.', {
            nextAvailableAt: new Date(availableAtMs).toISOString(),
          });
        }
      }
      const lastDay = fresh.last_practice_day;
      const streak = lastDay && isNextDay(lastDay, info.gameDay) ? fresh.streak_current + 1 : 1;
      const bestStreak = Math.max(fresh.streak_best, streak);

      // Награды за серию выдаются один раз в день достижения (source_key содержит дату).
      const streakGrants = ctx.content.config.streakRewards
        .filter((reward) => reward.day === streak)
        .map((reward) => ({
          chestId: reward.chestId,
          sourceKey: `streak:${info.gameDay}`,
          sourceLabel: `Серия из ${reward.day} дней`,
        }));
      const granted = grantChests(ctx.db, ctx.content, fresh.id, streakGrants, nowIso);
      const reward = dailyTaskReward(ctx.content, ctx.db, fresh.id);
      result.streakAfter = streak;
      result.chestsGranted = granted;
      result.coefficient = reward.coefficientHundredths / 100;
      result.pointsAwarded = reward.pointsAwarded;
      result.personalPointsAwarded = reward.pointsAwarded;
      result.dustAwarded = reward.dustAwarded;

      ctx.db
        .prepare(
          `INSERT INTO quiz_attempts
            (player_id, kind, quiz_key, game_day, week_key, answers_json, score, max_score, correct_count, total_count, points_awarded, result_json, created_at)
           VALUES (?, 'daily', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          fresh.id,
          key,
          info.gameDay,
          info.weekKey,
          JSON.stringify(body.answers),
          result.score,
          result.maxScore,
          result.correctCount,
          result.totalCount,
          result.pointsAwarded,
          JSON.stringify(result),
          nowIso,
        );

      ctx.db
        .prepare(
          `UPDATE players
             SET streak_current = ?, streak_best = ?, last_practice_day = ?, practice_count = practice_count + 1
           WHERE id = ?`,
        )
        .run(streak, bestStreak, info.gameDay, fresh.id);

      if (result.pointsAwarded > 0) {
        ctx.db
          .prepare(
            `INSERT INTO point_ledger
              (player_id, house_slug, delta, personal_delta_hundredths, reason, source_key, game_day, week_key, created_at)
             VALUES (?, ?, ?, ?, 'daily', ?, ?, ?, ?)`,
          )
          .run(
            fresh.id,
            fresh.house_slug,
            result.pointsAwarded,
            reward.personalHundredths,
            info.gameDay,
            info.gameDay,
            info.weekKey,
            nowIso,
          );
        if (result.dustAwarded && result.dustAwarded > 0) {
          ctx.db.prepare('UPDATE players SET dust = dust + ? WHERE id = ?').run(result.dustAwarded, fresh.id);
        }
        maybeRewardReferrer(ctx, fresh.id, nowIso);
      }
      return result;
    });
  });

  app.get('/practice/weekly', async (req) => {
    requireReady(req);
    const info = weekInfo(ctx.clock(), ctx.content.config.timezone);
    const key = weeklyQuizKey(info.weekKey);
    const practicesDone = countPracticesInWeek(ctx.db, req.player.id, info.weekKey);
    const practicesRequired = ctx.content.config.weeklyRequiredPractices;
    const attempt = getAttempt(ctx.db, req.player.id, 'weekly', key);
    if (attempt) {
      const response: WeeklyPracticeResponse = {
        status: 'completed',
        weekKey: info.weekKey,
        practicesDone,
        practicesRequired,
        result: JSON.parse(attempt.result_json) as PracticeResult,
      };
      return response;
    }
    if (practicesDone < practicesRequired) {
      const response: WeeklyPracticeResponse = {
        status: 'locked',
        weekKey: info.weekKey,
        practicesDone,
        practicesRequired,
      };
      return response;
    }
    const quiz = preparePracticeQuiz(pickWeeklyQuiz(ctx.content.weekly, info.weekKey), key);
    const response: WeeklyPracticeResponse = {
      status: 'available',
      weekKey: info.weekKey,
      practicesDone,
      practicesRequired,
      quiz: publicWeeklyQuiz(quiz, ctx.content.config, key),
    };
    return response;
  });

  app.post('/practice/weekly/submit', async (req) => {
    requireReady(req);
    const player = req.player;
    if (!player.house_slug) throw conflict('NO_HOUSE', 'Сначала пройдите распределение');
    const body = parseBody(submitAnswersSchema, req.body);
    const info = weekInfo(ctx.clock(), ctx.content.config.timezone);
    const key = weeklyQuizKey(info.weekKey);
    if (body.quizKey !== key) {
      throw conflict('WEEK_CHANGED', 'Неделя в академии сменилась. Откройте новый большой практикум.');
    }
    const required = ctx.content.config.weeklyRequiredPractices;
    if (countPracticesInWeek(ctx.db, player.id, info.weekKey) < required) {
      throw conflict('WEEKLY_LOCKED', `Сначала пройдите ${required} ежедневные практики на этой неделе`);
    }
    if (getAttempt(ctx.db, player.id, 'weekly', key)) {
      throw conflict('ALREADY_DONE', 'Большой практикум на этой неделе уже выполнен');
    }
    const quiz = preparePracticeQuiz(pickWeeklyQuiz(ctx.content.weekly, info.weekKey), key);
    assertCompleteAnswers(quiz.questions, body.answers);
    const graded = gradePracticeQuiz({
      kind: 'weekly',
      quiz,
      config: ctx.content.config,
      quizKey: key,
      answers: body.answers,
      gameDay: info.gameDay,
      weekKey: info.weekKey,
    });
    const result = graded.result;
    const nowIso = ctx.clock().toISOString();

    return transaction(ctx.db, () => {
      const fresh = getPlayerById(ctx.db, player.id) ?? player;
      if (getAttempt(ctx.db, fresh.id, 'weekly', key)) {
        throw conflict('ALREADY_DONE', 'Большой практикум на этой неделе уже выполнен');
      }
      if (countPracticesInWeek(ctx.db, fresh.id, info.weekKey) < required) {
        throw conflict('WEEKLY_LOCKED', `Сначала пройдите ${required} ежедневные практики на этой неделе`);
      }
      const chest = ctx.content.chestById.get(ctx.content.config.weeklyChestId)!;
      const granted = grantChests(
        ctx.db,
        ctx.content,
        fresh.id,
        [{ chestId: chest.id, sourceKey: `weekly:${info.weekKey}`, sourceLabel: 'Большой практикум' }],
        nowIso,
      );
      const coefficientHundredths = equippedCoefficientHundredths(ctx.content, ctx.db, fresh.id);
      const personalHundredths = personalAwardHundredths(result.pointsAwarded, coefficientHundredths);
      result.chestsGranted = granted;
      result.coefficient = coefficientHundredths / 100;
      result.personalPointsAwarded = personalHundredths / 100;
      ctx.db
        .prepare(
          `INSERT INTO quiz_attempts
            (player_id, kind, quiz_key, game_day, week_key, answers_json, score, max_score, correct_count, total_count, points_awarded, result_json, created_at)
           VALUES (?, 'weekly', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          fresh.id,
          key,
          info.gameDay,
          info.weekKey,
          JSON.stringify(body.answers),
          result.score,
          result.maxScore,
          result.correctCount,
          result.totalCount,
          result.pointsAwarded,
          JSON.stringify(result),
          nowIso,
        );
      if (result.pointsAwarded > 0) {
        ctx.db
          .prepare(
            `INSERT INTO point_ledger
              (player_id, house_slug, delta, personal_delta_hundredths, reason, source_key, game_day, week_key, created_at)
             VALUES (?, ?, ?, ?, 'weekly', ?, ?, ?, ?)`,
          )
          .run(
            fresh.id,
            fresh.house_slug,
            result.pointsAwarded,
            personalHundredths,
            info.weekKey,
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

export { answersSchema };
