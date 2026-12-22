import { useEffect, useId, useRef, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, RotateCcw, TriangleAlert, X } from 'lucide-react';
import type { Rarity } from '@shared/types';
import { RARITY_META } from '@shared/constants';

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

type StyleWithVars = CSSProperties & Record<`--${string}`, string | number | undefined>;

export function vars(values: Record<string, string | number | undefined>): StyleWithVars {
  return values as StyleWithVars;
}

// ---------- Кнопка ----------

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  full?: boolean;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  full,
  loading,
  icon,
  children,
  className,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx('btn', `btn--${variant}`, `btn--${size}`, full && 'btn--full', loading && 'is-loading', className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Loader2 size={18} className="spin" aria-hidden /> : icon}
      {children !== undefined && <span>{children}</span>}
    </button>
  );
}

// ---------- Карточки и заголовки ----------

interface CardProps {
  children: ReactNode;
  className?: string;
  style?: StyleWithVars;
  onClick?: () => void;
}

export function Card({ children, className, style, onClick }: CardProps) {
  if (onClick) {
    return (
      <button type="button" className={cx('card', 'card--clickable', className)} style={style} onClick={onClick}>
        {children}
      </button>
    );
  }
  return (
    <div className={cx('card', className)} style={style}>
      {children}
    </div>
  );
}

export function SectionTitle({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="section-title">
      <div>
        <h2>{title}</h2>
        {hint && <p>{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="eyebrow">{children}</div>;
}

export function Chip({ children, color, className }: { children: ReactNode; color?: string; className?: string }) {
  return (
    <span className={cx('chip', className)} style={color ? vars({ '--chip': color }) : undefined}>
      {children}
    </span>
  );
}

export function RarityChip({ rarity }: { rarity: Rarity }) {
  return <span className={`rarity-chip rarity-chip--${rarity}`}>{RARITY_META[rarity].label}</span>;
}

export function ProgressBar({ value, max = 100, color, label }: { value: number; max?: number; color?: string; label?: string }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
      style={color ? vars({ '--progress': color }) : undefined}
    >
      <div className="progress__fill" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Dots({ total, done, color }: { total: number; done: number; color?: string }) {
  return (
    <div className="dots" style={color ? vars({ '--dots': color }) : undefined} aria-label={`${done} из ${total}`}>
      {Array.from({ length: total }, (_, index) => (
        <span key={index} className={cx('dots__dot', index < done && 'is-done')} />
      ))}
    </div>
  );
}

// ---------- Загрузка и ошибки ----------

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="spinner-wrap">
      <span className="spinner" aria-hidden />
      {label && <span className="spinner-wrap__label">{label}</span>}
    </div>
  );
}

export function ScreenLoader({ label = 'Открываем академию…' }: { label?: string }) {
  return (
    <div className="screen-center">
      <Spinner label={label} />
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state-card">
      <div className="state-card__icon state-card__icon--error">
        <TriangleAlert size={26} />
      </div>
      <h3>Не получилось</h3>
      <p>{message}</p>
      {onRetry && (
        <Button variant="secondary" icon={<RotateCcw size={17} />} onClick={onRetry}>
          Попробовать снова
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="state-card state-card--soft">
      {icon && <div className="state-card__icon">{icon}</div>}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

// ---------- Модальное окно / нижний лист ----------

// Блокировка прокрутки общая для всех открытых модалок: вложенная модалка
// (например, «поделиться» поверх находки) не должна оставлять body без скролла.
let bodyScrollLocks = 0;
let bodyScrollPreviousOverflow = '';

function lockBodyScroll(): () => void {
  if (bodyScrollLocks === 0) {
    bodyScrollPreviousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  bodyScrollLocks += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    bodyScrollLocks = Math.max(0, bodyScrollLocks - 1);
    if (bodyScrollLocks === 0) {
      document.body.style.overflow = bodyScrollPreviousOverflow;
    }
  };
}

// Стек открытых модалок: Escape закрывает только верхнюю.
const modalStack: string[] = [];

interface ModalProps {
  open: boolean;
  onClose?: () => void;
  children: ReactNode;
  dismissible?: boolean;
  className?: string;
  labelledBy?: string;
}

export function Modal({ open, onClose, children, dismissible = true, className, labelledBy }: ModalProps) {
  const modalId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const dismissibleRef = useRef(dismissible);
  dismissibleRef.current = dismissible;

  useEffect(() => {
    if (!open) return;
    const releaseScroll = lockBodyScroll();
    modalStack.push(modalId);

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !dismissibleRef.current) return;
      if (modalStack[modalStack.length - 1] !== modalId) return;
      onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      const index = modalStack.lastIndexOf(modalId);
      if (index !== -1) modalStack.splice(index, 1);
      releaseScroll();
    };
  }, [open, modalId]);

  if (!open) return null;

  return createPortal(
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && dismissible) onClose?.();
      }}
    >
      <div className={cx('modal__sheet', className)}>
        {dismissible && onClose && (
          <button type="button" className="modal__close" onClick={onClose} aria-label="Закрыть">
            <X size={20} />
          </button>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}
