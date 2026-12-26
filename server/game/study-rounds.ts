import { MAX_STUDY_ATTEMPTS } from '../../shared/constants';
import type { StudySubject } from '../../shared/types';
import { studySessionKey, studyTaskKey } from './study';

export interface StudyAttemptRow {
  id: number;
  task_key: string;
  session_key: string;
  attempt_number: number;
  score: number;
  result_json: string;
  created_at: string;
}

export function resolveStudyRound(
  subject: StudySubject,
  latest: StudyAttemptRow | undefined,
  cooldownHours: number,
  now: Date,
) {
  const canRetry = Boolean(latest && latest.score === 0 && latest.attempt_number < MAX_STUDY_ATTEMPTS);
  const attemptNumber = canRetry ? latest!.attempt_number + 1 : 1;
  const sessionKey = canRetry ? latest!.session_key : studySessionKey(subject, latest?.id ?? 0);
  const finished = Boolean(latest && !canRetry);
  const cooldownAt = finished
    ? new Date(new Date(latest!.created_at).getTime() + cooldownHours * 60 * 60 * 1000)
    : undefined;
  const inCooldown = Boolean(cooldownAt && Number.isFinite(cooldownAt.getTime()) && now.getTime() < cooldownAt.getTime());

  return {
    taskKey: studyTaskKey(sessionKey, subject),
    sessionKey,
    attemptNumber: inCooldown ? latest!.attempt_number : attemptNumber,
    attemptsRemaining: inCooldown ? 0 : MAX_STUDY_ATTEMPTS - attemptNumber + 1,
    status: inCooldown ? ('cooldown' as const) : ('available' as const),
    nextAvailableAt: inCooldown ? cooldownAt!.toISOString() : undefined,
  };
}
