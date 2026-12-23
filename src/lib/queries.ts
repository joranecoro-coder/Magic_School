import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';

export const queryKeys = {
  me: ['me'] as const,
  home: ['home'] as const,
  daily: ['daily'] as const,
  weekly: ['weekly'] as const,
  story: ['story'] as const,
  chapter: (id: string) => ['story', id] as const,
  study: ['study'] as const,
  dailyTasks: ['dailyTasks'] as const,
  houseCup: ['houseCup'] as const,
  wardrobe: ['wardrobe'] as const,
  collection: ['collection'] as const,
  referrals: ['referrals'] as const,
  wandTest: ['onboarding', 'wandTest'] as const,
  wandResult: ['onboarding', 'wandResult'] as const,
  sortingTest: ['onboarding', 'sortingTest'] as const,
  sortingResult: ['onboarding', 'sortingResult'] as const,
};

export function useMe() {
  return useQuery({ queryKey: queryKeys.me, queryFn: api.getMe, staleTime: 30_000 });
}

/** Инвалидация набора кэшей после мутации. Возвращает промис, чтобы можно было дождаться. */
export function useInvalidate() {
  const queryClient = useQueryClient();
  return (...keys: readonly (readonly unknown[])[]) =>
    Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}
