import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Check, FlaskConical, GraduationCap, Sparkles, Star } from 'lucide-react';
import type { StudySubject } from '@shared/types';
import { api, errorMessage } from '../lib/api';
import { queryKeys } from '../lib/queries';
import { ResetCountdown } from '../components/Countdown';
import { Button, Card, ErrorState, ScreenLoader, cx } from '../components/Ui';

const STUDY_ICONS: Record<StudySubject, typeof Sparkles> = {
  spells: Sparkles,
  potion: FlaskConical,
  astrology: Star,
};

/** Вкладка «Практикум дня»: три ежедневных занятия с личным прогрессом и восстановлением. */
export function StoryPage() {
  const studyQuery = useQuery({ queryKey: queryKeys.study, queryFn: api.getStudy, refetchInterval: 60_000 });

  if (studyQuery.isPending) return <ScreenLoader label="Готовим задания…" />;
  if (studyQuery.error || !studyQuery.data) {
    return (
      <ErrorState
        message={studyQuery.error ? errorMessage(studyQuery.error) : 'Не удалось загрузить задания'}
        onRetry={() => void studyQuery.refetch()}
      />
    );
  }

  const study = studyQuery.data;

  return (
    <div className="study-page">
      <div className="page-head">
        <span className="eyebrow">
          <GraduationCap size={14} /> Практикум дня
        </span>
        <h1 className="display">Практикум дня</h1>
        <p className="lead">
          Три занятия: заклинания, зельеварение и астрология. За успех — 5 очков и +1 за каждый новый уровень; занятие
          снова откроется через {study.cooldownHours} часов.
        </p>
      </div>

      <section className="study-board" aria-label="Занятия практикума дня">
        <div className="task-board__head">
          <h2 className="cup-section-title">Занятия</h2>
        </div>

        <div className="study-list">
          {study.subjects.map((entry) => {
            const Icon = STUDY_ICONS[entry.subject];
            const cooldown = entry.status === 'cooldown';
            const taskTitle = cooldown ? entry.result?.title : entry.task?.title;
            return (
              <Link
                key={entry.subject}
                to={`/study/${entry.subject}`}
                className={cx('study-card', `study-card--${entry.subject}`, cooldown && 'is-done')}
              >
                <span className="study-card__icon">
                  <Icon size={22} />
                </span>
                <span className="study-card__body">
                  <span className="study-card__meta">
                    {entry.title} · уровень {entry.level} / {entry.maxLevel}
                  </span>
                  <strong className="study-card__title">{taskTitle ?? entry.title}</strong>
                  {cooldown && entry.nextAvailableAt ? (
                    <ResetCountdown resetAt={entry.nextAvailableAt} className="study-card__timer" prefix="Снова через" />
                  ) : (
                    <span className="study-card__hint">{entry.subtitle}</span>
                  )}
                </span>
                <span className={cx('study-card__state', cooldown && 'is-done')}>
                  {cooldown ? (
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
          Занятие восстанавливается через {study.cooldownHours} часов. Успех: +1 предмет и +1 очко к награде (до 12/12/20).
          На максимуме задания идут по максимуму. Очки — в Кубок школы.
        </p>
      </Card>
    </div>
  );
}
