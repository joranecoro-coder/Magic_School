import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Check, Clock, FlaskConical, Footprints, GraduationCap, Sparkles, Star } from 'lucide-react';
import type {
  CreatureTracksTask,
  PotionTask,
  SpellTask,
  StudyIngredient,
  StudyRune,
  AstrologyTask,
  StudySubject,
  StudySubmission,
  StudyTask,
} from '@shared/types';
import { api, errorMessage } from '../lib/api';
import { formatPoints } from '../lib/format';
import { queryKeys, useInvalidate } from '../lib/queries';
import { haptic } from '../lib/telegram';
import { CauldronArt, FootprintArt, IngredientGlyph, RuneGlyph } from '../components/StudyArt';
import { useToast } from '../components/Toast';
import { Button, Card, ErrorState, ScreenLoader, cx, vars } from '../components/Ui';

const SUBJECT_ICONS: Record<StudySubject, typeof Sparkles> = {
  spells: Sparkles,
  potion: FlaskConical,
  creatures: Footprints,
  astrology: Star,
};

const SUBJECT_TINTS: Record<StudySubject, string> = {
  spells: '#B9A8F5',
  potion: '#7AD6C8',
  creatures: '#A8C98A',
  astrology: '#F6D27A',
};

function isStudySubject(value: string | undefined): value is StudySubject {
  return value === 'spells' || value === 'potion' || value === 'creatures' || value === 'astrology';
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
      await invalidate(queryKeys.study, queryKeys.me, queryKeys.home, queryKeys.houseCup);
    },
    onError: async (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
      setRound((value) => value + 1);
      await invalidate(queryKeys.study);
    },
  });

  if (!subject) return <Navigate to="/story" replace />;
  if (studyQuery.isPending) return <ScreenLoader label="Готовим класс…" />;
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
  const tint = SUBJECT_TINTS[subject];
  const submitPayload = (payload: StudySubmission) => {
    if (!submit.isPending) submit.mutate(payload);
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
        <StudyResultCard stateTitle={subjectState.title} result={finalResult} tint={tint} />
      ) : task ? (
        <div key={`${task.taskKey}:${round}`} className="study-game">
          {task.subject === 'spells' && <SpellsGame task={task} submitting={submit.isPending} onComplete={submitPayload} />}
          {task.subject === 'potion' && <PotionGame task={task} submitting={submit.isPending} onComplete={submitPayload} />}
          {task.subject === 'creatures' && <CreatureTracksGame task={task} submitting={submit.isPending} onComplete={submitPayload} />}
          {task.subject === 'astrology' && <AstrologyGame task={task} submitting={submit.isPending} onComplete={submitPayload} />}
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
}: {
  stateTitle: string;
  result: NonNullable<Awaited<ReturnType<typeof api.submitStudy>>>;
  tint: string;
}) {
  const success = result.pointsAwarded > 0;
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
        <span className="study-result__big">{result.score}</span>
        <span className="study-result__max">из {result.maxScore}</span>
      </div>
      <div className={cx('pill', success ? 'pill--gold' : 'pill--accent')}>
        <Sparkles size={14} /> {success ? `+${result.pointsAwarded} дому` : 'Без очков в этот раз'}
      </div>
      {success && result.personalPointsAwarded !== undefined && (
        <p className="card-note">
          Тебе: +{formatPoints(result.personalPointsAwarded)} личных очков
          {result.coefficient ? ` (коэффициент ×${formatPoints(result.coefficient)})` : ''}.
        </p>
      )}
      <p className="card-text">{result.note}</p>
      {result.sequenceLength && result.nextSequenceLength && (
        <p className="card-note">
          Звёзд в этом уровне: {result.sequenceLength}. Следующее занятие начнётся с {result.nextSequenceLength}.
        </p>
      )}
      <p className="card-note">
        Верных шагов: {result.correctCount} из {result.totalCount}. Новые занятия появятся после обновления пары.
      </p>
      <Link to="/story" className="btn btn--primary btn--md btn--full">
        <span>К обучению</span>
      </Link>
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

// ---------- 1. Заклинания ----------

function SpellsGame({ task, submitting, onComplete }: GameProps<SpellTask>) {
  const [phase, setPhase] = useState<'show' | 'play'>('show');
  const [input, setInput] = useState<string[]>([]);
  const inputRef = useRef<string[]>([]);
  const doneRef = useRef(false);
  const startedAtRef = useRef<number | null>(null);

  const finish = (value: string[], elapsedMs?: number) => {
    if (doneRef.current) return;
    doneRef.current = true;
    onComplete({
      taskKey: task.taskKey,
      input: value,
      elapsedMs: elapsedMs ?? (startedAtRef.current === null ? task.timeLimitSec * 1000 : performance.now() - startedAtRef.current),
    });
  };

  const showLeft = useCountdown(task.showMs / 1000, phase === 'show', () => {
    startedAtRef.current = performance.now();
    setPhase('play');
  });
  const playLeft = useCountdown(task.timeLimitSec, phase === 'play' && !submitting, () => finish(inputRef.current, task.timeLimitSec * 1000));

  const tapRune = (rune: StudyRune) => {
    if (phase !== 'play' || submitting || doneRef.current) return;
    if (inputRef.current.length >= task.sequence.length) return;
    const next = [...inputRef.current, rune.id];
    inputRef.current = next;
    setInput(next);
    haptic('select');
    if (next.length === task.sequence.length) {
      window.setTimeout(() => finish(next), 280);
    }
  };

  if (phase === 'show') {
    return (
      <Card className="study-stage spell-stage">
        <div className="study-stage__bar">
          <TimerPill left={showLeft} />
          <span className="study-stage__hint">Запомни порядок рун</span>
        </div>
        <div className="rune-sequence" aria-label="Последовательность рун">
          {task.sequence.map((rune, index) => (
            <div key={`${rune.id}-${index}`} className="rune-tile" style={vars({ '--rune': rune.color })}>
              <RuneGlyph glyph={rune.glyph} color={rune.color} size={46} />
              <span>{index + 1}</span>
            </div>
          ))}
        </div>
      </Card>
    );
  }

  return (
    <Card className="study-stage spell-stage">
      <div className="study-stage__bar">
        <TimerPill left={playLeft} />
        <span className="study-stage__hint">
          {input.length} из {task.sequence.length}
        </span>
      </div>
      <div className="rune-slots" aria-label="Твоя последовательность">
        {task.sequence.map((_, index) => {
          const chosen = task.runes.find((rune) => rune.id === input[index]);
          return (
            <span key={index} className={cx('rune-slot', chosen && 'is-filled')} style={chosen ? vars({ '--rune': chosen.color }) : undefined}>
              {chosen ? <RuneGlyph glyph={chosen.glyph} color={chosen.color} size={26} /> : index + 1}
            </span>
          );
        })}
      </div>
      <div className="rune-pad">
        {task.runes.map((rune) => (
          <button
            key={rune.id}
            type="button"
            className="rune-btn"
            style={vars({ '--rune': rune.color })}
            disabled={submitting}
            onClick={() => tapRune(rune)}
          >
            <RuneGlyph glyph={rune.glyph} color={rune.color} size={42} />
            <span>{rune.name}</span>
          </button>
        ))}
      </div>
      <p className="study-stage__hint study-stage__hint--center">Нажимай руны в том же порядке</p>
    </Card>
  );
}

// ---------- 2. Зельеварение ----------

function PotionGame({ task, submitting, onComplete }: GameProps<PotionTask>) {
  const [phase, setPhase] = useState<'show' | 'brew' | 'stir'>('show');
  const [collected, setCollected] = useState<string[]>([]);
  const collectedRef = useRef<string[]>([]);
  const doneRef = useRef(false);
  const startedAtRef = useRef<number | null>(null);

  const finish = (stirred: boolean) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const elapsedMs = startedAtRef.current === null ? (task.collectSec + task.stirSec) * 1000 : performance.now() - startedAtRef.current;
    onComplete({ taskKey: task.taskKey, collected: collectedRef.current, stirred, elapsedMs });
  };

  const showLeft = useCountdown(task.showMs / 1000, phase === 'show', () => setPhase('brew'));
  const brewLeft = useCountdown(task.collectSec, phase === 'brew' && !submitting, () => finish(false));
  const stirLeft = useCountdown(task.stirSec, phase === 'stir' && !submitting, () => finish(false));

  const tapIngredient = (ingredient: StudyIngredient) => {
    if (phase !== 'brew' || submitting || doneRef.current) return;
    if (collectedRef.current.includes(ingredient.id) || collectedRef.current.length >= task.recipe.length) return;
    const next = [...collectedRef.current, ingredient.id];
    collectedRef.current = next;
    setCollected(next);
    haptic('select');
    if (next.length === task.recipe.length) {
      window.setTimeout(() => {
        if (!doneRef.current) setPhase('stir');
      }, 280);
    }
  };

  // Помешивание: накапливаем угол поворота пальца/мыши по часовой стрелке вокруг котла.
  const stirRef = useRef<HTMLDivElement>(null);
  const stirAngleRef = useRef<number | null>(null);
  const stirProgressRef = useRef(0);
  const [progress, setProgress] = useState(0);

  const angleAt = (clientX: number, clientY: number): number => {
    const element = stirRef.current;
    if (!element) return 0;
    const rect = element.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const onStirDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== 'stir' || submitting || doneRef.current) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Синтетические события могут не поддерживать захват указателя.
    }
    stirAngleRef.current = angleAt(event.clientX, event.clientY);
  };

  const onStirMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== 'stir' || stirAngleRef.current === null || doneRef.current) return;
    const nextAngle = angleAt(event.clientX, event.clientY);
    let delta = nextAngle - stirAngleRef.current;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    stirAngleRef.current = nextAngle;
    if (delta > 0) {
      stirProgressRef.current = Math.min(360, stirProgressRef.current + delta);
      setProgress(stirProgressRef.current);
      if (stirProgressRef.current >= 360) {
        stirAngleRef.current = null;
        haptic('success');
        window.setTimeout(() => finish(true), 240);
      }
    }
  };

  const onStirEnd = () => {
    stirAngleRef.current = null;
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
              <li key={ingredient.id} style={vars({ '--ing': ingredient.color })}>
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
          onClick={() => {
            startedAtRef.current = performance.now();
            setPhase('brew');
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
        <div className="ing-board">
          {task.board.map((ingredient) => {
            const used = collected.includes(ingredient.id);
            return (
              <button
                key={ingredient.id}
                type="button"
                className={cx('ing-btn', used && 'is-used')}
                style={vars({ '--ing': ingredient.color })}
                disabled={used || submitting}
                onClick={() => tapIngredient(ingredient)}
              >
                <IngredientGlyph glyph={ingredient.glyph} color={ingredient.color} size={32} />
                <span>{ingredient.name}</span>
              </button>
            );
          })}
        </div>
      </Card>
    );
  }

  const latest = task.board.find((ingredient) => ingredient.id === collected[collected.length - 1]);
  const circumference = 2 * Math.PI * 88;
  return (
    <Card className="study-stage potion-stage">
      <div className="study-stage__bar">
        <TimerPill left={stirLeft} />
        <span className="study-stage__hint">Помешай зелье</span>
      </div>
      <p className="study-stage__hint study-stage__hint--center">Проведи пальцем полный круг по часовой стрелке вокруг котла</p>
      <div
        ref={stirRef}
        className="stir-zone"
        style={vars({ '--stir': latest?.color ?? '#7AD6A4' })}
        role="slider"
        aria-label="Помешать зелье по часовой стрелке"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(progress)}
        onPointerDown={onStirDown}
        onPointerMove={onStirMove}
        onPointerUp={onStirEnd}
        onPointerCancel={onStirEnd}
        onLostPointerCapture={onStirEnd}
      >
        <svg viewBox="0 0 200 200" className="stir-ring" aria-hidden="true">
          <circle cx="100" cy="100" r="88" className="stir-ring__track" />
          <circle
            cx="100"
            cy="100"
            r="88"
            className="stir-ring__fill"
            strokeDasharray={`${(progress / 360) * circumference} ${circumference}`}
            transform="rotate(-90 100 100)"
          />
        </svg>
        <div className="stir-cauldron">
          <CauldronArt size={136} liquid={latest?.color ?? '#7AD6A4'} />
        </div>
        <span className="stir-marker" style={{ transform: `rotate(${progress}deg) translateY(-88px)` }} aria-hidden="true">
          ✦
        </span>
      </div>
      <div className="stir-progress">
        <span className="pill pill--accent">{Math.round((progress / 360) * 100)}%</span>
      </div>
    </Card>
  );
}

// ---------- 3. Следопыт существ ----------

function CreatureTracksGame({ task, submitting, onComplete }: GameProps<CreatureTracksTask>) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const answersRef = useRef<Record<string, string>>({});
  const doneRef = useRef(false);
  const startedAtRef = useRef(performance.now());

  const finish = (value: Record<string, string>) => {
    if (doneRef.current) return;
    doneRef.current = true;
    onComplete({ taskKey: task.taskKey, answers: value, elapsedMs: performance.now() - startedAtRef.current });
  };

  const left = useCountdown(task.timeLimitSec, !submitting, () => finish(answersRef.current));

  const choose = (creatureId: string) => {
    if (submitting || doneRef.current) return;
    const round = task.rounds[index];
    if (!round) return;
    const next = { ...answersRef.current, [round.id]: creatureId };
    answersRef.current = next;
    setAnswers(next);
    haptic('select');
    if (index + 1 >= task.rounds.length) finish(next);
    else setIndex(index + 1);
  };

  const round = task.rounds[index];

  return (
    <Card className="study-stage creature-stage">
      <div className="study-stage__bar">
        <TimerPill left={left} />
        <span className="study-stage__hint">
          След {Math.min(index + 1, task.rounds.length)} из {task.rounds.length}
        </span>
      </div>
      <div className="creature-dots" aria-hidden="true">
        {task.rounds.map((entry, dotIndex) => (
          <span key={entry.id} className={cx('creature-dot', answers[entry.id] && 'is-done', dotIndex === index && 'is-current')} />
        ))}
      </div>
      {round && (
        <div className="track-clue" style={vars({ '--track-color': round.color })}>
          <div className="track-clue__art">
            <FootprintArt track={round.track} color={round.color} size={102} />
          </div>
          <div className="track-clue__copy">
            <span className="eyebrow">Найди совпадающий след</span>
            <h2 className="display">Кто прошёл?</h2>
          </div>
        </div>
      )}
      <p className="study-stage__hint study-stage__hint--center">Выбери существо с таким же отпечатком на карточке.</p>
      <div className="creature-options" role="group" aria-label="Какое существо оставило след">
        {round?.options.map((creature) => (
          <button
            key={creature.id}
            type="button"
            className="creature-option"
            style={vars({ '--track-color': creature.color })}
            disabled={submitting}
            onClick={() => choose(creature.id)}
          >
            <FootprintArt track={creature.track} color={creature.color} size={48} />
            <strong>{creature.name}</strong>
          </button>
        ))}
      </div>
    </Card>
  );
}

// ---------- 4. Астрология: запомни созвездие ----------

function AstrologyGame({ task, submitting, onComplete }: GameProps<AstrologyTask>) {
  const [phase, setPhase] = useState<'ready' | 'show' | 'play'>('ready');
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [input, setInput] = useState<string[]>([]);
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
    const revealNext = () => {
      if (cancelled) return;
      if (sequenceIndex >= task.sequence.length) {
        timer = window.setTimeout(() => {
          if (cancelled) return;
          startedAtRef.current = performance.now();
          setPhase('play');
        }, 500);
        return;
      }
      const starId = task.sequence[sequenceIndex]!;
      setPreviewIndex(sequenceIndex + 1);
      setHighlighted(starId);
      timer = window.setTimeout(() => {
        setHighlighted(null);
        sequenceIndex += 1;
        timer = window.setTimeout(revealNext, 150);
      }, task.showMsPerStar);
    };
    timer = window.setTimeout(revealNext, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [phase, task.taskKey, task.sequence, task.showMsPerStar]);

  const playLeft = useCountdown(task.timeLimitSec, phase === 'play' && !submitting, () =>
    finish(inputRef.current, task.timeLimitSec * 1000),
  );

  const tapStar = (starId: string) => {
    if (phase !== 'play' || submitting || doneRef.current || inputRef.current.length >= task.sequenceLength) return;
    const next = [...inputRef.current, starId];
    inputRef.current = next;
    setInput(next);
    haptic('select');
    const expected = task.sequence[next.length - 1];
    if (starId !== expected) {
      haptic('error');
      finish(next);
    } else if (next.length === task.sequenceLength) {
      haptic('success');
      window.setTimeout(() => finish(next), 180);
    }
  };

  return (
    <Card className="study-stage astrology-stage">
      <div className="study-stage__bar">
        {phase === 'ready' ? (
          <span className="pill pill--gold">
            <Star size={13} /> Уровень {task.sequenceLength} · {task.sequenceLength} звёзд
          </span>
        ) : phase === 'show' ? (
          <span className="pill pill--gold">
            <Star size={13} /> Вспышка {previewIndex} из {task.sequenceLength}
          </span>
        ) : (
          <TimerPill left={playLeft} />
        )}
        <span className="study-stage__hint">
          {phase === 'ready' ? 'Сначала осмотрись' : phase === 'show' ? 'Запомни порядок вспышек' : `Шаг ${input.length + 1} из ${task.sequenceLength}`}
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
          ? 'На небе 20 звёзд. Нажми «Начать», чтобы увидеть последовательность.'
          : phase === 'show'
            ? 'Смотри, как звёзды вспыхивают по очереди. Запомни порядок.'
            : 'Теперь нажимай звёзды в том же порядке. Ошибка завершит попытку.'}
      </p>
      {phase === 'ready' && (
        <Button size="lg" full onClick={() => setPhase('show')} icon={<Star size={17} />}>
          Начать
        </Button>
      )}
    </Card>
  );
}
