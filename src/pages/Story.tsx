import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Check, FlaskConical, Footprints, GraduationCap, Sparkles, Star } from 'lucide-react';
import type { StudySubject } from '@shared/types';
import { api, errorMessage } from '../lib/api';
import { queryKeys } from '../lib/queries';
import { ResetCountdown } from '../components/Countdown';
import { Button, Card, ErrorState, ScreenLoader, cx } from '../components/Ui';

const STUDY_ICONS: Record<StudySubject, typeof Sparkles> = {
  spells: Sparkles,
  potion: FlaskConical,
  creatures: Footprints,
  astrology: Star,
};

/** Вкладка «Обучение»: только магические занятия текущей пары. */
export function StoryPage() {
  const studyQuery = useQuery({ queryKey: queryKeys.study, queryFn: api.getStudy, refetchInterval: 60_000 });

  if (studyQuery.isPending) return <ScreenLoader label="Готовим классы…" />;
  if (studyQuery.error || !studyQuery.data) {
    return (
      <ErrorState
        message={studyQuery.error ? errorMessage(studyQuery.error) : 'Не удалось загрузить занятия'}
        onRetry={() => void studyQuery.refetch()}
      />
    );
  }

  const study = studyQuery.data;

  return (
    <div className="study-page">
      <div className="page-head">
        <span className="eyebrow">
          <GraduationCap size={14} /> Обучение
        </span>
        <h1 className="display">Магическое обучение</h1>
        <p className="lead">Четыре занятия в каждой паре: заклинания, зельеварение, следопытство и звёздная астрология. За успехи — очки дому.</p>
      </div>

      <section className="study-board" aria-label="Магические занятия">
        <div className="task-board__head">
          <h2 className="cup-section-title">Занятия</h2>
          <ResetCountdown resetAt={study.session.endsAt} className="task-board__timer" prefix="Новые через" />
        </div>

        <div className="study-list">
          {study.subjects.map((entry) => {
            const Icon = STUDY_ICONS[entry.subject];
            const completed = entry.status === 'completed';
            const taskTitle = completed ? entry.result?.title : entry.task?.title;
            return (
              <Link
                key={entry.subject}
                to={`/study/${entry.subject}`}
                className={cx('study-card', `study-card--${entry.subject}`, completed && 'is-done')}
              >
                <span className="study-card__icon">
                  <Icon size={22} />
                </span>
                <span className="study-card__body">
                  <span className="study-card__meta">{entry.title}</span>
                  <strong className="study-card__title">{taskTitle ?? entry.title}</strong>
                  <span className="study-card__hint">{entry.subtitle}</span>
                </span>
                <span className={cx('study-card__state', completed && 'is-done')}>
                  {completed ? (
                    <>
                      <Check size={15} /> {entry.result?.pointsAwarded ? `+${entry.result.pointsAwarded}` : '0'}
                    </>
                  ) : (
                    `до ${entry.maxPoints}`
                  )}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <Card className="study-board__note">
        <p className="card-text">
          Одна попытка на занятие в паре. Очки идут факультету и в зачёт Кубка Ветров. Следующая пара откроется после обновления.
        </p>
      </Card>
    </div>
  );
}
