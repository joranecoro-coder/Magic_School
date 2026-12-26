import { useEffect, useState } from 'react';
import { Camera, Download, Loader2, Send, Share2, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import type { ShareCardData } from '../lib/share';
import {
  artifactAssetPath,
  broomAssetPath,
  grimoireAssetPath,
  petAssetPath,
  wandAssetPath,
} from './Art';
import { getWebApp, haptic, isTelegramEnvironment, type TelegramWebApp } from '../lib/telegram';
import { useToast } from './Toast';
import { Button, Modal, cx } from './Ui';

async function loadPortraitDataUrl(portrait?: string, houseSlug?: string): Promise<string | undefined> {
  if (!portrait) return undefined;
  const isPair = portrait === 'boy' || portrait === 'girl';
  const houseKey = houseSlug && ['vspolokh', 'korney', 'zerkala', 'tumana'].includes(houseSlug) ? houseSlug : null;
  const candidates = [
    ...(isPair && houseKey ? [`/students/${houseKey}/${encodeURIComponent(portrait)}.webp`] : []),
    `/students/${encodeURIComponent(portrait)}.webp`,
  ];
  for (const url of candidates) {
    const response = await fetch(url);
    if (response.ok) return await blobToDataUrl(await response.blob());
  }
  throw new Error('Портрет не найден');
}

const HOUSE_CREST_ASSETS: Record<string, string> = {
  vspolokh: 'ardenor',
  korney: 'terranor',
  zerkala: 'astrovin',
  tumana: 'morveyn',
};

async function loadHouseCrestDataUrl(houseSlug?: string): Promise<string | undefined> {
  const asset = houseSlug ? HOUSE_CREST_ASSETS[houseSlug] : undefined;
  if (!asset) return undefined;
  try {
    const response = await fetch(`/game-crests/${asset}.webp`);
    if (response.ok) return await blobToDataUrl(await response.blob());
  } catch {
    // Если герб не загрузился, сработает старая векторная подложка.
  }
  return undefined;
}

function itemAssetPathFor(item: Extract<ShareCardData, { kind: 'loot' }>['item']): string | undefined {
  if (item.type === 'wand') return wandAssetPath(item.id);
  if (item.type === 'broom') return broomAssetPath(item.id);
  if (item.type === 'artifact') return artifactAssetPath(item.id);
  if (item.type === 'pet') return petAssetPath(item.id);
  if (item.type === 'grimoire') return grimoireAssetPath(item.id);
  return undefined;
}

async function loadItemAssetDataUrl(item?: Extract<ShareCardData, { kind: 'loot' }>['item']): Promise<string | undefined> {
  const url = item ? itemAssetPathFor(item) : undefined;
  if (!url) return undefined;
  try {
    const response = await fetch(url);
    if (response.ok) return await blobToDataUrl(await response.blob());
  } catch {
    // Если картинка предмета не загрузилась, сработает старая векторная иконка.
  }
  return undefined;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Не удалось прочитать картинку')));
    reader.onerror = () => reject(new Error('Не удалось прочитать картинку'));
    reader.readAsDataURL(blob);
  });
}

type NativeShareResult = 'shared' | 'cancelled' | 'unsupported' | 'failed';

function supportsWebAppMethod(webApp: TelegramWebApp, method: 'shareMessage' | 'shareToStory', minVersion: string): boolean {
  if (typeof webApp[method] !== 'function') return false;
  if (typeof webApp.isVersionAtLeast !== 'function') return true;
  try {
    return webApp.isVersionAtLeast(minVersion);
  } catch {
    return true;
  }
}

export default function ShareCardModal({ open, onClose, data }: { open: boolean; onClose: () => void; data: ShareCardData }) {
  const toast = useToast();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [storyBusy, setStoryBusy] = useState(false);
  const [telegramBusy, setTelegramBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inTelegram = isTelegramEnvironment();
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
        const [portraitDataUrl, crestDataUrl, itemDataUrl] = await Promise.all([
          data.kind === 'loot' ? Promise.resolve(undefined) : loadPortraitDataUrl(data.character?.portrait, data.house?.slug),
          data.kind === 'sorting' ? loadHouseCrestDataUrl(data.house.slug) : Promise.resolve(undefined),
          data.kind === 'loot' ? loadItemAssetDataUrl(data.item) : Promise.resolve(undefined),
        ]);
        if (cancelled) return;
        const { buildShareSvg, svgToPng } = await import('../lib/share');
        if (cancelled) return;
        const svg = buildShareSvg(data, portraitDataUrl, crestDataUrl, itemDataUrl);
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
  const shareText = `Мой результат в «${data.academyName}»!`;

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

  /** Системное меню «Поделиться»: Telegram/Instagram/WhatsApp и любые другие приложения на телефоне. */
  const tryNativeShare = async (): Promise<NativeShareResult> => {
    if (!blob) return 'unsupported';
    const nav = navigator as Navigator & { canShare?: (payload?: ShareData) => boolean };
    if (typeof nav.share !== 'function') return 'unsupported';
    const file = new File([blob], fileName, { type: 'image/png' });
    if (typeof nav.canShare === 'function') {
      try {
        if (!nav.canShare({ files: [file] })) return 'unsupported';
      } catch {
        return 'unsupported';
      }
    }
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
      return 'failed';
    }
  };

  const shareSystem = async (targetLabel?: string) => {
    if (!blob) return;
    const result = await tryNativeShare();
    if (result === 'shared' || result === 'cancelled') return;
    haptic('warning');
    if (result === 'failed') {
      toast.show('Не удалось открыть меню «Поделиться». Попробуй ещё раз.', 'error');
      return;
    }
    if (inTelegram) {
      toast.show(
        targetLabel
          ? `${targetLabel} нельзя открыть отсюда напрямую. В Telegram отправь в чат или сторис кнопками выше.`
          : 'Системное меню «Поделиться» в этом окне недоступно. В Telegram используй кнопки отправки в чат и сторис.',
        'info',
      );
      return;
    }
    toast.show('Этот браузер не умеет открывать меню «Поделиться». Открой игру с телефона — или нажми «Скачать PNG».', 'info');
  };

  /** Отправка картинки в выбранный чат Telegram через подготовленное сообщение бота. */
  const shareTelegramChat = async () => {
    if (!blob) return;
    const webApp = getWebApp();
    if (!inTelegram || !webApp || !supportsWebAppMethod(webApp, 'shareMessage', '8.0')) {
      const native = await tryNativeShare();
      if (native === 'shared' || native === 'cancelled' || native === 'failed') {
        if (native === 'failed') toast.show('Не удалось открыть меню «Поделиться». Попробуй ещё раз.', 'error');
        return;
      }
      toast.show('Отправка в чаты Telegram недоступна в этой версии приложения. Попробуй «Сторис Telegram» или обнови Telegram.', 'info');
      return;
    }

    setTelegramBusy(true);
    let failedEvent: string | null = null;
    const onFailed = (event?: { error?: string }) => {
      failedEvent = event?.error ?? 'UNKNOWN_ERROR';
    };
    try {
      webApp.onEvent?.('shareMessageFailed', onFailed);
    } catch {
      // Событие — необязательное дополнение к колбэку shareMessage.
    }
    try {
      const dataUrl = await blobToDataUrl(blob);
      const prepared = await api.prepareTelegramShare(dataUrl, shareText);
      webApp.shareMessage?.(prepared.prepared_message_id, (sent) => {
        try {
          webApp.offEvent?.('shareMessageFailed', onFailed);
        } catch {
          // ignore
        }
        if (sent) {
          haptic('success');
          toast.show('Сообщение отправлено в Telegram', 'success');
          return;
        }
        if (failedEvent === 'UNSUPPORTED') {
          toast.show('Отправка в чаты не поддерживается этой версией Telegram. Используй «Сторис Telegram» или обнови Telegram.', 'info');
        } else if (failedEvent && failedEvent !== 'USER_DECLINED') {
          toast.show('Не удалось отправить сообщение. Попробуй ещё раз.', 'error');
        }
      });
    } catch (telegramError) {
      try {
        webApp.offEvent?.('shareMessageFailed', onFailed);
      } catch {
        // ignore
      }
      haptic('error');
      toast.show(telegramError instanceof Error ? telegramError.message : 'Не получилось подготовить сообщение Telegram', 'error');
    } finally {
      setTelegramBusy(false);
    }
  };

  /** Нативная сторис Telegram: открывает редактор сторис с загруженной картинкой. */
  const shareTelegramStory = async () => {
    if (!blob) return;
    const webApp = getWebApp();
    if (!inTelegram || !webApp || !supportsWebAppMethod(webApp, 'shareToStory', '7.8')) {
      if (inTelegram) {
        toast.show('Сторис Telegram недоступны в этой версии приложения. Попробуй обновить Telegram.', 'info');
      } else {
        await shareSystem('Сторис');
      }
      return;
    }
    setStoryBusy(true);
    try {
      const dataUrl = await blobToDataUrl(blob);
      const uploaded = await api.uploadShareCard(dataUrl);
      webApp.shareToStory?.(uploaded.url, { text: shareText });
      haptic('success');
    } catch (storyError) {
      haptic('error');
      toast.show(storyError instanceof Error ? storyError.message : 'Не получилось открыть сторис Telegram', 'error');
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
          Поделиться результатом
        </h2>
        <p className="card-note">
          {inTelegram
            ? 'Главные кнопки — Telegram и Instagram. «Сторис Telegram» откроет редактор сторис, остальные приложения — через меню «Поделиться».'
            : 'Главные кнопки — Telegram и Instagram; остальные приложения откроются через системное меню «Поделиться».'}
        </p>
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
        <div className="share-main-grid">
          <Button
            size="lg"
            full
            loading={inTelegram && telegramBusy}
            disabled={!blob || busy || (inTelegram && telegramBusy)}
            onClick={() => void (inTelegram ? shareTelegramChat() : shareSystem('Telegram'))}
            icon={<Send size={18} />}
          >
            Telegram
          </Button>
          <Button
            variant="accent"
            size="lg"
            full
            disabled={!blob || busy}
            onClick={() => void shareSystem('Instagram')}
            icon={<Camera size={18} />}
          >
            Instagram
          </Button>
        </div>
        <div className={cx('share-social-grid', !inTelegram && 'share-social-grid--single')}>
          {inTelegram && (
            <Button
              variant="secondary"
              size="sm"
              loading={storyBusy}
              disabled={!blob || busy || storyBusy}
              onClick={() => void shareTelegramStory()}
              icon={<Send size={16} />}
            >
              Сторис Telegram
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            disabled={!blob || busy}
            onClick={() => void shareSystem()}
            icon={<Share2 size={16} />}
          >
            Другие приложения
          </Button>
        </div>
        <Button variant="ghost" size="sm" full disabled={!blob || busy} onClick={download} icon={<Download size={16} />}>
          Скачать PNG
        </Button>
      </div>
    </Modal>
  );
}
