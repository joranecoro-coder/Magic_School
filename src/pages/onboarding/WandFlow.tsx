import { useMutation, useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { queryKeys, useInvalidate, useMe } from '../../lib/queries';
import { haptic } from '../../lib/telegram';
import { WandArt } from '../../components/Art';
import { CharacterVisual } from '../../components/Character';
import { Quiz } from '../../components/Quiz';
import { ShareCardButton } from '../../components/ShareCard';
import { useToast } from '../../components/Toast';
import { Button, Card, ErrorState, ScreenLoader, vars } from '../../components/Ui';
import { Fact, OnboardingHeader, ScoreRows } from './Steps';

/**
 * Испытание палочки: тест (9 вопросов) → результат.
 * Палочка выбирается один раз: после прохождения теста результат изменить нельзя.
 */
export function WandFlow() {
  const { data: me } = useMe();
  const stage = me?.player.stage;
  const showTest = stage === 'wand_test';

  const testQuery = useQuery({
    queryKey: queryKeys.wandTest,
    queryFn: api.getWandTest,
    enabled: showTest,
    staleTime: 5 * 60_000,
  });
  const resultQuery = useQuery({
    queryKey: queryKeys.wandResult,
    queryFn: api.getWandResult,
    enabled: stage === 'wand_result',
    staleTime: 0,
  });

  if (showTest) {
    return (
      <WandTestView
        loading={testQuery.isPending}
        error={testQuery.error ? errorMessage(testQuery.error) : null}
        retry={() => void testQuery.refetch()}
        quiz={testQuery.data?.quiz}
      />
    );
  }

  if (resultQuery.isPending) return <ScreenLoader label="Палочка выбирает…" />;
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

  return <WandResultView data={resultQuery.data} />;
}

function WandTestView({
  loading,
  error,
  retry,
  quiz,
}: {
  loading: boolean;
  error: string | null;
  retry: () => void;
  quiz?: Awaited<ReturnType<typeof api.getWandTest>>['quiz'];
}) {
  const toast = useToast();
  const invalidate = useInvalidate();

  const submit = useMutation({
    mutationFn: api.submitWand,
    onSuccess: async () => {
      await invalidate(queryKeys.me, queryKeys.wandResult);
      haptic('success');
    },
    onError: (mutationError) => {
      haptic('error');
      toast.show(errorMessage(mutationError), 'error');
    },
  });

  return (
    <div className="onboarding">
      <OnboardingHeader step={2} />
      <div className="onboarding__head">
        <span className="eyebrow">Шаг 2 из 4</span>
        <h1 className="display">Испытание палочки</h1>
        <p className="lead">Отвечай честно: здесь нет правильных ответов — только твои.</p>
      </div>

      {loading && <ScreenLoader label="Готовим палочки…" />}
      {error && <ErrorState message={error} onRetry={retry} />}
      {quiz && (
        <Quiz
          quiz={quiz}
          accent="#e8b86a"
          submitLabel="Услышать палочку"
          submitting={submit.isPending}
          onSubmit={(answers) => submit.mutate(answers)}
        />
      )}
    </div>
  );
}

function WandResultView({ data }: { data: Awaited<ReturnType<typeof api.getWandResult>> }) {
  const toast = useToast();
  const invalidate = useInvalidate();
  const { data: me } = useMe();

  const confirm = useMutation({
    mutationFn: api.confirmWand,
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
    id: row.wandId,
    name: row.name,
    percent: row.percent,
    highlight: row.wandId === data.wand.id,
    color: row.wandId === data.wand.id ? data.wand.color : undefined,
  }));

  return (
    <div className="onboarding onboarding--wand-result" style={vars({ '--wand': data.wand.color, '--stage-glow': `${data.wand.color}66` })}>
      <OnboardingHeader step={2} />

      <div className="result-stage result-stage--wand">
        <div className="result-stage__halo" aria-hidden="true" />
        {me?.character ? (
          <CharacterVisual
            character={me.character}
            house={me.house}
            equipped={me.equipped}
            wandColor={data.wand.color}
            size={232}
            className="result-stage__char"
            ariaLabel={`${me.character.name} с палочкой ${data.wand.name}`}
          />
        ) : (
          <WandArt wand={data.wand} size={176} />
        )}
        <div className="result-stage__badge">
          <WandArt wand={data.wand} size={86} />
        </div>
      </div>

      <div className="onboarding__head onboarding__head--center">
        <span className="eyebrow">Палочка выбрала тебя</span>
        <h1 className="display display--center">{data.wand.name}</h1>
        <p className="lead lead--center">{data.wand.description}</p>
      </div>

      <Card className="facts-grid">
        <Fact label="Древесина" value={data.wand.wood} />
        <Fact label="Сердцевина" value={data.wand.core} />
        <Fact label="Длина" value={data.wand.length} />
        <Fact label="Свойство" value={data.wand.property} />
      </Card>

      <Card>
        <h3 className="card-title">Как палочка тебя услышала</h3>
        <ScoreRows rows={rows} />
      </Card>

      <div className="onboarding__actions">
        <ShareCardButton
          full
          size="lg"
          variant="secondary"
          label="Поделиться результатом"
          data={{
            kind: 'wand',
            wand: data.wand,
            playerName: me?.player.displayName ?? 'Ученик',
            academyName: me?.config.academyName ?? 'Академия Вересковых Башен',
            seasonName: me?.config.seasonName,
            character: me?.character ?? null,
            house: me?.house ?? null,
            equipped: me?.equipped,
            wandColor: data.wand.color,
          }}
        />
        <Button size="lg" full loading={confirm.isPending} onClick={() => confirm.mutate()} icon={<Check size={18} />}>
          Подтвердить палочку
        </Button>
      </div>
      <p className="onboarding__foot">Палочка выбирается один раз и остаётся с тобой до конца сезона — изменить её будет нельзя.</p>
    </div>
  );
}

