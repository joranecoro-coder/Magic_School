// Все игровые даты считаются на сервере в часовом поясе академии.
// Клиентские часы не участвуют в начислении очков и проверке попыток.

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDay(day: string): number {
  const [year, month, date] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date);
}

function formatUtcDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** YYYY-MM-DD в указанном часовом поясе. */
export function gameDay(date: Date, timeZone: string): string {
  // en-CA даёт формат YYYY-MM-DD.
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

/** Номер календарного дня (удобно для разницы дат и выбора набора вопросов). */
export function dayNumber(day: string): number {
  return Math.floor(parseDay(day) / DAY_MS);
}

export function addDays(day: string, days: number): string {
  return formatUtcDay(parseDay(day) + days * DAY_MS);
}

export function isNextDay(previousDay: string, currentDay: string): boolean {
  return dayNumber(currentDay) - dayNumber(previousDay) === 1;
}

/** Понедельник недели, в которую входит день (YYYY-MM-DD). */
export function weekStartDay(day: string): string {
  const ms = parseDay(day);
  const weekday = new Date(ms).getUTCDay(); // 0 = воскресенье
  const offset = (weekday + 6) % 7;
  return formatUtcDay(ms - offset * DAY_MS);
}

export function weekKeyForDay(day: string): string {
  return `W${weekStartDay(day)}`;
}

export function weekInfo(date: Date, timeZone: string): { gameDay: string; weekKey: string; weekStart: string; weekEnd: string } {
  const day = gameDay(date, timeZone);
  const start = weekStartDay(day);
  return { gameDay: day, weekKey: `W${start}`, weekStart: start, weekEnd: addDays(start, 6) };
}

/** Стабильный индекс набора контента по дню/неделе (циклический). */
export function cycleIndex(day: string, count: number, epochDay = '2026-01-01'): number {
  if (count <= 0) return 0;
  const diff = dayNumber(day) - dayNumber(epochDay);
  return ((diff % count) + count) % count;
}

export function weeklyCycleIndex(weekKey: string, count: number, epochMonday = '2026-01-05'): number {
  if (count <= 0) return 0;
  const monday = weekKey.startsWith('W') ? weekKey.slice(1) : weekStartDay(weekKey);
  const weeks = Math.floor((dayNumber(monday) - dayNumber(epochMonday)) / 7);
  return ((weeks % count) + count) % count;
}

export function daysBetween(fromDay: string, toDay: string): number {
  return dayNumber(toDay) - dayNumber(fromDay);
}

/** Смещение часового пояса относительно UTC в минутах для конкретного момента. */
export function timeZoneOffsetMinutes(date: Date, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts: Record<string, number> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value);
  }
  const asUtc = Date.UTC(parts.year ?? 1970, (parts.month ?? 1) - 1, parts.day ?? 1, parts.hour ?? 0, parts.minute ?? 0, parts.second ?? 0);
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60_000);
}

/** Локальное время (день YYYY-MM-DD + час 0..24) в часовом поясе → момент UTC. */
export function localTimeToUtc(day: string, hour: number, timeZone: string): Date {
  const [year, month, dateOfMonth] = day.split('-').map(Number);
  const naive = Date.UTC(year!, (month ?? 1) - 1, dateOfMonth ?? 1, hour, 0, 0);
  const firstGuess = new Date(naive - timeZoneOffsetMinutes(new Date(naive), timeZone) * 60_000);
  const refinedOffset = timeZoneOffsetMinutes(firstGuess, timeZone);
  return new Date(naive - refinedOffset * 60_000);
}

/**
 * Ближайшая полночь по времени академии (момент обновления заданий дня).
 * Учитывает смещение пояса, включая переход на летнее время.
 */
export function nextDayResetAt(date: Date, timeZone: string): Date {
  const day = gameDay(date, timeZone);
  const [year, month, dateOfMonth] = day.split('-').map(Number);
  return localTimeToUtc(formatUtcDay(Date.UTC(year!, (month ?? 1) - 1, (dateOfMonth ?? 1) + 1)), 0, timeZone);
}

export interface StudySlotInfo {
  key: string;
  slot: number;
  totalSlots: number;
  startsAt: string;
  endsAt: string;
  gameDay: string;
  weekKey: string;
}

/**
 * Текущая «пара» магических занятий: сутки делятся на равные окна по slotHours часов
 * по времени академии (по умолчанию 8 часов → 3 пары в сутки).
 */
export function studySlotInfo(date: Date, timeZone: string, slotHours: number): StudySlotInfo {
  const day = gameDay(date, timeZone);
  const totalSlots = Math.max(1, Math.round(24 / slotHours));
  const hours = 24 / totalSlots;
  const hourFormatter = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' });
  const localHour = Number(hourFormatter.format(date)) % 24;
  const slot = Math.min(totalSlots - 1, Math.max(0, Math.floor(localHour / hours)));
  const startHour = Math.round(slot * hours);
  const endHour = Math.round((slot + 1) * hours);
  const startsAt = localTimeToUtc(day, startHour, timeZone).toISOString();
  const endsAt = endHour >= 24 ? nextDayResetAt(date, timeZone).toISOString() : localTimeToUtc(day, endHour, timeZone).toISOString();
  return {
    key: `study:${day}:${slot}`,
    slot,
    totalSlots,
    startsAt,
    endsAt,
    gameDay: day,
    weekKey: weekKeyForDay(day),
  };
}
