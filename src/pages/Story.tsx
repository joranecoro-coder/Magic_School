import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Check, CircleAlert, FlaskConical, GraduationCap, Star } from 'lucide-react';
import type { DailyTaskView } from '@shared/types';
import { api, errorMessage } from '../lib/api';
import { formatPoints } from '../lib/format';
import { queryKeys } from '../lib/queries';
import { ResetCountdown } from '../components/Countdown';
import { Button, ErrorState, Modal, ScreenLoader, cx } from '../components/Ui';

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
  const [infoOpen, setInfoOpen] = useState(false);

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

  return (
    <div className="study-page">
      <div className="page-head study-head">
        <button
          type="button"
          className="cup-info-btn"
          aria-label="Правила заданий"
          title="Правила заданий"
          onClick={() => setInfoOpen(true)}
        >
          <CircleAlert size={19} />
        </button>
        <span className="eyebrow">
          <GraduationCap size={14} /> Задания
        </span>
        <h1 className="display">Ежедневные задания</h1>
        <p className="lead">Два задания, каждое снова открывается через {data.cooldownHours} часов.</p>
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

      <Modal open={infoOpen} onClose={() => setInfoOpen(false)} labelledBy="study-info-title">
        <div className="cup-info">
          <span className="eyebrow">
            <CircleAlert size={14} /> Правила заданий
          </span>
          <h2 id="study-info-title" className="display">Как работают задания</h2>
          <p className="card-text">
            За выполнение ты получаешь {data.basePoints} × множитель очков в рейтинг факультета и {data.dustReward} × множитель Магической пыли.
            Если верно выполнено больше половины задания, но не всё, начисляется 50% награды.
          </p>
          <ul className="cup-info__list">
            <li>Зельеварение: 10 секунд на показ рецепта и 10 секунд на сбор ингредиентов.</li>
            <li>Астрология: звёзды вспыхивают голубым — запомни порядок и повтори его.</li>
            <li>Множитель растёт от используемых метлы, артефакта и питомца (сейчас ×{formatPoints(data.multiplier)}).</li>
            <li>После прохождения задание снова откроется через {data.cooldownHours} часов.</li>
          </ul>
          <Button size="md" full onClick={() => setInfoOpen(false)}>
            Понятно
          </Button>
        </div>
      </Modal>
    </div>
  );
}
