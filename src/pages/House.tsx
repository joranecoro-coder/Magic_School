import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Crown, Info, Trophy, Users } from 'lucide-react';
import type { HouseCupRow } from '@shared/types';
import { api, errorMessage } from '../lib/api';
import { formatPoints, formatWeekRange, initials, plural, withCount } from '../lib/format';
import { queryKeys, useMe } from '../lib/queries';
import { haptic } from '../lib/telegram';
import { GameCrest } from '../components/Art';
import { Button, Card, EmptyState, ErrorState, Modal, ScreenLoader, cx, vars } from '../components/Ui';

type CupTab = 'cup' | 'rating';

export function HousePage() {
  const { data: me } = useMe();
  const cupQuery = useQuery({ queryKey: queryKeys.houseCup, queryFn: api.getHouseCup, refetchInterval: 60_000 });
  const [tab, setTab] = useState<CupTab>('cup');
  const [infoOpen, setInfoOpen] = useState(false);

  if (cupQuery.isPending) return <ScreenLoader label="Считаем очки факультетов…" />;
  if (cupQuery.error || !cupQuery.data) {
    return <ErrorState message={cupQuery.error ? errorMessage(cupQuery.error) : 'Не удалось загрузить Кубок'} onRetry={() => void cupQuery.refetch()} />;
  }

  const cup = cupQuery.data;
  const ownHouse = cup.houses.find((row) => row.isPlayerHouse);
  const maxTotal = Math.max(1, ...cup.houses.map((row) => row.totalPoints));

  return (
    <div
      className="cup-page"
      style={vars({
        '--house': ownHouse?.colors.primary ?? '#e8b86a',
        '--house-soft': ownHouse?.colors.soft ?? '#f6d9a4',
        '--house-deep': ownHouse?.colors.deep ?? '#2a2036',
      })}
    >
      <div className="page-head cup-head">
        <button
          type="button"
          className="cup-info-btn"
          aria-label="Как считается Кубок школы"
          title="Как считается Кубок школы"
          onClick={() => {
            haptic('select');
            setInfoOpen(true);
          }}
        >
          <Info size={19} />
        </button>
        <span className="eyebrow">
          <Trophy size={14} /> Неделя {formatWeekRange(cup.weekStart, cup.weekEnd)}
        </span>
        <h1 className="display">Кубок школы</h1>
        <p className="lead">Четыре факультета, один кубок. В зачёт идут все очки учеников за неделю — они суммируются.</p>
      </div>

      <div className="seg-tabs" role="tablist" aria-label="Разделы Кубка школы">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'cup'}
          className={cx('seg-tab', tab === 'cup' && 'is-active')}
          onClick={() => {
            haptic('select');
            setTab('cup');
          }}
        >
          <Trophy size={15} /> Кубок факультетов
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'rating'}
          className={cx('seg-tab', tab === 'rating' && 'is-active')}
          onClick={() => {
            haptic('select');
            setTab('rating');
          }}
        >
          <Users size={15} /> Рейтинг факультета
        </button>
      </div>

      {tab === 'cup' ? (
        <>
          <section className="cup-columns" aria-label="Столбики факультетов за неделю">
            {cup.houses.map((row) => (
              <HouseColumn key={row.slug} row={row} maxTotal={maxTotal} />
            ))}
          </section>
        </>
      ) : ownHouse ? (
        <>
          <Card className="house-rating__hero">
            <div className="house-rating__head">
              <GameCrest slug={ownHouse.slug} size={58} />
              <div className="house-rating__title">
                <span className="eyebrow">Рейтинг факультета</span>
                <strong>{ownHouse.name}</strong>
                <span>
                  {withCount(ownHouse.activeMembers, 'активный ученик', 'активных ученика', 'активных учеников')} · всего{' '}
                  {withCount(ownHouse.totalPoints, 'очко', 'очка', 'очков')}
                </span>
              </div>
            </div>
          </Card>

          <Card className="house-rating__list">
            <div className="house-rating__list-head">
              <h2>Лучшие на этой неделе</h2>
              {cup.player.weeklyRank && <span className="pill pill--accent">ты — #{cup.player.weeklyRank}</span>}
            </div>

            {ownHouse.topContributors.length === 0 ? (
              <p className="cup-row__empty">Пока никого. Стань первым, кто принесёт очки факультету, — и попади в список.</p>
            ) : (
              <ol className="rating-list">
                {ownHouse.topContributors.map((person, index) => (
                  <li
                    key={`${person.name}-${index}`}
                    className={cx('rating-row', person.isPlayer && 'is-me', index < 3 && `rating-row--top${index + 1}`)}
                  >
                    <span className="rating-row__place">{index === 0 ? <Crown size={17} /> : index + 1}</span>
                    <span className="rating-row__avatar" aria-hidden="true">
                      {initials(person.name)}
                    </span>
                    <span className="rating-row__name">
                      {person.name}
                      {person.isPlayer && <span className="pill pill--accent">ты</span>}
                    </span>
                    <span className="rating-row__score">
                      <strong>{person.points}</strong>
                      <em>{plural(person.points, 'очко', 'очка', 'очков')}</em>
                    </span>
                  </li>
                ))}
              </ol>
            )}

            {cup.player.weeklyRank && cup.player.weeklyRank > ownHouse.topContributors.length && (
              <p className="house-rating__self">
                Твоё место: <b>#{cup.player.weeklyRank}</b> · {withCount(cup.player.weeklyPoints, 'очко', 'очка', 'очков')} на этой неделе
              </p>
            )}
          </Card>

          <p className="home__note house-rating__note">
            В рейтинг попадают лучшие ученики факультета (топ-5) по очкам факультету за текущую неделю: зельеварение и
            астрология с учётом множителя образа.
          </p>
        </>
      ) : (
        <EmptyState
          icon={<Trophy size={24} />}
          title="Дом ещё не выбран"
          text="Пройди распределение, чтобы попасть в рейтинг своего факультета."
        />
      )}

      <Modal open={infoOpen} onClose={() => setInfoOpen(false)} labelledBy="cup-info-title">
        <div className="cup-info">
          <span className="eyebrow">
            <Info size={14} /> Правила Кубка
          </span>
          <h2 id="cup-info-title" className="display">
            Как считается Кубок школы
          </h2>
          <p className="card-text">{cup.rules}</p>
          <ul className="cup-info__list">
            <li>В Кубок факультетов идут все очки учеников за неделю: они суммируются, среднее не считается.</li>
            <li>Активный участник — ученик, который на этой неделе выполнил хотя бы одно задание или занятие либо получил награду за вход.</li>
            <li>Неделя — с понедельника по воскресенье по Москве.</li>
            <li>
              Зельеварение и астрология приносят 100 × множитель очков факультету и 100 × множитель Магической пыли.
              Если верно больше половины задания, но не всё — 50% награды. Надетые метла, артефакт и питомец увеличивают
              множитель до ×1.45.
            </li>
          </ul>
          <Button size="md" full onClick={() => setInfoOpen(false)}>
            Понятно
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function HouseColumn({ row, maxTotal }: { row: HouseCupRow; maxTotal: number }) {
  const isLeader = row.rank === 1 && (row.totalPoints > 0 || row.activeMembers > 0);
  const percent = Math.max(0, Math.min(100, (row.totalPoints / maxTotal) * 100));
  const fillPercent = row.totalPoints > 0 ? Math.max(percent, 4) : 0;

  return (
    <div
      className={cx('cup-column', row.isPlayerHouse && 'is-player', isLeader && 'is-leader')}
      style={vars({
        '--row': row.colors.primary,
        '--row-soft': row.colors.soft,
        '--row-deep': row.colors.deep,
      })}
    >
      <div className="cup-column__crest">
        {isLeader && (
          <span className="cup-column__crown" aria-label="Лидер недели">
            <Crown size={15} />
          </span>
        )}
        <GameCrest slug={row.slug} size={58} />
      </div>
      <strong className="cup-column__name">{row.name}</strong>
      <div className="cup-column__chart">
        <div className="cup-column__track">
          <div className="cup-column__fill" style={{ height: `${fillPercent}%` }} />
        </div>
        <span className="cup-column__score" style={{ bottom: `calc(${percent}% + 4px)` }}>
          {formatPoints(row.totalPoints)}
        </span>
      </div>
      <span className="cup-column__total">{withCount(row.activeMembers, 'ученик', 'ученика', 'учеников')}</span>
    </div>
  );
}
