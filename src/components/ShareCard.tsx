import { Suspense, lazy, useState } from 'react';
import { Loader2, Share2 } from 'lucide-react';
import type { ShareCardData } from '../lib/share';
import { haptic } from '../lib/telegram';
import { Button, Modal } from './Ui';

const ShareCardModal = lazy(() => import('./ShareCardModal'));

interface ShareCardButtonProps {
  data: ShareCardData;
  label?: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  full?: boolean;
  className?: string;
}

/** Кнопка «Поделиться»: лениво подгружает модалку и собирает PNG 1080×1350. */
export function ShareCardButton({ data, label = 'Поделиться', variant = 'secondary', size = 'md', full, className }: ShareCardButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant={variant}
        size={size}
        full={full}
        className={className}
        icon={<Share2 size={17} />}
        onClick={() => {
          haptic('medium');
          setOpen(true);
        }}
      >
        {label}
      </Button>
      {open && (
        <Suspense
          fallback={
            <Modal open onClose={() => setOpen(false)} className="share-modal" labelledBy="share-loading-title">
              <div className="share-modal__busy">
                <Loader2 size={26} className="spin" />
                <span id="share-loading-title">Открываем редактор картинки…</span>
              </div>
            </Modal>
          }
        >
          <ShareCardModal open={open} onClose={() => setOpen(false)} data={data} />
        </Suspense>
      )}
    </>
  );
}
