import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Flame } from 'lucide-react';
import type { DailyPracticeResponse, PracticeResult } from '@shared/types';
import { api, errorMessage } from '../lib/api';
import { formatGameDay } from '../lib/format';
import { queryKeys, useInvalidate, useMe } from '../lib/queries';
import { haptic } from '../lib/telegram';
import { PracticeResultView } from '../components/PracticeResultView';
import { Quiz } from '../components/Quiz';
import { useToast } from '../components/Toast';
import { Card, ErrorState, ScreenLoader, vars } from '../components/Ui';

/** Ежедневная практика: 3 вопроса с весами 2/3/5, одна попытка в игровой день. */
export function PracticePage() {
  const { data: me } = useMe();
  const toast = useToast();
  const navigate = useNavigate();
  const invalidate = useInvalidate();

  const dailyQuery = useQuery({ queryKey: queryKeys.daily, queryFn: api.getDaily });

  const submit = useMutation({
    mutationFn: api.submitDaily,
    onSuccess: async (result: PracticeResult) => {
      haptic('success');
      await invalidate(queryKeys.daily, queryKeys.me, queryKeys.home, queryKeys.houseCup, queryKeys.story, queryKeys.wardrobe);
      toast.show(`Практика дня пройдена: ${result.score} из ${result.maxScore}`, 'success');
    },
    onError: async (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
      // Если день сменился или попытка уже была — подтягиваем актуальное состояние.
      await invalidate(queryKeys.daily);
    },
  });

  if (dailyQuery.isPending) return <ScreenLoader label="Готовим вопросы дня…" />;
  if (dailyQuery.error || !dailyQuery.data) {
    return (
      <ErrorState
        message={dailyQuery.error ? errorMessage(dailyQuery.error) : 'Не удалось загрузить практику дня'}
        onRetry={() => void dailyQuery.refetch()}
      />
    );
  }

  const data: DailyPracticeResponse = dailyQuery.data;
  const house = me?.house ?? null;
  const accent = house?.colors.primary ?? '#e8b86a';
  const dayLabel = formatGameDay(data.gameDay);

  if (data.status === 'completed' && data.result) {
    return (
      <div style={vars({ '--accent': accent })}>
        <div className="page-head">
          <span className="eyebrow">
            <CalendarDays size={14} /> {dayLabel}
          </span>
          <h1 className="display">Практика дня</h1>
        </div>
        <PracticeResultView result={data.result} accent={accent} houseName={house?.name} onHome={() => navigate('/')} />
      </div>
    );
  }

  if (!data.quiz) {
    return <ErrorState message="Практика дня временно недоступна" onRetry={() => void dailyQuery.refetch()} />;
  }

  const quiz = data.quiz;

  return (
    <div className="practice-page" style={vars({ '--accent': accent })}>
      <div className="page-head">
        <span className="eyebrow">
          <CalendarDays size={14} /> {dayLabel}
        </span>
        <h1 className="display">Практика дня</h1>
        <p className="lead">
          {quiz.intro ?? 'Три вопроса — три минуты.'} Одна попытка в день.
        </p>
      </div>

      <Card className="practice-info">
        <div className="practice-info__row">
          <strong>{quiz.title}</strong>
          <span className="pill pill--gold">до {quiz.maxScore} очков</span>
        </div>
        <div className="practice-info__points">
          <span className="point-chip">
            Награда за выполнение: <b>100 × множитель</b> очков факультету
          </span>
          <span className="point-chip">
            И фиксированно: <b>+100 пыли</b>
          </span>
        </div>
        <p className="card-note">
          <Flame size={14} />
          <span>Одна попытка в день. Множитель растёт от надетых предметов в гардеробе.</span>
        </p>
      </Card>

      <Quiz
        quiz={quiz}
        accent={accent}
        questionPoints={quiz.questionPoints}
        submitLabel="Завершить практику"
        submitting={submit.isPending}
        onSubmit={(answers) => submit.mutate({ quizKey: quiz.key, answers })}
      />
    </div>
  );
}
