const MONTHS_GENITIVE = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];

/** Русское склонение: plural(3, 'день', 'дня', 'дней') → 'дня'. */
export function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

export function withCount(n: number, one: string, few: string, many: string): string {
  return `${n} ${plural(n, one, few, many)}`;
}

export function daysWord(n: number): string {
  return plural(n, 'день', 'дня', 'дней');
}

export function practicesWord(n: number): string {
  return plural(n, 'практика', 'практики', 'практик');
}

/** Родительный падеж для «после»: после 1 практики, после 3 практик. */
export function practicesAfter(n: number): string {
  return `${n} ${plural(n, 'практики', 'практик', 'практик')}`;
}

export function questionsWord(n: number): string {
  return plural(n, 'вопрос', 'вопроса', 'вопросов');
}

/** 23.3 → '23,3' (средний вклад в Кубке). */
export function formatAverage(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');
}

/** 19 → '19', 9.5 → '9,5', 12.75 → '12,75' (личные очки без потери дробной части). */
export function formatPoints(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(2).replace(/0+$/, '').replace('.', ',');
}

function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
}

/** '2026-12-19' → '19 декабря, суббота' */
export function formatGameDay(day: string): string {
  const date = parseDay(day);
  return `${date.getUTCDate()} ${MONTHS_GENITIVE[date.getUTCMonth()]}, ${WEEKDAYS[date.getUTCDay()]}`;
}

/** '2026-12-19' → '19 декабря' */
export function formatDayShort(day: string): string {
  const date = parseDay(day);
  return `${date.getUTCDate()} ${MONTHS_GENITIVE[date.getUTCMonth()]}`;
}

/** '2026-12-14', '2026-12-20' → '14–20 декабря' (или с месяцами, если разные). */
export function formatWeekRange(start: string, end: string): string {
  const a = parseDay(start);
  const b = parseDay(end);
  const sameMonth = a.getUTCMonth() === b.getUTCMonth();
  if (sameMonth) return `${a.getUTCDate()}–${b.getUTCDate()} ${MONTHS_GENITIVE[b.getUTCMonth()]}`;
  return `${formatDayShort(start)} — ${formatDayShort(end)}`;
}

/** 'W2026-12-14' → '14–20 декабря' */
export function formatWeekKey(weekKey: string): string {
  const start = weekKey.startsWith('W') ? weekKey.slice(1) : weekKey;
  const date = parseDay(start);
  const end = new Date(date.getTime() + 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return formatWeekRange(start, end);
}

/** ISO-дата открытия сундука → '19 декабря, 14:05' (в локальном времени игрока). */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}, ${hh}:${mm}`;
}

/** Остаток времени до обновления: '07:42', '1 д 03:05' или '0:45'. */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours >= 24) {
    return `${Math.floor(hours / 24)} д ${String(hours % 24).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }
  if (hours > 0) return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** Процент для шансов сундука: 0.025 → '0,025%', 17.5 → '17,5%', 30 → '30%'. */
export function formatPercent(value: number): string {
  const rounded = Math.round(value * 1000) / 1000;
  return `${String(rounded).replace('.', ',')}%`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'У';
  return parts
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}
