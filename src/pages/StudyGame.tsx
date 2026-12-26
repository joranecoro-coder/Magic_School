import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Check, Clock, FlaskConical, Gift, GraduationCap, Sparkles, Star } from 'lucide-react';
import type {
  PotionTask,
  StudyIngredient,
  AstrologyTask,
  SpellsTask,
  StudySubject,
  StudySubmission,
  StudyTask,
} from '@shared/types';
import {
  MAX_STUDY_ATTEMPTS,
  SPELL_FIGURE_HEIGHT,
  SPELL_FIGURE_WIDTH,
  STUDY_SUBJECTS,
} from '@shared/constants';
import { api, errorMessage } from '../lib/api';
import { formatPoints, plural } from '../lib/format';
import { queryKeys, useInvalidate } from '../lib/queries';
import { haptic } from '../lib/telegram';
import { ResetCountdown } from '../components/Countdown';
import { CauldronArt, IngredientGlyph } from '../components/StudyArt';
import { useToast } from '../components/Toast';
import { Button, Card, ErrorState, ScreenLoader, cx, vars } from '../components/Ui';

const SUBJECT_ICONS: Record<StudySubject, typeof FlaskConical> = {
  potion: FlaskConical,
  astrology: Star,
  spells: Sparkles,
};

const SUBJECT_TINTS: Record<StudySubject, string> = {
  potion: '#7AD6C8',
  astrology: '#F6D27A',
  spells: '#B9A3FF',
};

/** Длительность анимации котла и запас, чтобы не упереться в серверный лимит во время неё. */
const STIR_ANIMATION_MS = 1400;
const STIR_SAFETY_MS = 500;

function isStudySubject(value: string | undefined): value is StudySubject {
  return value !== undefined && (STUDY_SUBJECTS as string[]).includes(value);
}

export function StudyGamePage() {
  const { subject: subjectParam } = useParams<{ subject: string }>();
  const subject = isStudySubject(subjectParam) ? subjectParam : null;
  const studyQuery = useQuery({ queryKey: queryKeys.study, queryFn: api.getStudy, staleTime: 0 });
  const invalidate = useInvalidate();
  const toast = useToast();
  const [result, setResult] = useState<Awaited<ReturnType<typeof api.submitStudy>> | null>(null);
  const [round, setRound] = useState(0);

  const subjectState = subject ? studyQuery.data?.subjects.find((entry) => entry.subject === subject) : undefined;

  const submit = useMutation({
    mutationFn: (payload: StudySubmission) => {
      if (!subject) throw new Error('Неизвестное занятие');
      return api.submitStudy(subject, payload);
    },
    onSuccess: async (response) => {
      setResult(response);
      haptic(response.pointsAwarded > 0 ? 'success' : 'warning');
      if (response.bonusChest) {
        toast.show(`Все 3 задания за день выполнены! Бонус: «${response.bonusChest.name}»`, 'success');
      }
      await invalidate(
        queryKeys.study,
        queryKeys.dailyTasks,
        queryKeys.me,
        queryKeys.home,
        queryKeys.wardrobe,
        queryKeys.houseCup,
      );
    },
    onError: async (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
      setRound((value) => value + 1);
      await invalidate(queryKeys.study);
    },
  });

  if (!subject) return <Navigate to="/story" replace />;
  if (studyQuery.isPending) return <ScreenLoader label="Готовим задание…" />;
  if (studyQuery.error || !studyQuery.data) {
    return (
      <div className="study-page">
        <ErrorState
          message={studyQuery.error ? errorMessage(studyQuery.error) : 'Не удалось открыть занятие'}
          onRetry={() => void studyQuery.refetch()}
        />
      </div>
    );
  }
  if (!subjectState) return <Navigate to="/story" replace />;

  const Icon = SUBJECT_ICONS[subject];
  const finalResult = result ?? subjectState.result ?? null;
  const task = subjectState.task;
  const nextAvailableAt = finalResult?.nextAvailableAt ?? subjectState.nextAvailableAt;
  const tint = SUBJECT_TINTS[subject];
  const submitPayload = (payload: StudySubmission) => {
    if (!submit.isPending) submit.mutate(payload);
  };
  const retryAttempt = async () => {
    const refreshed = await studyQuery.refetch();
    if (!refreshed.data) return;
    setResult(null);
    setRound((value) => value + 1);
  };

  return (
    <div className="study-game-page" style={vars({ '--subject': tint })}>
      <div className="page-head">
        <span className="eyebrow">
          <Icon size={14} /> {subjectState.title}
        </span>
        <h1 className="display">{finalResult ? finalResult.title : (task?.title ?? subjectState.title)}</h1>
        <p className="lead">{subjectState.subtitle}</p>
      </div>

      {submit.isPending ? (
        <Card className="study-stage study-stage--loading">
          <span className="spinner" aria-hidden="true" />
          <span>Считаем очки…</span>
        </Card>
      ) : finalResult ? (
        <StudyResultCard
          stateTitle={subjectState.title}
          result={finalResult}
          tint={tint}
          nextAvailableAt={nextAvailableAt}
          onRetry={retryAttempt}
        />
      ) : task ? (
        <div key={`${task.taskKey}:${round}`} className="study-game">
          {task.subject === 'potion' && <PotionGame task={task} submitting={submit.isPending} onComplete={submitPayload} />}
          {task.subject === 'astrology' && <AstrologyGame task={task} submitting={submit.isPending} onComplete={submitPayload} />}
          {task.subject === 'spells' && <SpellsGame task={task} submitting={submit.isPending} onComplete={submitPayload} />}
        </div>
      ) : (
        <ErrorState message="Задание не найдено. Попробуй открыть занятие заново." onRetry={() => void studyQuery.refetch()} />
      )}
    </div>
  );
}

function StudyResultCard({
  stateTitle,
  result,
  tint,
  nextAvailableAt,
  onRetry,
}: {
  stateTitle: string;
  result: NonNullable<Awaited<ReturnType<typeof api.submitStudy>>>;
  tint: string;
  nextAvailableAt?: string;
  onRetry: () => void;
}) {
  const success = result.pointsAwarded > 0;
  const pointsWord = plural(result.pointsAwarded, 'очко', 'очка', 'очков');
  return (
    <Card className={cx('study-result', success && 'is-success')} style={vars({ '--subject': tint })}>
      <div className="study-result__head">
        <span className="study-result__badge">{success ? <Check size={26} /> : <GraduationCap size={26} />}</span>
        <div>
          <span className="eyebrow">{stateTitle}</span>
          <strong>{result.title}</strong>
        </div>
      </div>
      <div className="study-result__score">
        <span className="study-result__big">{success ? result.pointsAwarded : 0}</span>
        <span className="study-result__max">{pointsWord} факультету</span>
      </div>
      {success ? (
        <p className="study-result__reward">
          Ты получил <b>{result.pointsAwarded} {pointsWord} факультету</b>.
        </p>
      ) : (
        <div className="pill pill--accent">
          <GraduationCap size={14} /> Не засчитано полностью
        </div>
      )}
      {success && result.attemptNumber > 1 && (
        <div className="pill pill--gold">
          <Check size={14} /> Полное прохождение · попытка {result.attemptNumber} из {MAX_STUDY_ATTEMPTS}
        </div>
      )}
      {result.bonusChest && (
        <div className="pill pill--gold">
          <Gift size={14} /> Все 3 задания за день · бонус «{result.bonusChest.name}»
        </div>
      )}
      <p className="card-text">{result.note}</p>
      <p className="card-note">
        {result.subject === 'spells'
          ? `Точность росчерка: ${result.correctCount}%`
          : `Верных шагов: ${result.correctCount} из ${result.totalCount}`}
        {result.coefficient ? ` · множитель ×${formatPoints(result.coefficient)}` : ''}.
      </p>
      {nextAvailableAt && (
        <p className="card-note">
          <ResetCountdown resetAt={nextAvailableAt} prefix="Снова через" />
        </p>
      )}
      {result.attemptsRemaining > 0 ? (
        <Button size="md" full onClick={onRetry}>
          Повторить · осталось попыток: {result.attemptsRemaining}
        </Button>
      ) : (
        <Link to="/story" className="btn btn--primary btn--md btn--full">
          <span>К заданиям</span>
        </Link>
      )}
    </Card>
  );
}

// ---------- Общий таймер мини-игр ----------

function useCountdown(seconds: number, active: boolean, onExpire: () => void): number {
  const [left, setLeft] = useState(seconds);
  const expireRef = useRef(onExpire);
  expireRef.current = onExpire;

  useEffect(() => {
    if (!active) return;
    const started = Date.now();
    setLeft(seconds);
    const id = window.setInterval(() => {
      const remaining = Math.max(0, seconds - (Date.now() - started) / 1000);
      setLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(id);
        expireRef.current();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [active, seconds]);

  return left;
}

/** Обратный отсчёт до общего дедлайна в шкале performance.now(). */
function useDeadlineCountdown(deadline: number | null, active: boolean, onExpire: () => void): number {
  const [, setTick] = useState(0);
  const expireRef = useRef(onExpire);
  expireRef.current = onExpire;
  const expiredRef = useRef(false);

  useEffect(() => {
    expiredRef.current = false;
    if (!active || deadline === null) return;
    const update = () => {
      const remaining = (deadline - performance.now()) / 1000;
      setTick((value) => (value + 1) % 1_000_000);
      if (remaining <= 0 && !expiredRef.current) {
        expiredRef.current = true;
        expireRef.current();
      }
    };
    update();
    const id = window.setInterval(update, 100);
    return () => window.clearInterval(id);
  }, [active, deadline]);

  if (deadline === null) return 0;
  return Math.max(0, (deadline - performance.now()) / 1000);
}

interface GameProps<T extends StudyTask> {
  task: T;
  submitting: boolean;
  onComplete: (payload: StudySubmission) => void;
}

function TimerPill({ left }: { left: number }) {
  return (
    <span className="pill pill--gold">
      <Clock size={13} /> {Math.ceil(left)} с
    </span>
  );
}

// ---------- 1. Зельеварение ----------

function PotionGame({ task, submitting, onComplete }: GameProps<PotionTask>) {
  const [phase, setPhase] = useState<'show' | 'brew' | 'stir'>('show');
  const [collected, setCollected] = useState<string[]>([]);
  const [stirring, setStirring] = useState(false);
  const collectedRef = useRef<string[]>([]);
  const collectionCompleteRef = useRef(false);
  const doneRef = useRef(false);
  const startedAtRef = useRef<number | null>(null);
  const startingRef = useRef(false);
  const stirringRef = useRef(false);
  const stirTimerRef = useRef<number | null>(null);
  const [starting, setStarting] = useState(false);
  const [brewDeadline, setBrewDeadline] = useState<number | null>(null);
  const [stirDeadline, setStirDeadline] = useState<number | null>(null);

  useEffect(
    () => () => {
      if (stirTimerRef.current !== null) window.clearTimeout(stirTimerRef.current);
    },
    [],
  );

  const finish = (stirred: boolean) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const elapsedMs = startedAtRef.current === null ? task.timeLimitSec * 1000 : performance.now() - startedAtRef.current;
    onComplete({ taskKey: task.taskKey, collected: collectedRef.current, stirred, elapsedMs });
  };

  const beginBrew = async () => {
    if (phase !== 'show' || startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    const requestStartedAt = performance.now();
    const timeLimitMs = task.timeLimitSec * 1000;
    let remainingMs = timeLimitMs;
    try {
      const started = await api.startStudy('potion', task.taskKey);
      remainingMs = started.remainingMs;
    } catch {
      // Если старт не дошёл, submit покажет ошибку и можно будет попробовать снова.
      remainingMs = Math.max(0, timeLimitMs - (performance.now() - requestStartedAt));
    }
    const nowPerf = performance.now();
    const elapsedMs = Math.max(0, timeLimitMs - remainingMs);
    startedAtRef.current = nowPerf - elapsedMs;
    setBrewDeadline(nowPerf + Math.max(0, task.collectSec * 1000 - elapsedMs));
    setStirDeadline(nowPerf + Math.max(0, remainingMs - STIR_ANIMATION_MS - STIR_SAFETY_MS));
    setPhase('brew');
  };

  const showLeft = useCountdown(task.showMs / 1000, phase === 'show', () => {
    void beginBrew();
  });
  const brewLeft = useDeadlineCountdown(brewDeadline, phase === 'brew' && !submitting, () => {
    if (!collectionCompleteRef.current) finish(false);
  });
  const stirLeft = useDeadlineCountdown(
    stirDeadline,
    phase === 'stir' && !submitting && !stirring,
    () => finish(false),
  );

  const tapIngredient = (ingredient: StudyIngredient) => {
    if (phase !== 'brew' || submitting || doneRef.current) return;
    if (collectedRef.current.length >= task.recipe.length) return;
    const next = [...collectedRef.current, ingredient.id];
    collectedRef.current = next;
    setCollected(next);
    haptic('select');
    if (next.length === task.recipe.length) {
      collectionCompleteRef.current = true;
      window.setTimeout(() => {
        if (!doneRef.current) setPhase('stir');
      }, 280);
    }
  };

  const stirPotion = () => {
    if (phase !== 'stir' || submitting || doneRef.current || stirringRef.current) return;
    stirringRef.current = true;
    setStirring(true);
    haptic('select');
    stirTimerRef.current = window.setTimeout(() => {
      stirTimerRef.current = null;
      haptic('success');
      finish(true);
    }, STIR_ANIMATION_MS);
  };

  if (phase === 'show') {
    return (
      <Card className="study-stage potion-stage">
        <div className="study-stage__bar">
          <TimerPill left={showLeft} />
          <span className="study-stage__hint">Запомни рецепт</span>
        </div>
        <div className="recipe-card">
          <span className="eyebrow">Рецепт</span>
          <h3>{task.recipeName}</h3>
          <p>{task.recipeDescription}</p>
          <ol className="recipe-list">
            {task.recipe.map((ingredient, index) => (
              <li key={`${ingredient.id}-${index}`} style={vars({ '--ing': ingredient.color })}>
                <span className="recipe-list__num">{index + 1}</span>
                <IngredientGlyph glyph={ingredient.glyph} color={ingredient.color} size={30} />
                <span>{ingredient.name}</span>
              </li>
            ))}
          </ol>
        </div>
        <Button
          variant="secondary"
          full
          loading={starting}
          disabled={starting}
          onClick={() => {
            void beginBrew();
          }}
        >
          Я запомнил
        </Button>
      </Card>
    );
  }

  if (phase === 'brew') {
    const lastIngredient = task.board.find((ingredient) => ingredient.id === collected[collected.length - 1]);
    return (
      <Card className="study-stage potion-stage">
        <div className="study-stage__bar">
          <TimerPill left={brewLeft} />
          <span className="study-stage__hint">
            {collected.length} из {task.recipe.length}
          </span>
        </div>
        <div className="potion-brew">
          <CauldronArt size={126} liquid={lastIngredient?.color ?? '#7AD6A4'} />
          <div className="brew-slots" aria-label="Собранные ингредиенты">
            {task.recipe.map((_, index) => {
              const chosen = task.board.find((ingredient) => ingredient.id === collected[index]);
              return (
                <span key={index} className={cx('brew-slot', chosen && 'is-filled')} style={chosen ? vars({ '--ing': chosen.color }) : undefined}>
                  {chosen ? <IngredientGlyph glyph={chosen.glyph} color={chosen.color} size={22} /> : index + 1}
                </span>
              );
            })}
          </div>
        </div>
        <p className="study-stage__hint study-stage__hint--center">Собирай ингредиенты строго по порядку рецепта.</p>
        <div className="ing-board">
          {task.board.map((ingredient) => (
            <button
              key={ingredient.id}
              type="button"
              className="ing-btn"
              style={vars({ '--ing': ingredient.color })}
              disabled={submitting}
              onClick={() => tapIngredient(ingredient)}
            >
              <IngredientGlyph glyph={ingredient.glyph} color={ingredient.color} size={32} />
              <span>{ingredient.name}</span>
            </button>
          ))}
        </div>
      </Card>
    );
  }

  const latest = task.board.find((ingredient) => ingredient.id === collected[collected.length - 1]);
  return (
    <Card className="study-stage potion-stage">
      <div className="study-stage__bar">
        <TimerPill left={stirLeft} />
        <span className="study-stage__hint">Помешай зелье</span>
      </div>
      <p className="study-stage__hint study-stage__hint--center" aria-live="polite">
        {stirring ? 'Буль-буль… зелье почти готово!' : 'Нажми кнопку — котёл сам перемешает зелье.'}
      </p>
      <div className="potion-stir">
        <div className={cx('potion-stir__cauldron', stirring && 'is-stirring')}>
          <CauldronArt size={136} liquid={latest?.color ?? '#7AD6A4'} />
        </div>
        <Button
          variant="accent"
          full
          disabled={stirring || submitting}
          icon={<FlaskConical size={18} />}
          onClick={stirPotion}
        >
          {stirring ? 'Зелье булькает…' : 'Перемешать'}
        </Button>
      </div>
    </Card>
  );
}

// ---------- 2. Астрология: запомни созвездие ----------

function AstrologyGame({ task, submitting, onComplete }: GameProps<AstrologyTask>) {
  const [phase, setPhase] = useState<'ready' | 'show' | 'play'>('ready');
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [input, setInput] = useState<string[]>([]);
  const [playDeadline, setPlayDeadline] = useState<number | null>(null);
  const inputRef = useRef<string[]>([]);
  const startedAtRef = useRef<number | null>(null);
  const doneRef = useRef(false);

  const finish = (value: string[], elapsedMs?: number) => {
    if (doneRef.current) return;
    doneRef.current = true;
    onComplete({
      taskKey: task.taskKey,
      input: value,
      elapsedMs:
        elapsedMs ??
        (startedAtRef.current === null ? task.timeLimitSec * 1000 : performance.now() - startedAtRef.current),
    });
  };

  useEffect(() => {
    if (phase !== 'show') return;
    let cancelled = false;
    let timer = 0;
    let sequenceIndex = 0;
    // Звёзды вспыхивают на 50% дольше, а пауза между вспышками тоже чуть длиннее.
    const gapMs = Math.round(task.showMsPerStar / 3);
    const revealNext = () => {
      if (cancelled) return;
      if (sequenceIndex >= task.sequence.length) {
        timer = window.setTimeout(() => {
          if (cancelled) return;
          const requestStartedAt = performance.now();
          const timeLimitMs = task.timeLimitSec * 1000;
          let remainingMs = timeLimitMs;
          void api
            .startStudy('astrology', task.taskKey)
            .then((started) => {
              remainingMs = started.remainingMs;
            })
            .catch(() => {
              remainingMs = Math.max(0, timeLimitMs - (performance.now() - requestStartedAt));
            })
            .finally(() => {
              if (cancelled) return;
              const nowPerf = performance.now();
              const elapsedMs = Math.max(0, timeLimitMs - remainingMs);
              startedAtRef.current = nowPerf - elapsedMs;
              setPlayDeadline(nowPerf + remainingMs);
              setPhase('play');
            });
        }, 500);
        return;
      }
      const starId = task.sequence[sequenceIndex]!;
      setPreviewIndex(sequenceIndex + 1);
      setHighlighted(starId);
      timer = window.setTimeout(() => {
        setHighlighted(null);
        sequenceIndex += 1;
        timer = window.setTimeout(revealNext, gapMs);
      }, task.showMsPerStar);
    };
    timer = window.setTimeout(revealNext, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [phase, task.taskKey, task.sequence, task.showMsPerStar]);

  const playLeft = useDeadlineCountdown(playDeadline, phase === 'play' && !submitting, () =>
    finish(inputRef.current, task.timeLimitSec * 1000),
  );

  const totalSteps = task.sequence.length;

  const tapStar = (starId: string) => {
    if (phase !== 'play' || submitting || doneRef.current || inputRef.current.length >= totalSteps) return;
    const next = [...inputRef.current, starId];
    inputRef.current = next;
    setInput(next);
    haptic('select');
    const expected = task.sequence[next.length - 1];
    if (starId !== expected) {
      haptic('error');
      finish(next);
    } else if (next.length === totalSteps) {
      haptic('success');
      finish(next);
    }
  };

  return (
    <Card className="study-stage astrology-stage">
      <div className="study-stage__bar">
        {phase === 'ready' ? (
          <span className="pill pill--gold">
            <Star size={13} /> {totalSteps} звёзд
          </span>
        ) : phase === 'show' ? (
          <span className="pill pill--gold">
            <Star size={13} /> Вспышка {previewIndex} из {totalSteps}
          </span>
        ) : (
          <TimerPill left={playLeft} />
        )}
        <span className="study-stage__hint">
          {phase === 'ready' ? 'Сначала осмотрись' : phase === 'show' ? 'Запомни порядок вспышек' : `Шаг ${input.length + 1} из ${totalSteps}`}
        </span>
      </div>
      <div
        className={cx('astro-sky', phase === 'show' && 'is-preview')}
        role="group"
        aria-label="Звёздное небо"
      >
        {task.stars.map((star, index) => {
          const shown = highlighted === star.id;
          const selected = input.includes(star.id);
          return (
            <button
              key={star.id}
              type="button"
              className={cx('astro-star', shown && 'is-lit', selected && 'is-selected')}
              style={{ left: `${star.x}%`, top: `${star.y}%`, width: star.size, height: star.size }}
              aria-label={`Звезда ${index + 1}`}
              disabled={phase !== 'play' || submitting}
              onClick={() => tapStar(star.id)}
            >
              <Star size={star.size} fill="currentColor" />
            </button>
          );
        })}
      </div>
      <div className="astro-sequence" aria-label="Прогресс последовательности">
        {task.sequence.map((_, index) => (
          <span
            key={index}
            className={cx(
              'astro-sequence__slot',
              phase === 'show' && index < previewIndex && 'is-revealed',
              phase === 'play' && index < input.length && 'is-filled',
            )}
          >
            <Star size={15} fill="currentColor" />
          </span>
        ))}
      </div>
      <p className="study-stage__hint study-stage__hint--center">
        {phase === 'ready'
          ? `На небе ${task.stars.length} звёзд. Нажми «Начать», чтобы увидеть последовательность.`
          : phase === 'show'
            ? 'Смотри, как звёзды вспыхивают голубым по очереди. Запомни порядок.'
            : 'Теперь нажимай звёзды в том же порядке — они загорятся золотым. Ошибка завершит попытку.'}
      </p>
      {phase === 'ready' && (
        <Button size="lg" full onClick={() => setPhase('show')} icon={<Star size={17} />}>
          Начать
        </Button>
      )}
    </Card>
  );
}

// ---------- 3. Заклятья: повтори фигуру росчерком ----------

type StrokePoint = [number, number];
const SPELL_MIN_POINT_DISTANCE = 3;

function SpellsGame({ task, submitting, onComplete }: GameProps<SpellsTask>) {
  const [phase, setPhase] = useState<'ready' | 'show' | 'trace'>('ready');
  const [stroke, setStroke] = useState<StrokePoint[]>([]);
  const [playDeadline, setPlayDeadline] = useState<number | null>(null);
  const [starting, setStarting] = useState(false);
  const strokeRef = useRef<StrokePoint[]>([]);
  const pointerIdRef = useRef<number | null>(null);
  const areaRef = useRef<SVGSVGElement | null>(null);
  const doneRef = useRef(false);
  const startingRef = useRef(false);
  const startedAtRef = useRef<number | null>(null);

  const finish = (points: StrokePoint[]) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const elapsedMs =
      startedAtRef.current === null ? task.timeLimitSec * 1000 : performance.now() - startedAtRef.current;
    onComplete({ taskKey: task.taskKey, stroke: points, elapsedMs });
  };

  const beginTrace = async () => {
    if (phase !== 'show' || startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    const requestStartedAt = performance.now();
    const timeLimitMs = task.timeLimitSec * 1000;
    let remainingMs = timeLimitMs;
    try {
      const started = await api.startStudy('spells', task.taskKey);
      remainingMs = started.remainingMs;
    } catch {
      // Если старт не дошёл, submit покажет ошибку и можно будет попробовать снова.
      remainingMs = Math.max(0, timeLimitMs - (performance.now() - requestStartedAt));
    }
    const nowPerf = performance.now();
    const elapsedMs = Math.max(0, timeLimitMs - remainingMs);
    startedAtRef.current = nowPerf - elapsedMs;
    setPlayDeadline(nowPerf + remainingMs);
    setPhase('trace');
  };

  const showLeft = useCountdown(task.showMs / 1000, phase === 'show', () => {
    void beginTrace();
  });
  const traceLeft = useDeadlineCountdown(
    playDeadline,
    phase === 'trace' && !submitting,
    () => finish(strokeRef.current),
  );

  const pointFromEvent = (event: ReactPointerEvent<SVGSVGElement>): StrokePoint => {
    const rect = areaRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return [0, 0];
    const x = ((event.clientX - rect.left) / rect.width) * SPELL_FIGURE_WIDTH;
    const y = ((event.clientY - rect.top) / rect.height) * SPELL_FIGURE_HEIGHT;
    return [
      Math.max(0, Math.min(SPELL_FIGURE_WIDTH, x)),
      Math.max(0, Math.min(SPELL_FIGURE_HEIGHT, y)),
    ];
  };

  const resetStroke = () => {
    pointerIdRef.current = null;
    strokeRef.current = [];
    setStroke([]);
  };

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (phase !== 'trace' || submitting || doneRef.current || pointerIdRef.current !== null) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Синтетические события могут не поддерживать захват указателя.
    }
    pointerIdRef.current = event.pointerId;
    const point = pointFromEvent(event);
    strokeRef.current = [point];
    setStroke([point]);
    haptic('select');
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (phase !== 'trace' || submitting || doneRef.current || pointerIdRef.current !== event.pointerId) return;
    const point = pointFromEvent(event);
    const previous = strokeRef.current[strokeRef.current.length - 1];
    if (
      previous &&
      Math.hypot(point[0] - previous[0], point[1] - previous[1]) < SPELL_MIN_POINT_DISTANCE
    ) {
      return;
    }
    const next = [...strokeRef.current, point];
    strokeRef.current = next;
    setStroke(next);
  };

  const onPointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (pointerIdRef.current !== event.pointerId) return;
    pointerIdRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Захват мог быть уже снят браузером.
    }
    if (phase !== 'trace' || doneRef.current) return;
    if (strokeRef.current.length < 2) {
      resetStroke();
      return;
    }
    haptic('select');
    finish(strokeRef.current);
  };

  const onPointerCancel = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (pointerIdRef.current === event.pointerId) resetStroke();
  };

  if (phase === 'ready') {
    return (
      <Card className="study-stage spells-stage">
        <div className="study-stage__bar">
          <span className="pill pill--gold">
            <Sparkles size={13} /> {task.figureName}
          </span>
          <span className="study-stage__hint">Одна попытка за раз</span>
        </div>
        <div className="spells-ready" aria-hidden="true">
          <span className="spells-ready__sigil">
            <Sparkles size={48} />
          </span>
        </div>
        <p className="study-stage__hint study-stage__hint--center">
          Фигура покажется один раз. Запомни её и повтори одним росчерком палочки от золотой точки.
        </p>
        <Button
          size="lg"
          full
          onClick={() => {
            haptic('select');
            setPhase('show');
          }}
          icon={<Sparkles size={17} />}
        >
          Показать фигуру
        </Button>
      </Card>
    );
  }

  if (phase === 'show') {
    return (
      <Card className="study-stage spells-stage">
        <div className="study-stage__bar">
          <TimerPill left={showLeft} />
          <span className="study-stage__hint">Запомни фигуру</span>
        </div>
        <p className="study-stage__hint study-stage__hint--center">
          Фигура «{task.figureName}» показывается один раз
        </p>
        <div className="spell-board spell-board--show" style={vars({ '--show-ms': `${task.showMs}ms` })}>
          <svg viewBox={`0 0 ${SPELL_FIGURE_WIDTH} ${SPELL_FIGURE_HEIGHT}`} aria-hidden="true">
            <path className="spell-figure__path" d={task.figurePath} pathLength={1} />
            <circle
              className="spell-start-halo"
              cx={task.figureStart[0]}
              cy={task.figureStart[1]}
              r={15}
            />
            <circle
              className="spell-start-dot"
              cx={task.figureStart[0]}
              cy={task.figureStart[1]}
              r={5.5}
            />
          </svg>
        </div>
        <p className="study-stage__hint study-stage__hint--center">
          Смотри, как палочка рисует след. Во время повтора фигуры уже не будет.
        </p>
        {starting && <span className="card-note spells-preparing">Готовим поле для росчерка…</span>}
      </Card>
    );
  }

  const trailPoints = stroke.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const lastPoint = stroke[stroke.length - 1];

  return (
    <Card className="study-stage spells-stage">
      <div className="study-stage__bar">
        <TimerPill left={traceLeft} />
        <span className="study-stage__hint">Повтори фигуру</span>
      </div>
      <p className="study-stage__hint study-stage__hint--center" aria-live="polite">
        Проведи палочкой от золотой точки по фигуре. Отпустишь палец — росчерк завершится.
      </p>
      <div className="spell-board spell-board--trace">
        <svg
          ref={areaRef}
          className="spell-canvas"
          viewBox={`0 0 ${SPELL_FIGURE_WIDTH} ${SPELL_FIGURE_HEIGHT}`}
          role="group"
          aria-label="Поле для повтора фигуры росчерком"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        >
          <circle className="spell-start-halo" cx={task.figureStart[0]} cy={task.figureStart[1]} r={15} />
          <circle className="spell-start-dot" cx={task.figureStart[0]} cy={task.figureStart[1]} r={5.5} />
          {stroke.length > 1 && <polyline className="spell-trail" points={trailPoints} />}
          {stroke.length === 1 && lastPoint && (
            <circle className="spell-trail__dot" cx={lastPoint[0]} cy={lastPoint[1]} r={5} />
          )}
        </svg>
      </div>
      <p className="study-stage__hint study-stage__hint--center">
        {stroke.length > 1 ? 'Отпусти палец, когда закончишь.' : 'Коснись золотой точки и проведи линию.'}
      </p>
    </Card>
  );
}
