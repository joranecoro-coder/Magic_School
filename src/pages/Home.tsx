import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, GraduationCap, Sparkles, Trophy } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { formatDayShort, withCount } from '../lib/format';
import { queryKeys, useMe } from '../lib/queries';
import { GameCrest, HouseCrest } from '../components/Art';
import { CharacterVisual } from '../components/Character';
import { ErrorState, ScreenLoader, vars } from '../components/Ui';

/** Главная «Школа»: ученик на фоне герба и вход в занятия. */
export function HomePage() {
  const { data: me } = useMe();
  const homeQuery = useQuery({ queryKey: queryKeys.home, queryFn: api.getHome });

  if (!me) return null;
  if (homeQuery.isPending) return <ScreenLoader label="Собираем сводку дня…" />;
  if (homeQuery.error || !homeQuery.data) {
    return <ErrorState message={homeQuery.error ? errorMessage(homeQuery.error) : 'Не удалось загрузить сводку'} onRetry={() => void homeQuery.refetch()} />;
  }

  const home = homeQuery.data;
  const { house, player, config, character, equipped, starterWand } = me;
  const dustWord = player.dust === 1 ? 'пылинка' : player.dust > 1 && player.dust < 5 ? 'пылинки' : 'пыли';

  return (
    <div className="home" style={vars({ '--house': house?.colors.primary ?? '#e8b86a', '--house-soft': house?.colors.soft ?? '#f6d9a4' })}>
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
              ariaLabel={`${character.name} из дома ${house?.name ?? 'академии'}`}
            />
          ) : house ? (
            <GameCrest house={house} size={132} className="home-hero__char" />
          ) : (
            <HouseCrest size={132} className="home-hero__char" />
          )}
          {character && (
            <div className="home-hero__plate">
              <strong>{character.name}</strong>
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
          <span className="eyebrow">Задания · 2 задания</span>
          <strong className="home-study__title">Приступить к заданиям</strong>
          <span className="home-study__meta">
            {config.studyRewardPoints} × множитель очков факультету и +{config.dailyTaskDustReward} пыли · обновление через {config.studyCooldownHours} ч
          </span>
        </span>
        <ChevronRight size={20} className="home-study__arrow" />
      </Link>
    </div>
  );
}
