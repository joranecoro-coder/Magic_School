import { useEffect, useState } from 'react';
import { Download, Loader2, Share2, Sparkles } from 'lucide-react';
import { buildShareSvg, svgToPng, type ShareCardData } from '../lib/share';
import { haptic } from '../lib/telegram';
import { useToast } from './Toast';
import { Button, Modal } from './Ui';

interface ShareCardButtonProps {
  data: ShareCardData;
  label?: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  full?: boolean;
  className?: string;
}

async function loadPortraitDataUrl(portrait?: string): Promise<string | undefined> {
  if (!portrait) return undefined;
  const response = await fetch(`/students/${encodeURIComponent(portrait)}.webp`);
  if (!response.ok) throw new Error('Портрет не найден');
  const blob = await response.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Не удалось прочитать портрет')));
    reader.onerror = () => reject(new Error('Не удалось прочитать портрет'));
    reader.readAsDataURL(blob);
  });
}

/** Кнопка «Поделиться»: собирает PNG 1080×1350 и открывает предпросмотр. */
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
      <ShareCardModal open={open} onClose={() => setOpen(false)} data={data} />
    </>
  );
}

function ShareCardModal({ open, onClose, data }: { open: boolean; onClose: () => void; data: ShareCardData }) {
  const toast = useToast();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dataKey = JSON.stringify(data);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setBusy(true);
    setError(null);
    setBlob(null);
    setPreviewUrl(null);

    void (async () => {
      try {
        const portraitDataUrl = await loadPortraitDataUrl(data.character?.portrait);
        if (cancelled) return;
        const svg = buildShareSvg(data, portraitDataUrl);
        const png = await svgToPng(svg);
        if (cancelled) return;
        setBlob(png);
        setPreviewUrl(URL.createObjectURL(png));
      } catch {
        if (!cancelled) setError('Не получилось собрать картинку. Попробуй ещё раз.');
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // dataKey полностью описывает содержимое картинки.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dataKey]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const fileName = `academy-${data.kind}-${new Date().toISOString().slice(0, 10)}.png`;

  const download = () => {
    if (!previewUrl) return;
    const anchor = document.createElement('a');
    anchor.href = previewUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    haptic('success');
    toast.show('Картинка сохранена', 'success');
  };

  const share = async () => {
    if (!blob) return;
    const file = new File([blob], fileName, { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (payload?: { files?: File[] }) => boolean };
    try {
      if (nav.share && nav.canShare?.({ files: [file] })) {
        await nav.share({
          files: [file],
          title: 'Мой результат в академии',
          text: 'Смотри, что у меня получилось в Академии Вересковых Башен!',
        });
        haptic('success');
      } else {
        download();
      }
    } catch (shareError) {
      if (shareError instanceof DOMException && shareError.name === 'AbortError') return;
      download();
    }
  };

  return (
    <Modal open={open} onClose={onClose} className="share-modal" labelledBy="share-title">
      <div className="share-modal__head">
        <span className="eyebrow">
          <Sparkles size={14} /> Готово к репосту
        </span>
        <h2 id="share-title" className="display">
          Картинка результата
        </h2>
        <p className="card-note">PNG 1080×1350 — удобно отправить в чат или сторис.</p>
      </div>

      <div className="share-modal__preview">
        {busy && (
          <div className="share-modal__busy">
            <Loader2 size={26} className="spin" />
            <span>Рисуем картинку…</span>
          </div>
        )}
        {error && !busy && <p className="share-modal__error">{error}</p>}
        {previewUrl && !busy && <img src={previewUrl} alt="Картинка результата" />}
      </div>

      <div className="share-modal__actions">
        <Button size="lg" full loading={busy} disabled={!blob} onClick={() => void share()} icon={<Share2 size={18} />}>
          Поделиться
        </Button>
        <Button variant="secondary" full disabled={!blob || busy} onClick={download} icon={<Download size={17} />}>
          Скачать PNG
        </Button>
      </div>
    </Modal>
  );
}
