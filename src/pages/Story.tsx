import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Check, FlaskConical, GraduationCap, Star } from 'lucide-react';
import type { DailyTaskView } from '@shared/types';
import { api, errorMessage } from '../lib/api';
import { formatPoints } from '../lib/format';
import { queryKeys } from '../lib/queries';
import { ResetCountdown } from '../components/Countdown';
import { Card, ErrorState, ScreenLoader, cx } from '../components/Ui';

const TASK_LINKS: Record<DailyTaskView['id'], string> = {
  potion: '/study/potion',
  astrology: '/study/astrology',
};

const TASK_ICONS: Record<DailyTaskView['id'], typeof Star> = {
  potion: FlaskConical,
  astrology: Star,
};

/** Вкладка «Задания»: два ежедневных задания с кулдауном 12 часов. */
export function StoryPage() {
  const tasksQuery = useQuery({ queryKey: queryKeys.dailyTasks, queryFn: api.getDailyTasks, refetchInterval: 60_000 });

  if (tasksQuery.isPending) return <ScreenLoader label="Готовим задания…" />;
  if (tasksQuery.error || !tasksQuery.data) {
    return (
      <ErrorState
        message={tasksQuery.error ? errorMessage(tasksQuery.error) : 'Не удалось загрузить задания'}
        onRetry={() => void tasksQuery.refetch()}
      />
    );
  }

  const data = tasksQuery.data;
  const rewardHint = `${data.basePoints} × множитель очков факультету и ${data.dustReward} × множитель Магической пыли`;

  return (
    <div className="study-page">
      <div className="page-head">
        <span className="eyebrow">
          <GraduationCap size={14} /> Задания
        </span>
        <h1 className="display">Ежедневные задания</h1>
        <p className="lead">
          Два задания, каждое снова открывается через {data.cooldownHours} часов. За выполнение — {rewardHint}.
        </p>
      </div>

      <section className="study-board" aria-label="Ежедневные задания">
        <div className="study-list">
          {data.tasks.map((task) => {
            const Icon = TASK_ICONS[task.id];
            const done = task.status === 'cooldown';
            return (
              <Link
                key={task.id}
                to={TASK_LINKS[task.id]}
                className={cx('study-card', `study-card--${task.id}`, done && 'is-done')}
              >
                <span className="study-card__icon">
                  <Icon size={22} />
                </span>
                <span className="study-card__body">
                  <span className="study-card__meta">{task.title}</span>
                  <strong className="study-card__title">{task.subtitle}</strong>
                  {done && task.nextAvailableAt ? (
                    <ResetCountdown resetAt={task.nextAvailableAt} className="study-card__timer" prefix="Снова через" />
                  ) : (
                    <span className="study-card__hint">
                      Награда: {data.basePoints} × множитель и {task.dustReward} × множитель пыли
                    </span>
                  )}
                </span>
                <span className={cx('study-card__state', done && 'is-done')}>
                  {done ? (
                    <>
                      <Check size={15} /> {task.result?.pointsAwarded ? `+${task.result.pointsAwarded}` : '0'}
                    </>
                  ) : (
                    `×${formatPoints(data.multiplier)}`
                  )}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <Card className="study-board__note">
        <p className="card-text">
          Выполнение задания приносит {data.basePoints} × твой множитель очков в рейтинг факультета и {data.dustReward} × твой множитель Магической пыли.
          Если верно выполнено больше половины задания, но не всё, начисляется 50% награды. Множитель растёт от надетых метлы, артефакта и питомца (сейчас ×{formatPoints(data.multiplier)}). После прохождения задание откроется через {data.cooldownHours} часов.
        </p>
      </Card>
    </div>
  );
}
