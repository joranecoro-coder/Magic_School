import { useCallback, useRef } from 'react';
import { useLocation, useNavigationType, useNavigate } from 'react-router-dom';

export type TrailNavType = 'POP' | 'PUSH' | 'REPLACE';

export interface NavTrail {
  keys: string[];
  index: number;
}

/**
 * Обновляет след истории SPA по ключу location.
 * Повторный вызов с тем же ключом (StrictMode, ререндер) безопасен.
 */
export function trackLocation(trail: NavTrail, key: string, navigationType: TrailNavType): void {
  const existing = trail.keys.indexOf(key);
  if (existing !== -1) {
    trail.index = existing;
    return;
  }
  if (navigationType === 'REPLACE' && trail.index >= 0) {
    trail.keys[trail.index] = key;
    return;
  }
  if (trail.index < trail.keys.length - 1) {
    trail.keys.splice(trail.index + 1);
  }
  trail.keys.push(key);
  trail.index = trail.keys.length - 1;
}

/** Куда вернуться, если предыдущей записи в истории приложения нет (deep link). */
export function fallbackBackTarget(pathname: string): string {
  if (pathname.startsWith('/study/')) return '/story';
  if (pathname.startsWith('/story/')) return '/';
  return '/';
}

/**
 * «Назад» по истории приложения, а не вперёд по вложенным маршрутам.
 * На главной точке входа (deep link) возвращает на родительский экран,
 * чтобы кнопка «Назад» никогда не закрывала приложение и не зацикливалась.
 */
export function useAppBack() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();
  const trailRef = useRef<NavTrail>({ keys: [], index: -1 });

  trackLocation(trailRef.current, location.key, navigationType);

  const canGoBack = trailRef.current.index > 0;
  const fallback = fallbackBackTarget(location.pathname);

  const goBack = useCallback(() => {
    if (trailRef.current.index > 0) navigate(-1);
    else navigate(fallback, { replace: true });
  }, [navigate, fallback]);

  return { canGoBack, goBack };
}
