import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarRange, Lock, Trophy } from 'lucide-react';
import type { PracticeResult, WeeklyPracticeResponse } from '@shared/types';
import { api, errorMessage } from '../lib/api';
import { formatWeekKey } from '../lib/format';
import { queryKeys, useInvalidate, useMe } from '../lib/queries';
import { haptic } from '../lib/telegram';
import { PracticeResultView } from '../components/PracticeResultView';
import { Quiz } from '../components/Quiz';
import { useToast } from '../components/Toast';
import { Card, Dots, ErrorState, ProgressBar, ScreenLoader, vars } from '../components/Ui';

/** Большой практикум недели: 8 вопросов по 2 очка, открывается после 3 ежедневных практик. */
export function WeeklyPage() {
  const { data: me } = useMe();
  const toast = useToast();
  const navigate = useNavigate();
  const invalidate = useInvalidate();

  const weeklyQuery = useQuery({ queryKey: queryKeys.weekly, queryFn: api.getWeekly });

  const submit = useMutation({
    mutationFn: api.submitWeekly,
    onSuccess: async (result: PracticeResult) => {
      haptic('success');
      await invalidate(queryKeys.weekly, queryKeys.me, queryKeys.home, queryKeys.houseCup, queryKeys.story, queryKeys.wardrobe);
      toast.show(`Большой практикум пройден: ${result.score} из ${result.maxScore}`, 'success');
    },
    onError: async (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
      await invalidate(queryKeys.weekly);
    },
  });

  if (weeklyQuery.isPending) return <ScreenLoader label="Открываем большой практикум…" />;
  if (weeklyQuery.error || !weeklyQuery.data) {
    return (
      <ErrorState
        message={weeklyQuery.error ? errorMessage(weeklyQuery.error) : 'Не удалось загрузить практикум'}
        onRetry={() => void weeklyQuery.refetch()}
      />
    );
  }

  const data: WeeklyPracticeResponse = weeklyQuery.data;
  const house = me?.house ?? null;
  const accent = house?.colors.primary ?? '#e8b86a';
  const weekLabel = formatWeekKey(data.weekKey);

  if (data.status === 'completed' && data.result) {
    return (
      <div style={vars({ '--accent': accent })}>
        <div className="page-head">
          <span className="eyebrow">
            <CalendarRange size={14} /> Неделя {weekLabel}
          </span>
          <h1 className="display">Большой практикум</h1>
        </div>
        <PracticeResultView result={data.result} accent={accent} houseName={house?.name} onHome={() => navigate('/')} />
        <Link to="/house" className="btn btn--secondary btn--md btn--full practice-page__after">
          <Trophy size={17} />
          <span>Как идут дела у факультетов</span>
        </Link>
      </div>
    );
  }

  if (data.status === 'locked') {
    const remaining = Math.max(0, data.practicesRequired - data.practicesDone);
    return (
      <div className="practice-page" style={vars({ '--accent': accent })}>
        <div className="page-head">
          <span className="eyebrow">
            <CalendarRange size={14} /> Неделя {weekLabel}
          </span>
          <h1 className="display">Большой практикум</h1>
          <p className="lead">Восемь вопросов посерьёзнее ежедневных, до 16 очков факультету и «Кованый сундук» в награду.</p>
        </div>

        <Card className="locked-card">
          <div className="locked-card__icon">
            <Lock size={22} />
          </div>
          <h3>Практикум ещё закрыт</h3>
          <p className="card-text">
            Он открывается после {data.practicesRequired} ежедневных практик на одной неделе. Сейчас пройдено{' '}
            {data.practicesDone} из {data.practicesRequired} — осталось {remaining}.
          </p>
          <Dots total={data.practicesRequired} done={data.practicesDone} color={accent} />
          <ProgressBar value={data.practicesDone} max={data.practicesRequired} color={accent} label="Прогресс практикума" />
          <Link to="/practice" className="btn btn--primary btn--md btn--full">
            <span>К практике дня</span>
          </Link>
          <p className="card-note">Практики засчитываются с понедельника по воскресенье. Новая неделя — новый практикум.</p>
        </Card>
      </div>
    );
  }

  if (!data.quiz) {
    return <ErrorState message="Практикум временно недоступен" onRetry={() => void weeklyQuery.refetch()} />;
  }

  const quiz = data.quiz;

  return (
    <div className="practice-page" style={vars({ '--accent': accent })}>
      <div className="page-head">
        <span className="eyebrow">
          <CalendarRange size={14} /> Неделя {weekLabel}
        </span>
        <h1 className="display">Большой практикум</h1>
        <p className="lead">{quiz.intro}</p>
      </div>

      <Card className="practice-info">
        <div className="practice-info__row">
          <strong>{quiz.title}</strong>
          <span className="pill pill--gold">до {quiz.maxScore} очков</span>
        </div>
        <div className="practice-info__points">
          <span className="point-chip">
            {quiz.questions.length} вопросов
          </span>
          <span className="point-chip">
            по <b>+{me?.config.weeklyPointsPerQuestion ?? 2}</b> за верный ответ
          </span>
          <span className="point-chip">одна попытка</span>
        </div>
        <p className="card-note">Награда за прохождение — «Кованый сундук» и место в истории факультета.</p>
      </Card>

      <Quiz
        quiz={quiz}
        accent={accent}
        submitLabel="Завершить практикум"
        submitting={submit.isPending}
        onSubmit={(answers) => submit.mutate({ quizKey: quiz.key, answers })}
      />
    </div>
  );
}
