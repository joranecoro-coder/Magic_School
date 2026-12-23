import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { api, errorMessage } from './lib/api';
import { useMe } from './lib/queries';
import { getStartParam } from './lib/telegram';
import { AppShell } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ErrorState, ScreenLoader } from './components/Ui';
import { CharacterScreen } from './pages/onboarding/CharacterScreen';
import { LetterScreen } from './pages/onboarding/LetterScreen';
import { SortingFlow } from './pages/onboarding/SortingFlow';
import { WandFlow } from './pages/onboarding/WandFlow';

const FriendsPage = lazy(() => import('./pages/Friends').then((module) => ({ default: module.FriendsPage })));
const HomePage = lazy(() => import('./pages/Home').then((module) => ({ default: module.HomePage })));
const HousePage = lazy(() => import('./pages/House').then((module) => ({ default: module.HousePage })));
const ProfilePage = lazy(() => import('./pages/Profile').then((module) => ({ default: module.ProfilePage })));
const StoryPage = lazy(() => import('./pages/Story').then((module) => ({ default: module.StoryPage })));
const StoryChapterPage = lazy(() => import('./pages/StoryChapter').then((module) => ({ default: module.StoryChapterPage })));
const StudyGamePage = lazy(() => import('./pages/StudyGame').then((module) => ({ default: module.StudyGamePage })));
const WardrobePage = lazy(() => import('./pages/Wardrobe').then((module) => ({ default: module.WardrobePage })));

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export function App() {
  const meQuery = useMe();
  const playerId = meQuery.data?.player.id ?? null;

  // Привязка к пригласившему: код приходит из start_param Telegram или ?ref= в демо-режиме.
  // Повторяем попытку при сетевой ошибке; ссылку из адреса убираем только после успеха.
  useEffect(() => {
    if (!playerId) return;
    const url = new URL(window.location.href);
    const code = (getStartParam() || url.searchParams.get('ref') || '').trim();
    if (!code) return;
    const attemptKey = `academy.referral.${playerId}.${code}`;
    try {
      if (window.sessionStorage.getItem(attemptKey)) {
        if (url.searchParams.has('ref')) {
          url.searchParams.delete('ref');
          window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
        }
        return;
      }
    } catch {
      // приватный режим — просто пробуем привязку
    }

    let cancelled = false;
    void (async () => {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        if (cancelled) return;
        try {
          await api.bindReferral(code);
          if (cancelled) return;
          try {
            window.sessionStorage.setItem(attemptKey, '1');
          } catch {
            // приватный режим — не критично
          }
          const current = new URL(window.location.href);
          if (current.searchParams.has('ref')) {
            current.searchParams.delete('ref');
            window.history.replaceState(null, '', `${current.pathname}${current.search}${current.hash}`);
          }
          return;
        } catch {
          if (attempt < 2) await sleep(1500 * (attempt + 1));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [playerId]);

  if (meQuery.isPending) {
    return (
      <div className="app app--boot">
        <div className="app__frame">
          <ScreenLoader label="Академия открывает двери…" />
        </div>
      </div>
    );
  }

  if (meQuery.error || !meQuery.data) {
    return (
      <div className="app app--boot">
        <div className="app__frame">
          <ErrorState
            message={meQuery.error ? errorMessage(meQuery.error) : 'Не удалось войти в академию'}
            onRetry={() => void meQuery.refetch()}
          />
        </div>
      </div>
    );
  }

  const stage = meQuery.data.player.stage;

  // Пока поступление не завершено, показываем шаги онбординга вместо основного приложения.
  if (stage !== 'ready') {
    return (
      <div className="app app--onboarding">
        <div className="app__frame">
          <ErrorBoundary key={stage}>
            {stage === 'letter' && <LetterScreen />}
            {stage === 'character' && <CharacterScreen />}
            {(stage === 'wand_test' || stage === 'wand_result') && <WandFlow />}
            {(stage === 'sorting_test' || stage === 'sorting_result') && <SortingFlow />}
          </ErrorBoundary>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <div className="app app--boot">
            <div className="app__frame">
              <ScreenLoader label="Открываем академию…" />
            </div>
          </div>
        }
      >
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route path="story" element={<StoryPage />} />
            <Route path="story/:chapterId" element={<StoryChapterPage />} />
            <Route path="study/:subject" element={<StudyGamePage />} />
            <Route path="house" element={<HousePage />} />
            <Route path="wardrobe" element={<WardrobePage />} />
            <Route path="friends" element={<FriendsPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
