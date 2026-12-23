import { useEffect, useState } from 'react';
import { Camera, Download, Loader2, MessageCircle, Phone, Send, Share2, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { buildShareSvg, svgToPng, type ShareCardData } from '../lib/share';
import { getWebApp, haptic, isTelegramEnvironment, openTelegramLink } from '../lib/telegram';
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
  return await blobToDataUrl(blob);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Не удалось прочитать картинку')));
    reader.onerror = () => reject(new Error('Не удалось прочитать картинку'));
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
  const [storyBusy, setStoryBusy] = useState(false);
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
  const shareUrl = window.location.origin;
  const shareText = `Мой результат в «${data.academyName}»! Присоединяйся: ${shareUrl}`;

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

  const tryNativeShare = async (): Promise<'shared' | 'cancelled' | 'unsupported'> => {
    if (!blob) return 'unsupported';
    const file = new File([blob], fileName, { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (payload?: { files?: File[] }) => boolean };
    if (!nav.share || !nav.canShare?.({ files: [file] })) return 'unsupported';
    try {
      await nav.share({
        files: [file],
        title: 'Мой результат в академии',
        text: shareText,
      });
      haptic('success');
      return 'shared';
    } catch (shareError) {
      if (shareError instanceof DOMException && shareError.name === 'AbortError') return 'cancelled';
      return 'unsupported';
    }
  };

  const shareNative = async () => {
    const result = await tryNativeShare();
    if (result === 'shared' || result === 'cancelled') return;
    download();
    toast.show('Картинка сохранена — отправь её в нужном приложении', 'info');
  };

  const shareSocial = async (kind: 'telegram' | 'whatsapp' | 'viber' | 'instagram') => {
    if (!blob) return;
    const native = await tryNativeShare();
    if (native !== 'unsupported') return;
    if (kind === 'telegram') {
      openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`);
      return;
    }
    if (kind === 'whatsapp') {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`, '_blank', 'noopener,noreferrer');
      return;
    }
    if (kind === 'viber') {
      window.location.href = `viber://forward?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
      return;
    }
    download();
    toast.show('Картинка сохранена — открой Instagram и отправь её в сообщение или сторис', 'info');
  };

  const shareInstagramStory = async () => {
    if (!blob) return;
    const native = await tryNativeShare();
    if (native !== 'unsupported') return;
    download();
    toast.show('Картинка сохранена — открой Instagram и добавь её в сторис', 'info');
  };

  const shareTelegramStory = async () => {
    if (!blob) return;
    const webApp = getWebApp();
    if (!isTelegramEnvironment() || !webApp?.shareToStory) {
      toast.show('Сторис Telegram доступны внутри Telegram', 'info');
      return;
    }
    setStoryBusy(true);
    try {
      const dataUrl = await blobToDataUrl(blob);
      const uploaded = await api.uploadShareCard(dataUrl);
      webApp.shareToStory(uploaded.url, { text: shareText });
      haptic('success');
    } catch (storyError) {
      toast.show(storyError instanceof Error ? storyError.message : 'Не получилось открыть сторис Telegram', 'error');
      const native = await tryNativeShare();
      if (native === 'unsupported') download();
    } finally {
      setStoryBusy(false);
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
        <p className="card-note">Отправь в личные сообщения или добавь в сторис — PNG 1080×1350.</p>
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
        <Button size="lg" full loading={busy} disabled={!blob} onClick={() => void shareNative()} icon={<Share2 size={18} />}>
          Поделиться картинкой
        </Button>
        <div className="share-social-grid">
          <Button variant="secondary" size="sm" disabled={!blob || busy} onClick={() => void shareSocial('telegram')} icon={<Send size={16} />}>
            Telegram
          </Button>
          <Button variant="secondary" size="sm" disabled={!blob || busy} onClick={() => void shareSocial('whatsapp')} icon={<MessageCircle size={16} />}>
            WhatsApp
          </Button>
          <Button variant="secondary" size="sm" disabled={!blob || busy} onClick={() => void shareSocial('viber')} icon={<Phone size={16} />}>
            Viber
          </Button>
          <Button variant="secondary" size="sm" disabled={!blob || busy} onClick={() => void shareSocial('instagram')} icon={<Camera size={16} />}>
            Instagram
          </Button>
        </div>
        <div className="share-social-grid">
          <Button variant="secondary" size="sm" full loading={storyBusy} disabled={!blob || busy || storyBusy} onClick={() => void shareTelegramStory()} icon={<Send size={16} />}>
            Сторис Telegram
          </Button>
          <Button variant="secondary" size="sm" full disabled={!blob || busy} onClick={() => void shareInstagramStory()} icon={<Camera size={16} />}>
            Сторис Instagram
          </Button>
        </div>
        <Button variant="secondary" full disabled={!blob || busy} onClick={download} icon={<Download size={17} />}>
          Скачать PNG
        </Button>
      </div>
    </Modal>
  );
}
