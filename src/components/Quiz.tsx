import { useState } from 'react';
import type { PublicQuiz } from '@shared/types';
import { haptic } from '../lib/telegram';
import { Button, ProgressBar, cx, vars } from './Ui';

interface QuizProps {
  quiz: PublicQuiz;
  accent?: string;
  /** Веса вопросов (например, [2, 3, 5] для ежедневной практики). */
  questionPoints?: number[];
  submitLabel?: string;
  submitting?: boolean;
  onSubmit: (answers: Record<string, number>) => void;
}

const OPTION_LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];

export function Quiz({ quiz, accent, questionPoints, submitLabel = 'Завершить', submitting = false, onSubmit }: QuizProps) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const total = quiz.questions.length;
  const question = quiz.questions[Math.min(index, total - 1)]!;
  const selected = answers[question.id];
  const hasSelected = selected !== undefined;
  const isLast = index >= total - 1;
  const points = questionPoints?.[index];

  const select = (optionIndex: number) => {
    if (submitting) return;
    haptic('select');
    setAnswers((current) => ({ ...current, [question.id]: optionIndex }));
  };

  const goNext = () => {
    if (!hasSelected || submitting) return;
    if (!isLast) {
      haptic('light');
      setIndex((current) => current + 1);
      return;
    }
    haptic('medium');
    onSubmit(answers);
  };

  const goBack = () => {
    if (index === 0 || submitting) return;
    haptic('light');
    setIndex((current) => current - 1);
  };

  return (
    <div className="quiz" style={accent ? vars({ '--accent': accent }) : undefined}>
      <div className="quiz__meta">
        <span className="quiz__counter">
          Вопрос {index + 1} из {total}
        </span>
        {points !== undefined && (
          <span className="quiz__points">
            +{points} {points === 1 ? 'очко' : points < 5 ? 'очка' : 'очков'} дому
          </span>
        )}
      </div>
      <ProgressBar value={index + 1} max={total} color={accent} label={`Вопрос ${index + 1} из ${total}`} />

      <div className="quiz__card" key={question.id}>
        {question.topic && <span className="chip chip--topic">{question.topic}</span>}
        <h2 className="quiz__prompt">{question.prompt}</h2>
        <div className="quiz__options" role="radiogroup" aria-label={question.prompt}>
          {question.options.map((option, optionIndex) => {
            const active = selected === optionIndex;
            return (
              <button
                key={optionIndex}
                type="button"
                role="radio"
                aria-checked={active}
                className={cx('option', active && 'is-selected')}
                onClick={() => select(optionIndex)}
                disabled={submitting}
              >
                <span className="option__letter">{OPTION_LETTERS[optionIndex] ?? optionIndex + 1}</span>
                <span className="option__text">{option}</span>
                <span className="option__mark" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="quiz__nav">
        {index > 0 ? (
          <Button variant="secondary" onClick={goBack} disabled={submitting}>
            Назад
          </Button>
        ) : (
          <span />
        )}
        <Button onClick={goNext} disabled={!hasSelected} loading={submitting}>
          {isLast ? submitLabel : 'Далее'}
        </Button>
      </div>
      {!hasSelected && <p className="quiz__hint">Выбери один вариант, чтобы продолжить</p>}
    </div>
  );
}
