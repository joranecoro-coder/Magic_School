import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import { formatCountdown } from '../lib/format';

function remainingUntil(targetIso: string): number {
  const target = new Date(targetIso).getTime();
  return Number.isFinite(target) ? Math.max(0, target - Date.now()) : 0;
}

/**
 * Живой таймер до обновления заданий дня. Вынесен в отдельный компонент,
 * чтобы секундный тик не перерисовывал остальной экран.
 */
export function ResetCountdown({ resetAt, className, prefix = 'Обновление через' }: { resetAt: string; className?: string; prefix?: string }) {
  const [remaining, setRemaining] = useState(() => remainingUntil(resetAt));

  useEffect(() => {
    setRemaining(remainingUntil(resetAt));
    const id = window.setInterval(() => setRemaining(remainingUntil(resetAt)), 1000);
    return () => window.clearInterval(id);
  }, [resetAt]);

  return (
    <span className={className ? `countdown ${className}` : 'countdown'}>
      <Timer size={13} />
      {prefix} {formatCountdown(remaining)}
    </span>
  );
}
