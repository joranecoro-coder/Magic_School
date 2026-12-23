import { Check } from 'lucide-react';
import { cx } from '../../components/Ui';

const STEPS = ['Письмо', 'Палочка', 'Распределение', 'Персонаж'];

/** Верхняя полоса онбординга: четыре шага поступления в академию. */
export function OnboardingHeader({ step, compact = false }: { step: 1 | 2 | 3 | 4; compact?: boolean }) {
  return (
    <div className={cx('ob-steps', compact && 'ob-steps--compact')} aria-label={`Шаг ${step} из 4`}>
      {STEPS.map((label, index) => {
        const number = index + 1;
        const done = number < step;
        const active = number === step;
        return (
          <div key={label} className={cx('ob-step', done && 'is-done', active && 'is-active')}>
            <span className="ob-step__dot">{done ? <Check size={12} /> : number}</span>
            <span className="ob-step__label">{label}</span>
            {index < STEPS.length - 1 && <span className="ob-step__line" aria-hidden="true" />}
          </div>
        );
      })}
    </div>
  );
}

export function ScoreRows({ rows }: { rows: { id: string; name: string; percent: number; color?: string; highlight?: boolean }[] }) {
  return (
    <div className="score-rows">
      {rows.map((row) => (
        <div key={row.id} className={cx('score-row', row.highlight && 'is-highlight')}>
          <div className="score-row__top">
            <span className="score-row__name">{row.name}</span>
            <span className="score-row__percent">{row.percent}%</span>
          </div>
          <div className="score-row__track">
            <div
              className="score-row__fill"
              style={{ width: `${Math.max(4, row.percent)}%`, background: row.color ?? 'linear-gradient(90deg, #e8b86a, #f6d9a4)' }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="fact">
      <span className="fact__label">{label}</span>
      <span className="fact__value">{value}</span>
    </div>
  );
}
