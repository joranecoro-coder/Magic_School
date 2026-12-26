import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Feather } from 'lucide-react';
import { academyGenitiveName, letterStudyRuleText } from '@shared/rules';
import { api, errorMessage } from '../../lib/api';
import { useInvalidate, useMe, queryKeys } from '../../lib/queries';
import { haptic } from '../../lib/telegram';
import { CastleSilhouette, WaxSeal } from '../../components/Art';
import { Button, cx } from '../../components/Ui';
import { useToast } from '../../components/Toast';
import { OnboardingHeader } from './Steps';

export function LetterScreen() {
  const { data: me } = useMe();
  const toast = useToast();
  const invalidate = useInvalidate();
  const [opening, setOpening] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const name = me?.player.firstName ?? 'друг';
  const academy = me?.config.academyName ?? 'Академия Полуночного Колокола';
  const academyFrom = academyGenitiveName(academy);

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
    <div className={cx('onboarding onboarding--letter', revealed && 'is-revealed')}>
      <CastleSilhouette className="letter-castle" />

      <OnboardingHeader step={1} />

      <div className="letter-hero">
        <img src="/pets/paper-crane.webp" alt="" className="letter-hero__crane" width={96} height={96} loading="eager" />
        <span className="eyebrow">Письмо из «{academyFrom}»</span>
        <h1 className="display">Тебе письмо, {name}</h1>
      </div>

      {!revealed ? (
        <>
          <div className="letter-closed">
            <div className="letter-envelope" aria-hidden="true">
              <img src="/letter-envelope.webp" alt="" className="letter-envelope__image" width={640} height={484} loading="eager" />
            </div>
            <p className="lead lead--center">
              Письмо запечатано воском. Нажми «Открыть письмо», чтобы прочитать его.
            </p>
          </div>
          <Button
            size="lg"
            full
            onClick={() => {
              haptic('medium');
              setRevealed(true);
            }}
            icon={<Feather size={18} />}
          >
            Открыть письмо
          </Button>
        </>
      ) : (
        <>
          <article className="parchment parchment--open">
            <WaxSeal size={54} className="parchment__seal" />
            <p className="parchment__salute">Здравствуй, {name}!</p>
            <p>
              Мы долго искали тех, кто слышит седьмой удар Великого колокола. Журавлик не ошибся: письмо дошло по адресу.
            </p>
            <p>
              <strong>{academy}</strong> открывает двери. Четыре факультета, четыре герба, четыре ветра. Сначала — палочка,
              потом Компас Призвания, потом твой характер.
            </p>
            <p>
              {letterStudyRuleText()} В сундуках ты найдёшь мётлы, артефакты, питомцев и гримуары для вечной коллекции, а в
              конце недели факультеты сразятся за Кубок школы.
            </p>
            <p className="parchment__sign">
              Магистр Аурелия Вейн
              <span>ректор {academyFrom}</span>
            </p>
          </article>

          <Button size="lg" full loading={opening} onClick={openLetter} icon={<Feather size={18} />}>
            К испытанию палочки
          </Button>
        </>
      )}

      <p className="onboarding__foot">Шаг 1 из 4 · Письмо → Палочка → Распределение → Персонаж</p>
    </div>
  );
}
