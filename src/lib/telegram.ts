import { useEffect, useRef } from 'react';

// Минимальная типизация Telegram WebApp SDK: используем только то, что реально нужно.
export interface TelegramWebApp {
  initData: string;
  initDataUnsafe?: { user?: { first_name?: string; username?: string }; start_param?: string };
  version?: string;
  platform?: string;
  colorScheme?: 'light' | 'dark';
  ready: () => void;
  expand: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  disableVerticalSwipes?: () => void;
  isVersionAtLeast?: (version: string) => boolean;
  onEvent?: (eventType: string, eventHandler: (event?: { error?: string }) => void) => void;
  offEvent?: (eventType: string, eventHandler: (event?: { error?: string }) => void) => void;
  openInvoice?: (url: string, callback?: (status: string) => void) => void;
  openTelegramLink?: (url: string) => void;
  shareToStory?: (mediaUrl: string, params?: { text?: string; widget_link?: { url: string; name?: string } }) => void;
  shareMessage?: (preparedMessageId: string, callback?: (sent: boolean) => void) => void;
  BackButton?: {
    isVisible?: boolean;
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
  HapticFeedback?: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged: () => void;
  };
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

const BG_COLOR = '#070b1c';
const DEMO_USER_KEY = 'academy.demoUser';
const DEMO_NAME_KEY = 'academy.demoName';

export function getWebApp(): TelegramWebApp | null {
  try {
    return window.Telegram?.WebApp ?? null;
  } catch {
    return null;
  }
}

export function getInitData(): string {
  return getWebApp()?.initData ?? '';
}

/** Мы внутри настоящего Telegram Mini App (а не в обычном браузере). */
export function isTelegramEnvironment(): boolean {
  const webApp = getWebApp();
  return Boolean(webApp && webApp.initData);
}

export function getStartParam(): string {
  return getWebApp()?.initDataUnsafe?.start_param ?? '';
}

/** Открывает счёт Telegram Stars внутри Mini App. Возвращает false, если метод недоступен. */
export function openInvoice(url: string, callback?: (status: string) => void): boolean {
  const webApp = getWebApp();
  if (!webApp || typeof webApp.openInvoice !== 'function') return false;
  try {
    webApp.openInvoice(url, callback);
    return true;
  } catch {
    return false;
  }
}

/** Открывает ссылку t.me через Telegram (или новую вкладку в обычном браузере). */
export function openTelegramLink(url: string): void {
  const webApp = getWebApp();
  if (webApp && typeof webApp.openTelegramLink === 'function') {
    try {
      webApp.openTelegramLink(url);
      return;
    } catch {
      // fallback ниже
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function initTelegram(): void {
  const webApp = getWebApp();
  if (!webApp) return;
  try {
    webApp.ready();
    webApp.expand();
    webApp.setHeaderColor?.(BG_COLOR);
    webApp.setBackgroundColor?.(BG_COLOR);
    webApp.disableVerticalSwipes?.();
  } catch {
    // Старые версии Telegram могут не знать части методов — это не критично.
  }
}

export type HapticKind = 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'warning' | 'select';

export function haptic(kind: HapticKind = 'light'): void {
  const feedback = getWebApp()?.HapticFeedback;
  if (!feedback) return;
  try {
    if (kind === 'success' || kind === 'error' || kind === 'warning') feedback.notificationOccurred(kind);
    else if (kind === 'select') feedback.selectionChanged();
    else feedback.impactOccurred(kind);
  } catch {
    // Гептика — необязательное украшение.
  }
}

/** Показывает системную кнопку «Назад» в Telegram, пока экран открыт. */
export function useTelegramBack(visible: boolean, onBack: () => void): void {
  const handlerRef = useRef(onBack);
  handlerRef.current = onBack;
  useEffect(() => {
    const button = getWebApp()?.BackButton;
    if (!visible || !button || typeof button.show !== 'function' || typeof button.onClick !== 'function') return;
    const handler = () => handlerRef.current();
    try {
      button.onClick(handler);
      button.show();
    } catch {
      return;
    }
    return () => {
      try {
        button.offClick?.(handler);
        button.hide?.();
      } catch {
        // Кнопка «Назад» могла стать недоступной при закрытии WebView.
      }
    };
  }, [visible]);
}

/** Имя демо-пользователя для локального запуска вне Telegram. */
export function getDemoUser(): string {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('user');
    if (fromUrl) {
      const clean = fromUrl.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24);
      if (clean) {
        window.localStorage.setItem(DEMO_USER_KEY, clean);
        return clean;
      }
    }
    return window.localStorage.getItem(DEMO_USER_KEY) || 'demo';
  } catch {
    return 'demo';
  }
}

/**
 * Имя для демо-режима (аналог first_name из Telegram): можно задать в адресе `?name=Иван`.
 * В настоящем Telegram всегда используется first_name пользователя из initData.
 */
export function getDemoName(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('name');
    if (fromUrl) {
      const clean = fromUrl.trim().replace(/\s+/g, ' ').slice(0, 64);
      if (clean) {
        window.localStorage.setItem(DEMO_NAME_KEY, clean);
        return clean;
      }
    }
    if (params.get('user')) {
      window.localStorage.removeItem(DEMO_NAME_KEY);
      return '';
    }
    return window.localStorage.getItem(DEMO_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function setDemoUser(user: string): void {
  const clean = user.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24) || 'demo';
  try {
    window.localStorage.setItem(DEMO_USER_KEY, clean);
    window.localStorage.removeItem(DEMO_NAME_KEY);
  } catch {
    // приватный режим — просто перезагрузимся с параметром в URL
  }
  const url = new URL(window.location.href);
  url.searchParams.set('user', clean);
  window.location.href = url.toString();
}
