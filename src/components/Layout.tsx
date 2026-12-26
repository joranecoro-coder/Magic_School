import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { ChevronLeft, Compass, Gift, GraduationCap, Sparkles, Trophy, Users } from 'lucide-react';
import { initials } from '../lib/format';
import { useAppBack } from '../lib/navigation';
import { useMe } from '../lib/queries';
import { haptic, useTelegramBack } from '../lib/telegram';
import { GameCrest, HouseCrest } from './Art';
import { ErrorBoundary } from './ErrorBoundary';
import { cx, vars } from './Ui';

const TABS = [
  { to: '/', label: 'Гостиная', icon: Compass, end: true },
  { to: '/story', label: 'Задания', icon: GraduationCap, end: false },
  { to: '/house', label: 'Кубок школы', icon: Trophy, end: false },
  { to: '/wardrobe', label: 'Гардероб', icon: Sparkles, end: false },
  { to: '/friends', label: 'Друзья', icon: Users, end: false },
];

const TAB_PATHS = new Set(['/', '/story', '/house', '/wardrobe', '/friends']);

export function AppShell() {
  const { data: me } = useMe();
  const location = useLocation();
  const { goBack } = useAppBack();

  const pathname = location.pathname;
  const isRoot = pathname === '/';
  const isTab = TAB_PATHS.has(pathname);
  const isProfile = pathname === '/profile';
  const showBack = !isRoot && !isTab;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  // На главной (корне) системная кнопка «Назад» скрыта: там всегда доступны вкладки.
  useTelegramBack(showBack, () => {
    haptic('light');
    goBack();
  });

  if (!me) return null;
  const { house } = me;
  const chests = me.unopenedChestsCount;

  return (
    <div
      className="app"
      style={vars({
        '--house': house?.colors.primary ?? '#e8b86a',
        '--house-soft': house?.colors.soft ?? '#f6d9a4',
        '--house-deep': house?.colors.deep ?? '#2a2036',
      })}
    >
      <div className="app__frame">
        <header className="topbar">
          <div className="topbar__inner">
            {showBack ? (
              <button
                type="button"
                className="topbar__back"
                aria-label="Назад"
                title="Назад"
                onClick={() => {
                  haptic('light');
                  goBack();
                }}
              >
                <ChevronLeft size={22} />
              </button>
            ) : (
              <div className="topbar__crest">
                {house ? <GameCrest house={house} size={36} /> : <HouseCrest size={34} />}
              </div>
            )}
            <div className="topbar__title">
              <span className="topbar__academy">{me.config.academyName}</span>
              <span className="topbar__season">Сезон «{me.config.seasonName}»</span>
            </div>
            <NavLink to="/wardrobe?tab=chests" className="topbar__gift" aria-label={`Сундуки: ${chests}`}>
              <Gift size={19} />
              {chests > 0 && <span className="topbar__badge">{chests}</span>}
            </NavLink>
            {isProfile ? (
              <span
                className="topbar__avatar is-current"
                aria-label="Текущий профиль"
                title="Текущий профиль"
                style={vars({ '--avatar': house?.colors.primary ?? '#e8b86a', '--avatar-deep': house?.colors.deep ?? '#3b2a18' })}
              >
                {initials(me.player.displayName)}
              </span>
            ) : (
              <NavLink
                to="/profile"
                className="topbar__avatar"
                aria-label="Профиль"
                style={vars({ '--avatar': house?.colors.primary ?? '#e8b86a', '--avatar-deep': house?.colors.deep ?? '#3b2a18' })}
              >
                {initials(me.player.displayName)}
              </NavLink>
            )}
          </div>
        </header>

        <main className={cx('page', isTab && 'page--tab', isRoot && 'page--home', pathname === '/house' && 'page--cup')}>
          <ErrorBoundary key={pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>

        <nav className="tabbar" aria-label="Разделы академии">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) => cx('tab', isActive && 'is-active')}
                onClick={() => haptic('select')}
              >
                <span className="tab__icon">
                  <Icon size={21} strokeWidth={1.9} />
                  {tab.to === '/wardrobe' && chests > 0 && <span className="tab__badge">{chests}</span>}
                </span>
                <span className="tab__label">{tab.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export function PageTitle({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <div className="page-title">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}
