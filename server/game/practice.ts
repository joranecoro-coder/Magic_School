import type {
  Config,
  DailyQuizContent,
  PracticeResult,
  PublicQuiz,
  QuizFeedback,
  QuizQuestionContent,
  WeeklyQuizContent,
} from '../../shared/types';
import { cycleIndex, weeklyCycleIndex } from '../time';
import { shuffleChoiceQuestions } from './quiz-order';

export interface GradedQuiz {
  result: PracticeResult;
  quizContent: DailyQuizContent | WeeklyQuizContent;
}

export function dailyQuizKey(gameDay: string): string {
  return `daily:${gameDay}`;
}

export function weeklyQuizKey(weekKey: string): string {
  return `weekly:${weekKey}`;
}

export function pickDailyQuiz(daily: DailyQuizContent[], gameDay: string): DailyQuizContent {
  return daily[cycleIndex(gameDay, daily.length)]!;
}

export function pickWeeklyQuiz(weekly: WeeklyQuizContent[], weekKey: string): WeeklyQuizContent {
  return weekly[weeklyCycleIndex(weekKey, weekly.length)]!;
}

export function dailyMaxScore(config: Config): number {
  return config.dailyPoints.reduce((sum, points) => sum + points, 0);
}

/** Перемешивает варианты ответов для конкретного ключа задания (дня/недели). */
export function preparePracticeQuiz<T extends DailyQuizContent | WeeklyQuizContent>(quiz: T, key: string): T {
  return { ...quiz, questions: shuffleChoiceQuestions(quiz.questions, key) };
}

export function publicDailyQuiz(quiz: DailyQuizContent, config: Config, key: string): PublicQuiz & { maxScore: number; questionPoints: number[] } {
  return {
    key,
    kind: 'daily',
    title: quiz.title,
    intro: 'Три вопроса. Ошибка не отнимает очки, но правильный ответ приносит их дому.',
    questions: quiz.questions.map((q) => ({ id: q.id, topic: q.topic, prompt: q.prompt, options: q.options })),
    maxScore: dailyMaxScore(config),
    questionPoints: quiz.questions.map((_, index) => config.dailyPoints[index] ?? 0),
  };
}

export function publicWeeklyQuiz(quiz: WeeklyQuizContent, config: Config, key: string): PublicQuiz & { maxScore: number } {
  return {
    key,
    kind: 'weekly',
    title: `${quiz.title} · Большой практикум`,
    intro: 'Большой практикум недели. Одна попытка, вопросы посерьёзнее, а награда — сундук и очки дому.',
    questions: quiz.questions.map((q) => ({ id: q.id, topic: q.topic, prompt: q.prompt, options: q.options })),
    maxScore: quiz.questions.length * config.weeklyPointsPerQuestion,
  };
}

export function gradePracticeQuiz(args: {
  kind: 'daily' | 'weekly';
  quiz: DailyQuizContent | WeeklyQuizContent;
  config: Config;
  quizKey: string;
  answers: Record<string, number>;
  gameDay: string;
  weekKey: string;
}): GradedQuiz {
  const { kind, quiz, config, quizKey, answers, gameDay, weekKey } = args;
  const feedback: QuizFeedback[] = [];
  let score = 0;
  let maxScore = 0;
  let correctCount = 0;

  quiz.questions.forEach((question: QuizQuestionContent, index) => {
    const weight = kind === 'daily' ? (config.dailyPoints[index] ?? 0) : config.weeklyPointsPerQuestion;
    maxScore += weight;
    const selectedIndex = answers[question.id];
    const valid = Number.isInteger(selectedIndex) && selectedIndex >= 0 && selectedIndex < question.options.length;
    const isCorrect = valid && selectedIndex === question.correctIndex;
    if (isCorrect) {
      score += weight;
      correctCount += 1;
    }
    feedback.push({
      questionId: question.id,
      topic: question.topic,
      prompt: question.prompt,
      options: question.options,
      selectedIndex: valid ? selectedIndex : -1,
      correctIndex: question.correctIndex,
      isCorrect,
      explanation: question.explanation,
    });
  });

  return {
    quizContent: quiz,
    result: {
      kind,
      quizKey,
      title: quiz.title,
      score,
      maxScore,
      pointsAwarded: score,
      correctCount,
      totalCount: quiz.questions.length,
      feedback,
      chestsGranted: [],
      gameDay,
      weekKey,
    },
  };
}
