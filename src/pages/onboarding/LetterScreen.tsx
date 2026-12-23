import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Feather } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { useInvalidate, useMe, queryKeys } from '../../lib/queries';
import { haptic } from '../../lib/telegram';
import { CastleSilhouette, PaperCraneArt, WaxSeal } from '../../components/Art';
import { Button } from '../../components/Ui';
import { useToast } from '../../components/Toast';
import { OnboardingHeader } from './Steps';

export function LetterScreen() {
  const { data: me } = useMe();
  const toast = useToast();
  const invalidate = useInvalidate();
  const [opening, setOpening] = useState(false);
  const name = me?.player.firstName ?? 'друг';
  const academy = me?.config.academyName ?? 'Академия Вересковых Башен';

  const readMutation = useMutation({
    mutationFn: api.readLetter,
    onSuccess: async () => {
      haptic('success');
      await invalidate(queryKeys.me);
    },
    onError: (error) => {
      setOpening(false);
      haptic('error');
      toast.show(errorMessage(error), 'error');
    },
  });

  const openLetter = () => {
    setOpening(true);
    haptic('medium');
    readMutation.mutate();
  };

  return (
    <div className="onboarding onboarding--letter">
      <CastleSilhouette className="letter-castle" />

      <OnboardingHeader step={1} />

      <div className="letter-hero">
        <PaperCraneArt size={128} className="letter-hero__crane" />
        <span className="eyebrow">Письмо из академии</span>
        <h1 className="display">Тебе письмо, {name}</h1>
        <p className="lead">Бумажный журавлик сел на подоконник и терпеливо ждёт, пока ты его откроешь.</p>
      </div>

      <article className="parchment">
        <WaxSeal size={58} className="parchment__seal" />
        <p className="parchment__salute">Здравствуй, {name}!</p>
        <p>
          Мы долго искали тех, кто слышит седьмой удар Великого колокола. Журавлик не ошибся: письмо дошло по адресу.
        </p>
        <p>
          <strong>{academy}</strong> открывает двери. Четыре факультета, четыре герба, семь ветров. Сначала — палочка,
          потом Компас Призвания, потом твой характер.
        </p>
        <p>
          Каждый день тебя ждут два задания — зельеварение и астрология: за них дают очки факультету и Магическую пыль.
          В сундуках ты найдёшь мётлы, артефакты и питомцев для вечной коллекции, а в конце недели факультеты сразятся
          за Кубок школы.
        </p>
        <p className="parchment__sign">
          Магистр Аурелия Вейн
          <span>ректор {academy}</span>
        </p>
      </article>

      <Button size="lg" full loading={opening} onClick={openLetter} icon={<Feather size={18} />}>
        Открыть письмо
      </Button>
      <p className="onboarding__foot">Шаг 1 из 4 · Письмо → Палочка → Распределение → Персонаж</p>
    </div>
  );
}
