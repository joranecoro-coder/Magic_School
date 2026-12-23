import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ChevronRight, Gift, GraduationCap, Sparkles, Trophy } from 'lucide-react';
import type { GrantedChest } from '@shared/types';
import { api, errorMessage } from '../lib/api';
import { formatDayShort, withCount } from '../lib/format';
import { queryKeys, useInvalidate, useMe } from '../lib/queries';
import { haptic } from '../lib/telegram';
import { ChestArt, GameCrest, HouseCrest } from '../components/Art';
import { ResetCountdown } from '../components/Countdown';
import { CharacterVisual } from '../components/Character';
import { useToast } from '../components/Toast';
import { Button, ErrorState, Modal, ScreenLoader, cx, vars } from '../components/Ui';

const CHEST_ACCENTS: Record<string, string> = {
  travel: '#8FD3C0',
  forged: '#E8B45A',
  star: '#8EA4F2',
};

/** Главная «Школа»: ученик на фоне герба, ежедневный вход и задания. */
export function HomePage() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const toast = useToast();
  const invalidate = useInvalidate();
  const homeQuery = useQuery({ queryKey: queryKeys.home, queryFn: api.getHome });
  const [grantedChests, setGrantedChests] = useState<GrantedChest[] | null>(null);
  const [introClosed, setIntroClosed] = useState(false);

  const claimVisit = useMutation({
    mutationFn: api.claimDailyVisit,
    onSuccess: async (response) => {
      haptic(response.chestsGranted.length > 0 ? 'success' : 'medium');
      toast.show(`Награда за вход: +${response.pointsAwarded} очков и «${response.dailyVisit.chestName}»`, 'success');
      if (response.chestsGranted.length > 0) setGrantedChests(response.chestsGranted);
      await invalidate(queryKeys.home, queryKeys.me, queryKeys.wardrobe, queryKeys.houseCup);
    },
    onError: async (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
      await invalidate(queryKeys.home);
    },
  });

  const markIntro = useMutation({
    mutationFn: api.markVisitIntroSeen,
    onSuccess: async () => {
      setIntroClosed(true);
      await invalidate(queryKeys.home);
    },
    onError: () => {
      setIntroClosed(true);
    },
  });

  if (!me) return null;
  if (homeQuery.isPending) return <ScreenLoader label="Собираем сводку дня…" />;
  if (homeQuery.error || !homeQuery.data) {
    return <ErrorState message={homeQuery.error ? errorMessage(homeQuery.error) : 'Не удалось загрузить сводку'} onRetry={() => void homeQuery.refetch()} />;
  }

  const home = homeQuery.data;
  const visit = home.dailyVisit;
  const { house, player, config, character, equipped, starterWand } = me;
  const dustWord = player.dust === 1 ? 'пылинка' : player.dust > 1 && player.dust < 5 ? 'пылинки' : 'пыли';
  const showVisitIntro = !visit.introSeen && !introClosed;
  const closeVisitIntro = () => {
    haptic('select');
    setIntroClosed(true);
    markIntro.mutate();
  };
  const shortChestName = (chestId: string) => (chestId === 'forged' ? 'Кованый' : chestId === 'star' ? 'Звёздный' : 'Дорожный');
  const extraUnopened = Math.max(0, home.unopenedChestsCount - (home.hasWelcomeChest ? 1 : 0));

  return (
    <div className="home" style={vars({ '--house': house?.colors.primary ?? '#e8b86a', '--house-soft': house?.colors.soft ?? '#f6d9a4' })}>
      {home.unopenedChestsCount > 0 && (
        <Link to="/wardrobe?tab=chests" className="home-chest-banner" onClick={() => haptic('select')}>
          <Gift size={18} />
          <span>
            {home.hasWelcomeChest ? (
              <>
                <strong>
                  У вас приветственный сундук{extraUnopened > 0 ? ` и ещё ${withCount(extraUnopened, 'сундук', 'сундука', 'сундуков')}` : ''}!
                </strong>{' '}
                Проверьте в гардеробе
              </>
            ) : (
              <>
                <strong>У вас есть {withCount(home.unopenedChestsCount, 'сундук', 'сундука', 'сундуков')}!</strong> Проверьте в гардеробе
              </>
            )}
          </span>
          <ChevronRight size={17} />
        </Link>
      )}

      <div className="home__greeting">
        <h1 className="display">Здравствуй, {player.firstName}</h1>
        <span className="eyebrow home__date">{formatDayShort(me.gameDay)}</span>
      </div>

      <section className="home-hero">
        <div className="home-hero__stage">
          {house && (
            <div className="home-hero__hall" aria-hidden="true">
              <div className="home-hero__window">
                <span className="home-hero__window-glass" />
                <GameCrest house={house} size={166} className="home-hero__crest" />
              </div>
              <div className="home-hero__wall-plaque">
                <GameCrest house={house} size={104} className="home-hero__plaque-crest" />
              </div>
            </div>
          )}
          {character ? (
            <CharacterVisual
              character={character}
              house={house}
              equipped={equipped}
              wandColor={starterWand?.color}
              size={222}
              className="home-hero__char"
              ariaLabel={`${player.displayName} из дома ${house?.name ?? 'академии'}`}
            />
          ) : house ? (
            <GameCrest house={house} size={132} className="home-hero__char" />
          ) : (
            <HouseCrest size={132} className="home-hero__char" />
          )}
          {character && (
            <div className="home-hero__plate">
              <strong>{player.displayName}</strong>
              <span>{house ? `Дом ${house.name}` : 'Академия'}</span>
            </div>
          )}
        </div>
        <div className="home-hero__body">
          <div className="home-hero__house">
            <div className="home-hero__house-text">
              <h2>{house ? house.name : 'Академия'}</h2>
              <p className="home-hero__motto">«{house?.motto ?? config.tagline}»</p>
            </div>
            <Link to="/house" className="home-hero__link" aria-label="Кубок школы">
              <Trophy size={17} />
              <ChevronRight size={16} />
            </Link>
          </div>
          <div className="home-hero__stats">
            <span>
              <GraduationCap size={15} /> {withCount(player.practiceCount, 'задание', 'задания', 'заданий')}
            </span>
            <span>
              <Sparkles size={15} /> {player.dust} {dustWord}
            </span>
            <span>
              <Trophy size={15} /> {home.cup.playerHouseRank ? `${home.cup.playerHouseRank} место` : 'Кубок'}
            </span>
          </div>
        </div>
      </section>

      <section className={cx('home-visit', visit.claimedToday && 'is-claimed')} aria-label="Ежедневный вход">
        <div className="home-visit__head">
          <span className="eyebrow">Ежедневный вход · день {visit.streakDay} из 7</span>
          <span className="pill pill--gold">
            <Sparkles size={13} /> +{visit.points} очков
          </span>
        </div>
        <strong className="home-visit__title">
          {visit.claimedToday ? `Сегодня получено: +${visit.points} очков и «${visit.chestName}»` : `Получить +${visit.points} очков и «${visit.chestName}»`}
        </strong>
        <p className="home-visit__meta">
          Каждый день — сундук и очки: 1-й день +25, 2-й +50 … 7-й +175. На 4-й и 6-й день — «Кованый сундук», на 7-й — «Звёздный».
          На новой неделе серия начинается с +25.
        </p>
        <div className="home-visit__days" aria-label="Награды за 7 дней">
          {visit.schedule.map((entry) => (
            <span
              key={entry.day}
              className={cx('home-visit__day', entry.day === visit.streakDay && 'is-today', entry.day < visit.streakDay && 'is-done')}
              title={`День ${entry.day}: +${entry.points} очков и «${entry.chestName}»`}
            >
              <b>{entry.points}</b>
              <em>{shortChestName(entry.chestId)}</em>
            </span>
          ))}
        </div>
        {visit.claimedToday && visit.nextAvailableAt ? (
          <ResetCountdown resetAt={visit.nextAvailableAt} prefix="Следующая награда через" className="home-visit__timer" />
        ) : (
          <Button size="md" full loading={claimVisit.isPending} disabled={claimVisit.isPending} onClick={() => claimVisit.mutate()}>
            {`Получить +${visit.points} очков и сундук`}
          </Button>
        )}
      </section>

      <Link to="/story" className="home-study">
        <span className="home-study__icon">
          <GraduationCap size={24} />
        </span>
        <span className="home-study__body">
          <span className="eyebrow">Задания · 2 задания</span>
          <strong className="home-study__title">Приступить к заданиям</strong>
          <span className="home-study__meta">
            {config.studyRewardPoints} × множитель очков факультету и +{config.dailyTaskDustReward} пыли · обновление через {config.studyCooldownHours} ч
          </span>
        </span>
        <ChevronRight size={20} className="home-study__arrow" />
      </Link>

      <Modal open={showVisitIntro} onClose={closeVisitIntro} labelledBy="visit-intro-title" className="visit-intro-modal">
        <div className="visit-intro">
          <span className="eyebrow">
            <GraduationCap size={14} /> Награды за вход
          </span>
          <h2 id="visit-intro-title" className="display">Заходи каждый день!</h2>
          {home.hasWelcomeChest && (
            <div className="visit-intro__welcome">
              <Gift size={16} />
              <span>
                <b>У вас приветственный сундук!</b> Он уже ждёт тебя в гардеробе.
              </span>
            </div>
          )}
          <p className="card-text">
            Каждый день за вход ты получаешь очки факультету и сундук. Чем длиннее серия подряд, тем больше очков:
            на 4-й и 6-й день — «Кованый сундук», на 7-й — «Звёздный». Пропустишь день — серия начнётся заново,
            а новая неделя снова начинается с +25.
          </p>
          <div className="visit-intro__grid">
            {visit.schedule.map((entry) => (
              <div key={entry.day} className={cx('visit-intro__day', `visit-intro__day--${entry.chestId}`)}>
                <span>День {entry.day}</span>
                <b>+{entry.points}</b>
                <em>{shortChestName(entry.chestId)}</em>
              </div>
            ))}
          </div>
          <Button size="lg" full loading={markIntro.isPending} onClick={closeVisitIntro}>
            Понятно, начинаю
          </Button>
        </div>
      </Modal>

      <Modal open={Boolean(grantedChests?.length)} onClose={() => setGrantedChests(null)} labelledBy="home-chest-popup-title" className="home-chest-modal">
        <div className="home-chest-popup">
          <span className="eyebrow">
            <Gift size={14} /> Награда за вход
          </span>
          <h2 id="home-chest-popup-title" className="display">У вас есть сундук!</h2>
          <div className="home-chest-popup__list">
            {(grantedChests ?? []).map((chest) => (
              <div key={`${chest.chestId}-${chest.sourceLabel}`} className="home-chest-popup__row">
                <ChestArt chest={{ id: chest.chestId, accent: CHEST_ACCENTS[chest.chestId] ?? '#e8b86a' }} size={64} />
                <div>
                  <strong>{chest.name}</strong>
                  <span>{chest.sourceLabel}</span>
                </div>
              </div>
            ))}
          </div>
          <p className="card-text">Проверьте закрытые сундуки в гардеробе и заберите находку.</p>
          <Button
            size="lg"
            full
            onClick={() => {
              setGrantedChests(null);
              navigate('/wardrobe?tab=chests');
            }}
          >
            Проверить сундук
          </Button>
          <Button variant="secondary" full onClick={() => setGrantedChests(null)}>
            Позже
          </Button>
        </div>
      </Modal>
    </div>
  );
}
