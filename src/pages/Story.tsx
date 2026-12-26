import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Check, CircleAlert, FlaskConical, GraduationCap, Sparkles, Star } from 'lucide-react';
import { MAX_STUDY_ATTEMPTS } from '@shared/constants';
import { studyDailyBonusText, studyIntroRule, studyRewardLadder, studyTaskRuleLines } from '@shared/rules';
import type { DailyTaskView } from '@shared/types';
import { api, errorMessage } from '../lib/api';
import { formatPoints } from '../lib/format';
import { queryKeys } from '../lib/queries';
import { ResetCountdown } from '../components/Countdown';
import { Button, ErrorState, Modal, ScreenLoader, cx } from '../components/Ui';

const TASK_LINKS: Record<DailyTaskView['id'], string> = {
  potion: '/study/potion',
  astrology: '/study/astrology',
  spells: '/study/spells',
};

const TASK_ICONS: Record<DailyTaskView['id'], typeof Star> = {
  potion: FlaskConical,
  astrology: Star,
  spells: Sparkles,
};

/** Вкладка «Задания»: ежедневные задания с кулдауном 12 часов. */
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
  const rewardLadder = studyRewardLadder(data.basePoints);
  const ruleLines = studyTaskRuleLines(data.cooldownHours, data.multiplier);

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
        <p className="lead">Каждое задание снова открывается через {data.cooldownHours} часов.</p>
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
                      Попытка {task.attemptNumber} из {MAX_STUDY_ATTEMPTS} · очки за полное прохождение: {rewardLadder} ×{formatPoints(data.multiplier)}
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
        <p className="card-note study-board__bonus">
          <Sparkles size={14} /> {studyDailyBonusText()}
        </p>
      </section>

      <Modal open={infoOpen} onClose={() => setInfoOpen(false)} labelledBy="study-info-title">
        <div className="cup-info">
          <span className="eyebrow">
            <CircleAlert size={14} /> Правила заданий
          </span>
          <h2 id="study-info-title" className="display">Как работают задания</h2>
          <p className="card-text">{studyIntroRule(data.basePoints)}</p>
          <ul className="cup-info__list">
            {ruleLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <Button size="md" full onClick={() => setInfoOpen(false)}>
            Понятно
          </Button>
        </div>
      </Modal>
    </div>
  );
}
