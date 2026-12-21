import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { errorMessage } from './lib/api';
import { useMe } from './lib/queries';
import { AppShell } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ErrorState, ScreenLoader } from './components/Ui';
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
          <Route path="profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
