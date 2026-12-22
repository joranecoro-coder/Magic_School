import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { api, errorMessage } from './lib/api';
import { useMe } from './lib/queries';
import { getStartParam } from './lib/telegram';
import { AppShell } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ErrorState, ScreenLoader } from './components/Ui';
import { FriendsPage } from './pages/Friends';
import { HomePage } from './pages/Home';
import { HousePage } from './pages/House';
import { PracticePage } from './pages/Practice';
import { ProfilePage } from './pages/Profile';
import { StoryPage } from './pages/Story';
import { StoryChapterPage } from './pages/StoryChapter';
import { StudyGamePage } from './pages/StudyGame';
import { WardrobePage } from './pages/Wardrobe';
import { WeeklyPage } from './pages/Weekly';
import { CharacterScreen } from './pages/onboarding/CharacterScreen';
import { LetterScreen } from './pages/onboarding/LetterScreen';
import { SortingFlow } from './pages/onboarding/SortingFlow';
import { WandFlow } from './pages/onboarding/WandFlow';

export function App() {
  const meQuery = useMe();
  const playerId = meQuery.data?.player.id ?? null;

  // Привязка к пригласившему: код приходит из start_param Telegram или ?ref= в демо-режиме.
  useEffect(() => {
    if (!playerId) return;
    const url = new URL(window.location.href);
    const code = (getStartParam() || url.searchParams.get('ref') || '').trim();
    if (!code) return;
    const attemptKey = `academy.referral.${playerId}.${code}`;
    try {
      if (window.sessionStorage.getItem(attemptKey)) return;
      window.sessionStorage.setItem(attemptKey, '1');
    } catch {
      // приватный режим — привязка всё равно идемпотентна на сервере
    }
    void api.bindReferral(code).catch(() => undefined);
    if (url.searchParams.has('ref')) {
      url.searchParams.delete('ref');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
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
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="practice" element={<PracticePage />} />
          <Route path="weekly" element={<WeeklyPage />} />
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
    </BrowserRouter>
  );
}
