import type {
  ApiErrorShape,
  BindReferralResponse,
  BuyChestResponse,
  ClaimDailyVisitResponse,
  CollectionResponse,
  DailyPracticeResponse,
  DailyTasksResponse,
  EquipResponse,
  EquipmentSlot,
  HomeResponse,
  MeResponse,
  OpenChestResponse,
  PaymentStatusResponse,
  PracticeResult,
  PublicQuiz,
  ReferralsResponse,
  SortingResultResponse,
  StoryChapterResponse,
  StoryChooseResponse,
  StoryListResponse,
  StudyResponse,
  StudyResult,
  StudySubject,
  StudySubmission,
  SubmitAnswerPayload,
  WardrobeResponse,
  WardrobeItem,
  WandResultResponse,
  WeeklyPracticeResponse,
  HouseCupResponse,
} from '@shared/types';
import { getDemoName, getDemoUser, getInitData } from './telegram';

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const initData = getInitData();
  if (initData) {
    headers['X-Telegram-Init-Data'] = initData;
  } else {
    headers['X-Demo-User'] = getDemoUser();
    const demoName = getDemoName();
    if (demoName) headers['X-Demo-Name'] = encodeURIComponent(demoName);
  }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Нет связи с академией. Проверь интернет и попробуй ещё раз.', 0);
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const shape = data as ApiErrorShape | null;
    const error = shape?.error;
    throw new ApiError(
      error?.code ?? 'HTTP_ERROR',
      error?.message ?? 'Что-то пошло не так. Попробуй ещё раз.',
      response.status,
      error?.details,
    );
  }
  return data as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Что-то пошло не так. Попробуй ещё раз.';
}

export const api = {
  getMe: () => request<MeResponse>('/me'),
  getHome: () => request<HomeResponse>('/home'),
  claimDailyVisit: () => request<ClaimDailyVisitResponse>('/home/visit', { method: 'POST' }),
  markVisitIntroSeen: () => request<{ introSeen: boolean }>('/home/visit/intro', { method: 'POST' }),

  // Онбординг
  readLetter: () => request<MeResponse>('/onboarding/letter/read', { method: 'POST' }),
  chooseCharacter: (characterId: string) => request<MeResponse>('/character', { method: 'POST', body: { characterId } }),
  getWandTest: () => request<{ quiz: PublicQuiz }>('/onboarding/wand'),
  submitWand: (answers: Record<string, number>) =>
    request<WandResultResponse>('/onboarding/wand/submit', { method: 'POST', body: { answers } }),
  getWandResult: () => request<WandResultResponse>('/onboarding/wand/result'),
  confirmWand: () => request<MeResponse>('/onboarding/wand/confirm', { method: 'POST' }),
  getSortingTest: () => request<{ quiz: PublicQuiz }>('/onboarding/sorting'),
  submitSorting: (answers: Record<string, number>) =>
    request<SortingResultResponse>('/onboarding/sorting/submit', { method: 'POST', body: { answers } }),
  getSortingResult: () => request<SortingResultResponse>('/onboarding/sorting/result'),
  confirmSorting: () => request<MeResponse>('/onboarding/sorting/confirm', { method: 'POST' }),

  // Практики
  getDaily: () => request<DailyPracticeResponse>('/practice/daily'),
  submitDaily: (payload: SubmitAnswerPayload) =>
    request<PracticeResult>('/practice/daily/submit', { method: 'POST', body: payload }),
  getWeekly: () => request<WeeklyPracticeResponse>('/practice/weekly'),
  submitWeekly: (payload: SubmitAnswerPayload) =>
    request<PracticeResult>('/practice/weekly/submit', { method: 'POST', body: payload }),

  // Сюжет
  getStory: () => request<StoryListResponse>('/story'),
  getChapter: (chapterId: string) => request<StoryChapterResponse>(`/story/${encodeURIComponent(chapterId)}`),
  chooseStory: (chapterId: string, choiceId: string) =>
    request<StoryChooseResponse>(`/story/${encodeURIComponent(chapterId)}/choose`, { method: 'POST', body: { choiceId } }),

  // Ежедневные задания и занятия
  getDailyTasks: () => request<DailyTasksResponse>('/daily-tasks'),
  getStudy: () => request<StudyResponse>('/study'),
  submitStudy: (subject: StudySubject, payload: StudySubmission) =>
    request<StudyResult>(`/study/${subject}/submit`, { method: 'POST', body: payload }),

  // Кубок
  getHouseCup: () => request<HouseCupResponse>('/house-cup'),

  // Гардероб и вечная коллекция
  getWardrobe: () => request<WardrobeResponse>('/wardrobe'),
  getCollection: () => request<CollectionResponse>('/wardrobe/collection'),
  openChest: (payload: { chestId?: string; chestRowId?: number; method?: 'dust' | 'stars' | 'free' }) =>
    request<OpenChestResponse>('/chest/open', { method: 'POST', body: payload }),
  equip: (slot: EquipmentSlot, itemId: string | null) =>
    request<EquipResponse>('/wardrobe/equip', { method: 'POST', body: { slot, itemId } }),

  // Покупка сундуков за Telegram Stars
  buyStarsChest: (chestId: string) => request<BuyChestResponse>('/payments/chest', { method: 'POST', body: { chestId } }),
  getPayment: (paymentId: number) => request<PaymentStatusResponse>(`/payments/${paymentId}`),

  // Картинка для шаринга / сторис
  uploadShareCard: (dataUrl: string) =>
    request<{ id: string; url: string }>('/share/image', { method: 'POST', body: { dataUrl } }),
  prepareTelegramShare: (dataUrl: string, caption: string) =>
    request<{ prepared_message_id: string; url: string }>('/share/telegram', {
      method: 'POST',
      body: { dataUrl, caption },
    }),

  // Друзья (рефералы)
  getReferrals: () => request<ReferralsResponse>('/referrals'),
  bindReferral: (code: string) => request<BindReferralResponse>('/referrals/bind', { method: 'POST', body: { code } }),
};

export type WardrobeItemDto = WardrobeItem;
