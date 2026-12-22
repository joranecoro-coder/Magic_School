import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, CalendarDays, CalendarRange, ChevronRight, Flame, Sparkles, Trophy } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { formatDayShort, withCount } from '../lib/format';
import { queryKeys, useMe } from '../lib/queries';
import { GameCrest, HouseCrest } from '../components/Art';
import { CharacterVisual } from '../components/Character';
import { ErrorState, ScreenLoader, cx, vars } from '../components/Ui';

/** Главная «Школа»: ученик на фоне герба, практика дня, большой практикум и сюжет. */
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
  const weekly = home.weekly;
  const weeklyMeta =
    weekly.status === 'locked'
      ? `Откроется после ${weekly.practicesRequired} практик (${weekly.practicesDone}/${weekly.practicesRequired})`
      : weekly.status === 'completed'
        ? `Пройден · ${weekly.score} из ${weekly.maxScore}`
        : `${weekly.maxScore} очков за прохождение`;
  const weeklyAction = weekly.status === 'locked' ? 'К практике' : weekly.status === 'completed' ? 'Результат' : 'Начать';
  const dailyMeta = home.daily.status === 'completed' ? `Сегодня: ${home.daily.score} из ${home.daily.maxScore}` : '3 вопроса · одна попытка';
  const storyTarget = home.story.next ? `/story/${home.story.next.id}` : '/story/ch01';
  const storyLabel = home.story.next
    ? `Сюжет · глава ${home.story.next.number}: ${home.story.next.title}`
    : home.story.completed >= home.story.total
      ? 'Сюжет · все главы прочитаны'
      : 'Сюжет · главы истории';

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
              wandColor={equipped.wand?.color ?? starterWand?.color}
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
              <Flame size={15} /> {withCount(player.streakCurrent, 'день', 'дня', 'дней')}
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

      <div className="home-actions">
        <article className={cx('home-tile', home.daily.status === 'completed' && 'is-done')}>
          <div className="home-tile__top">
            <span className="eyebrow">
              <CalendarDays size={12} /> Практика дня
            </span>
            <span className="pill pill--gold">
              {home.daily.status === 'completed' ? `${home.daily.score}/${home.daily.maxScore}` : `до ${home.daily.maxScore}`}
            </span>
          </div>
          <strong className="home-tile__title">{home.daily.title}</strong>
          <span className="home-tile__meta">
            <span>{dailyMeta}</span>
          </span>
          <Link to="/practice" className="btn btn--primary btn--md btn--full">
            <span>{home.daily.status === 'completed' ? 'Результат' : 'Начать'}</span>
          </Link>
        </article>

        <article className={cx('home-tile home-tile--weekly', weekly.status === 'locked' && 'is-locked')}>
          <div className="home-tile__top">
            <span className="eyebrow">
              <CalendarRange size={12} /> Большой практикум
            </span>
            <span className="pill pill--accent">
              {weekly.practicesDone}/{weekly.practicesRequired}
            </span>
          </div>
          <strong className="home-tile__title">{weekly.title}</strong>
          <span className="home-tile__meta">
            <span>{weeklyMeta}</span>
          </span>
          <Link to="/weekly" className="btn btn--secondary btn--md btn--full">
            <span>{weeklyAction}</span>
          </Link>
        </article>
      </div>

      <Link to={storyTarget} className="home-story-link">
        <BookOpen size={15} />
        <span>{storyLabel}</span>
        <ChevronRight size={15} />
      </Link>
    </div>
  );
}
