import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ChevronRight, Gift, GraduationCap, Sparkles, Trophy } from 'lucide-react';
import { DAILY_VISIT_DAYS, STUDY_SUBJECTS } from '@shared/constants';
import { dailyVisitNote, studyHomeMeta } from '@shared/rules';
import type { GrantedChest } from '@shared/types';
import { api, errorMessage } from '../lib/api';
import { formatDayShort, withCount } from '../lib/format';
import { queryKeys, useInvalidate, useMe } from '../lib/queries';
import { haptic } from '../lib/telegram';
import {
  ArtifactArt,
  ChestArt,
  GameCrest,
  GrimoireArt,
  HouseCrest,
  ItemGlyph,
  PetItemArt,
  broomAssetPath,
} from '../components/Art';
import { ResetCountdown } from '../components/Countdown';
import { CharacterVisual } from '../components/Character';
import { useToast } from '../components/Toast';
import { Button, ErrorState, Modal, ScreenLoader, cx, vars } from '../components/Ui';

const CHEST_ACCENTS: Record<string, string> = {
  travel: '#8FD3C0',
  forged: '#E8B45A',
  star: '#8EA4F2',
};

/** Главная «Гостиная»: ученик в комнате, ежедневный вход и задания. */
export function HomePage() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const toast = useToast();
  const invalidate = useInvalidate();
  const homeQuery = useQuery({ queryKey: queryKeys.home, queryFn: api.getHome });
  const [grantedChests, setGrantedChests] = useState<GrantedChest[] | null>(null);
  const [claimedPoints, setClaimedPoints] = useState<number | null>(null);
  const [visitOpen, setVisitOpen] = useState(false);

  const playerId = me?.player.id ?? null;
  const visitDay = homeQuery.data?.dailyVisit.gameDay ?? null;
  const visitClaimed = homeQuery.data?.dailyVisit.claimedToday ?? true;
  const resetAt = me?.resetAt ?? null;

  // Окно награды за вход показываем один раз в игровой день — при первом входе.
  useEffect(() => {
    if (!playerId || !visitDay || visitClaimed) return;
    const key = `academy.dailyVisitShown.${playerId}.${visitDay}`;
    let alreadyShown = false;
    try {
      alreadyShown = window.localStorage.getItem(key) === '1';
    } catch {
      alreadyShown = false;
    }
    if (alreadyShown) return;
    try {
      window.localStorage.setItem(key, '1');
    } catch {
      // приватный режим — окно всё равно откроем один раз за монтирование
    }
    setVisitOpen(true);
  }, [playerId, visitDay, visitClaimed]);

  // В полночь по времени академии мягко обновляем сводку (без постоянного опроса).
  useEffect(() => {
    if (!resetAt) return;
    const resetMs = new Date(resetAt).getTime();
    if (!Number.isFinite(resetMs)) return;
    let timer = 0;
    const refreshForNewDay = () => {
      void invalidate(queryKeys.home, queryKeys.me, queryKeys.houseCup, queryKeys.dailyTasks);
    };
    const schedule = () => {
      const delay = Math.max(1000, resetMs - Date.now() + 1500);
      timer = window.setTimeout(refreshForNewDay, Math.min(delay, 2_147_483_647));
    };
    schedule();
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() >= resetMs) refreshForNewDay();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
    // invalidate стабилен внутри QueryClient; перезапускаем таймер только при смене resetAt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetAt]);

  const claimVisit = useMutation({
    mutationFn: api.claimDailyVisit,
    onSuccess: async (response) => {
      haptic(response.chestsGranted.length > 0 ? 'success' : 'medium');
      setVisitOpen(false);
      setClaimedPoints(response.pointsAwarded);
      if (response.chestsGranted.length > 0) {
        setGrantedChests(response.chestsGranted);
      } else {
        toast.show(`Награда за вход: +${response.pointsAwarded} очков и «${response.dailyVisit.chestName}»`, 'success');
      }
      await invalidate(queryKeys.home, queryKeys.me, queryKeys.wardrobe, queryKeys.houseCup);
    },
    onError: async (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
      await invalidate(queryKeys.home);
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
  const shortChestName = (chestId: string) => (chestId === 'forged' ? 'Кованый' : chestId === 'star' ? 'Звёздный' : 'Дорожный');
  const extraUnopened = Math.max(0, home.unopenedChestsCount - (home.hasWelcomeChest ? 1 : 0));
  const chestOrder = ['travel', 'forged', 'star'];
  const chestsForGuide = [...home.chests].sort((a, b) => chestOrder.indexOf(a.id) - chestOrder.indexOf(b.id));
  const showChestGuide = visit.cycle === 1 && visit.streakDay === 1;
  const chestSourceNote = (chestId: string): string => {
    const dustOffer = me.config.dustChests.find((offer) => offer.chestId === chestId);
    const starsOffer = me.config.starsChests.find((offer) => offer.chestId === chestId);
    if (chestId === 'travel') {
      return `Дни 1–3 и 5 входа${dustOffer ? ` · ${dustOffer.price} пыли` : ''}`;
    }
    if (chestId === 'forged') {
      const parts = ['Дни 4 и 6 входа'];
      if (dustOffer) {
        parts.push(`${dustOffer.price} пыли${dustOffer.cooldownHours ? ` раз в ${dustOffer.cooldownHours} ч` : ''}`);
      }
      if (starsOffer) parts.push(`${starsOffer.price} ⭐`);
      parts.push(`бесплатно за ${me.config.referral.activePerChest} активных друзей`);
      return parts.join(' · ');
    }
    if (chestId === 'star') {
      const parts = ['День 7 входа'];
      if (starsOffer) parts.push(`${starsOffer.price} ⭐`);
      return parts.join(' · ');
    }
    return '';
  };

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
        <div className="home__greeting-side">
          <span className="eyebrow home__date">{formatDayShort(me.gameDay)}</span>
          <button
            type="button"
            className={cx('home-visit-corner', !visit.claimedToday && 'is-ready')}
            aria-label={`Награды за вход: ${visit.cycle > 1 ? `круг ${visit.cycle}, ` : ''}день ${visit.streakDay} из ${DAILY_VISIT_DAYS}`}
            title={visit.cycle > 1 ? `Награды за вход · круг ${visit.cycle}` : 'Награды за вход'}
            onClick={() => {
              haptic('select');
              setVisitOpen(true);
            }}
          >
            <Gift size={15} />
            <span>{visit.streakDay}/{DAILY_VISIT_DAYS}</span>
          </button>
        </div>
      </div>

      <section className="home-hero">
        <div className="home-hero__stage">
          {house && (
            <div className="home-hero__hall" aria-hidden="true">
              <div className="home-hero__hall-wall" />
              <div className="home-hero__hall-tint" />
              <div className="home-hero__wall-plaque">
                <GameCrest house={house} size={104} className="home-hero__plaque-crest" />
              </div>
            </div>
          )}
          {character && (
            <div className="home-room-props" aria-hidden="true">
              {equipped.broom && (
                <div className="home-room-prop home-room-prop--broom">
                  {broomAssetPath(equipped.broom.id) ? (
                    <img
                      className="home-room-prop__image"
                      src={broomAssetPath(equipped.broom.id)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <ItemGlyph item={equipped.broom} className="home-room-prop__image" />
                  )}
                </div>
              )}
              {equipped.grimoire && (
                <div
                  className="home-room-prop home-room-prop--grimoire"
                  style={vars({ '--prop-color': equipped.grimoire.color ?? house?.colors.primary ?? '#e8b86a' })}
                >
                  <GrimoireArt item={equipped.grimoire} className="home-room-prop__image" />
                </div>
              )}
              {equipped.pet && (
                <div
                  className="home-room-prop home-room-prop--pet"
                  style={vars({ '--prop-color': equipped.pet.color ?? house?.colors.primary ?? '#e8b86a' })}
                >
                  <span className="home-room-prop__cushion" />
                  <PetItemArt item={equipped.pet} className="home-room-prop__pet-image" />
                </div>
              )}
              {equipped.artifact && (
                <div
                  className="home-room-prop home-room-prop--artifact"
                  style={vars({ '--prop-color': equipped.artifact.color ?? house?.colors.primary ?? '#e8b86a' })}
                >
                  <ArtifactArt item={equipped.artifact} className="home-room-prop__image" />
                </div>
              )}
            </div>
          )}
          {character ? (
            <CharacterVisual
              character={character}
              house={house}
              equipped={equipped}
              wandColor={starterWand?.color}
              wandId={starterWand?.id}
              size={222}
              showEquipment={false}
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

      <Link to="/story" className="home-study">
        <span className="home-study__icon">
          <GraduationCap size={24} />
        </span>
        <span className="home-study__body">
          <span className="eyebrow">
            Задания · {withCount(STUDY_SUBJECTS.length, 'задание', 'задания', 'заданий')}
          </span>
          <strong className="home-study__title">Приступить к заданиям</strong>
          <span className="home-study__meta">{studyHomeMeta(config)}</span>
        </span>
        <ChevronRight size={20} className="home-study__arrow" />
      </Link>

      <Modal open={visitOpen} onClose={() => setVisitOpen(false)} labelledBy="visit-intro-title" className="visit-intro-modal">
        <div className="visit-intro">
          <span className="eyebrow">
            <Gift size={14} /> Ежедневный вход · {visit.cycle > 1 ? `круг ${visit.cycle} · ` : ''}день {visit.streakDay} из {DAILY_VISIT_DAYS}
          </span>
          <h2 id="visit-intro-title" className="display">
            {visit.claimedToday ? 'Сегодня уже получено' : 'Забери награду за вход'}
          </h2>
          {home.hasWelcomeChest && (
            <div className="visit-intro__welcome">
              <Gift size={16} />
              <span>
                <b>У вас приветственный сундук!</b> Он уже ждёт тебя в гардеробе.
              </span>
            </div>
          )}
          <div className="visit-intro__grid">
            {visit.schedule.map((entry) => (
              <div
                key={entry.day}
                className={cx(
                  'visit-intro__day',
                  `visit-intro__day--${entry.chestId}`,
                  entry.day === visit.streakDay && !visit.claimedToday && 'is-today',
                  (entry.day < visit.streakDay || (entry.day === visit.streakDay && visit.claimedToday)) && 'is-done',
                )}
              >
                <span>День {entry.day}</span>
                <b>+{entry.points}</b>
                <em>{shortChestName(entry.chestId)}</em>
              </div>
            ))}
          </div>
          {visit.claimedToday ? (
            <>
              <p className="visit-intro__status">
                Сегодня: <b>+{visit.points} очков</b> и «{visit.chestName}».
              </p>
              {visit.nextAvailableAt && (
                <ResetCountdown resetAt={visit.nextAvailableAt} prefix="Следующая награда через" className="home-visit__timer" />
              )}
              <Button size="lg" full onClick={() => setVisitOpen(false)}>
                Закрыть
              </Button>
            </>
          ) : (
            <>
              <p className="visit-intro__status">
                Сегодня: <b>+{visit.points} очков</b> и «{visit.chestName}».
              </p>
              <p className="card-note visit-intro__note">{dailyVisitNote()}</p>
              <Button size="lg" full loading={claimVisit.isPending} disabled={claimVisit.isPending} onClick={() => claimVisit.mutate()}>
                Забрать +{visit.points} очков и сундук
              </Button>
            </>
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(grantedChests?.length)}
        onClose={() => {
          setGrantedChests(null);
          setClaimedPoints(null);
        }}
        labelledBy="home-chest-popup-title"
        className="home-chest-modal"
      >
        <div className="home-chest-popup">
          <span className="eyebrow">
            <Gift size={14} /> Награда за вход
          </span>
          <h2 id="home-chest-popup-title" className="display">У вас есть сундук!</h2>
          {claimedPoints !== null && (
            <p className="home-chest-popup__reward">
              +{claimedPoints} очков факультету уже начислено
            </p>
          )}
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
          {showChestGuide && chestsForGuide.length > 0 && (
            <div className="chest-guide">
              <div className="chest-guide__head">
                <strong>Какие бывают сундуки</strong>
                <span>Все находки остаются в коллекции навсегда</span>
              </div>
              <div className="chest-guide__list">
                {chestsForGuide.map((chest) => (
                  <div key={chest.id} className="chest-guide__row" style={vars({ '--chest': chest.accent })}>
                    <ChestArt chest={chest} size={46} />
                    <div className="chest-guide__body">
                      <strong>{chest.name}</strong>
                      <span>{chest.description}</span>
                      <em>{chestSourceNote(chest.id)}</em>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="card-text">Проверьте закрытые сундуки в гардеробе и заберите находку.</p>
          <Button
            size="lg"
            full
            onClick={() => {
              setGrantedChests(null);
              setClaimedPoints(null);
              navigate('/wardrobe?tab=chests');
            }}
          >
            Проверить сундук
          </Button>
          <Button
            variant="secondary"
            full
            onClick={() => {
              setGrantedChests(null);
              setClaimedPoints(null);
            }}
          >
            Позже
          </Button>
        </div>
      </Modal>
    </div>
  );
}
