import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, RotateCcw } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { queryKeys, useInvalidate, useMe } from '../../lib/queries';
import { haptic } from '../../lib/telegram';
import { CompassArt, GameCrest } from '../../components/Art';
import { CharacterVisual } from '../../components/Character';
import { Quiz } from '../../components/Quiz';
import { ShareCardButton } from '../../components/ShareCard';
import { useToast } from '../../components/Toast';
import { Button, Card, ErrorState, ScreenLoader, vars } from '../../components/Ui';
import { OnboardingHeader, ScoreRows } from './Steps';

/**
 * Распределение Компасом Призвания: тест (9 вопросов) → факультет.
 * Пока факультет не подтверждён, распределение можно пройти заново.
 */
export function SortingFlow() {
  const { data: me } = useMe();
  const stage = me?.player.stage;
  const [retaking, setRetaking] = useState(false);
  const showTest = stage === 'sorting_test' || retaking;

  const testQuery = useQuery({
    queryKey: queryKeys.sortingTest,
    queryFn: api.getSortingTest,
    enabled: showTest,
    staleTime: 5 * 60_000,
  });
  const resultQuery = useQuery({
    queryKey: queryKeys.sortingResult,
    queryFn: api.getSortingResult,
    enabled: stage === 'sorting_result' && !retaking,
    staleTime: 0,
  });

  if (showTest) {
    return (
      <SortingTestView
        loading={testQuery.isPending}
        error={testQuery.error ? errorMessage(testQuery.error) : null}
        retry={() => void testQuery.refetch()}
        quiz={testQuery.data?.quiz}
        onRetakeCancel={stage === 'sorting_result' ? () => setRetaking(false) : undefined}
      />
    );
  }

  if (resultQuery.isPending) return <ScreenLoader label="Компас Призвания ищет твой факультет…" />;
  if (resultQuery.error || !resultQuery.data) {
    return (
      <div className="onboarding">
        <ErrorState
          message={resultQuery.error ? errorMessage(resultQuery.error) : 'Не удалось получить результат'}
          onRetry={() => void resultQuery.refetch()}
        />
      </div>
    );
  }

  return <SortingResultView data={resultQuery.data} onRetake={() => setRetaking(true)} />;
}

function SortingTestView({
  loading,
  error,
  retry,
  quiz,
  onRetakeCancel,
}: {
  loading: boolean;
  error: string | null;
  retry: () => void;
  quiz?: Awaited<ReturnType<typeof api.getSortingTest>>['quiz'];
  onRetakeCancel?: () => void;
}) {
  const toast = useToast();
  const invalidate = useInvalidate();

  const submit = useMutation({
    mutationFn: api.submitSorting,
    onSuccess: async () => {
      await invalidate(queryKeys.me, queryKeys.sortingResult);
      haptic('success');
    },
    onError: (mutationError) => {
      haptic('error');
      toast.show(errorMessage(mutationError), 'error');
    },
  });

  return (
    <div className="onboarding">
      <OnboardingHeader step={3} />
      <div className="onboarding__head onboarding__head--compass">
        <CompassArt size={104} className="compass-hero" />
        <span className="eyebrow">Шаг 3 из 4</span>
        <h1 className="display">Распределение</h1>
        <p className="lead">Компас Призвания слушает не слова, а выбор. Один из четырёх домов назовёт тебя своим.</p>
      </div>

      {loading && <ScreenLoader label="Компас Призвания вращается…" />}
      {error && <ErrorState message={error} onRetry={retry} />}
      {quiz && (
        <Quiz
          quiz={quiz}
          accent="#e8b86a"
          submitLabel="Узнать свой факультет"
          submitting={submit.isPending}
          onSubmit={(answers) => submit.mutate(answers)}
        />
      )}
      {onRetakeCancel && !submit.isPending && (
        <Button variant="ghost" full onClick={onRetakeCancel} icon={<RotateCcw size={16} />}>
          Вернуться к результату
        </Button>
      )}
    </div>
  );
}

function SortingResultView({
  data,
  onRetake,
}: {
  data: Awaited<ReturnType<typeof api.getSortingResult>>;
  onRetake: () => void;
}) {
  const toast = useToast();
  const invalidate = useInvalidate();
  const { data: me } = useMe();
  const { house } = data;

  const confirm = useMutation({
    mutationFn: api.confirmSorting,
    onSuccess: async () => {
      haptic('success');
      await invalidate(queryKeys.me);
    },
    onError: (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
    },
  });

  const rows = data.scores.map((row) => ({
    id: row.houseSlug,
    name: row.name,
    percent: row.percent,
    highlight: row.houseSlug === house.slug,
    color: row.houseSlug === house.slug ? house.colors.soft : row.color,
  }));

  return (
    <div
      className="onboarding onboarding--house"
      style={vars({
        '--house': house.colors.primary,
        '--house-soft': house.colors.soft,
        '--house-deep': house.colors.deep,
        '--stage-glow': `${house.colors.primary}66`,
      })}
    >
      <OnboardingHeader step={3} />

      <div className="result-stage result-stage--house">
        <div className="result-stage__halo" aria-hidden="true" />
        {me?.character && (
          <CharacterVisual
            character={me.character}
            house={house}
            equipped={me.equipped}
            size={232}
            className="result-stage__char"
            ariaLabel={`${me.character.name} в мантии дома ${house.name}`}
          />
        )}
        <div className="result-stage__badge result-stage__badge--crest">
          <GameCrest house={house} size={108} />
        </div>
      </div>

      <div className="onboarding__head onboarding__head--center">
        <span className="eyebrow">Компас Призвания указал</span>
        <h1 className="display display--center">Факультет {house.name}</h1>
        <p className="house-motto">«{house.motto}»</p>
        <p className="lead lead--center">{house.description}</p>
      </div>

      <div className="traits">
        {house.traits.map((trait) => (
          <span key={trait} className="trait">
            {trait}
          </span>
        ))}
      </div>

      <Card>
        <h3 className="card-title">Голос Компаса</h3>
        <ScoreRows rows={rows} />
      </Card>

      <Card className="house-lore">
        <div className="house-lore__facts">
          <span>Стихия: {house.element}</span>
          <span>Ветер: {house.wind}</span>
          <span>Символ: {house.symbolName}</span>
        </div>
        <p className="house-lore__shadow">Теневая сторона: {house.shadow}</p>
      </Card>

      <div className="onboarding__actions">
        {me && (
          <ShareCardButton
            full
            size="lg"
            variant="secondary"
            label="Поделиться распределением"
            data={{
              kind: 'sorting',
              house,
              playerName: me.player.displayName,
              academyName: me.config.academyName,
              seasonName: me.config.seasonName,
              character: me.character,
              equipped: me.equipped,
              wandColor: me.starterWand?.color ?? me.equipped.wand?.color,
            }}
          />
        )}
        <Button size="lg" full loading={confirm.isPending} onClick={() => confirm.mutate()} icon={<Check size={18} />}>
          Подтвердить факультет
        </Button>
        <Button variant="ghost" full disabled={confirm.isPending} onClick={onRetake} icon={<RotateCcw size={16} />}>
          Пройти распределение заново
        </Button>
      </div>
      <p className="onboarding__foot">
        Факультет остаётся с тобой до конца сезона — после подтверждения изменить его будет нельзя. Тебя ждут мантия, учебная метла и приветственный сундук.
      </p>
    </div>
  );
}
