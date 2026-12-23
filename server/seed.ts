import type { HouseSlug } from '../shared/types';
import type { AppContext } from './context';
import { transaction } from './db';
import { weekInfo } from './time';

interface SeedStudent {
  key: string;
  name: string;
  house: HouseSlug;
  points: number;
}

// Демо-соседи по домам. Используются ТОЛЬКО при DEMO_MODE=true и DEMO_SEED=true,
// чтобы Кубок школы не был пустым в локальной демонстрации.
// Суммы по домам: Арденор 100 (4), Терранор 105 (3), Астровин 105 (2), Морвейн 125 (5).
// Это специально показывает разницу между суммой очков и средним вкладом.
const DEMO_STUDENTS: SeedStudent[] = [
  { key: 'miron', name: 'Мирон', house: 'vspolokh', points: 40 },
  { key: 'vera', name: 'Вера', house: 'vspolokh', points: 30 },
  { key: 'timur', name: 'Тимур', house: 'vspolokh', points: 20 },
  { key: 'galena', name: 'Гелена', house: 'vspolokh', points: 10 },
  { key: 'ulyana', name: 'Ульяна', house: 'korney', points: 50 },
  { key: 'lev', name: 'Лев', house: 'korney', points: 35 },
  { key: 'marfa', name: 'Марфа', house: 'korney', points: 20 },
  { key: 'savva', name: 'Савва', house: 'zerkala', points: 60 },
  { key: 'agata', name: 'Агата', house: 'zerkala', points: 45 },
  { key: 'lada', name: 'Лада', house: 'tumana', points: 35 },
  { key: 'elisey', name: 'Елисей', house: 'tumana', points: 30 },
  { key: 'nika', name: 'Ника', house: 'tumana', points: 25 },
  { key: 'orfey', name: 'Орфей', house: 'tumana', points: 20 },
  { key: 'vesta', name: 'Веста', house: 'tumana', points: 15 },
];

export function ensureDemoSeed(ctx: AppContext): void {
  if (!ctx.demoSeed) return;
  const info = weekInfo(ctx.clock(), ctx.content.config.timezone);
  const nowIso = ctx.clock().toISOString();

  transaction(ctx.db, () => {
    for (const student of DEMO_STUDENTS) {
      const telegramId = `seed:${student.key}`;
      let row = ctx.db.prepare('SELECT id FROM players WHERE telegram_id = ?').get(telegramId) as { id: number } | undefined;
      if (!row) {
        const infoInsert = ctx.db
          .prepare(
            `INSERT INTO players
              (telegram_id, username, first_name, display_name, character_id, house_slug, starter_wand_id, wand_confirmed_at, house_confirmed_at,
               letter_read_at, onboarding_completed_at, streak_current, streak_best, last_practice_day, practice_count, created_at, last_seen_at)
             VALUES (?, NULL, ?, ?, 'alder', ?, NULL, ?, ?, ?, ?, 1, 1, ?, 1, ?, ?)`,
          )
          .run(telegramId, student.name, student.name, student.house, nowIso, nowIso, nowIso, nowIso, info.gameDay, nowIso, nowIso);
        row = { id: Number(infoInsert.lastInsertRowid) };
      }
      const playerId = row.id;
      const attemptKey = `seed:${info.weekKey}:${student.key}`;
      const existing = ctx.db
        .prepare("SELECT id FROM quiz_attempts WHERE player_id = ? AND kind = 'daily' AND quiz_key = ?")
        .get(playerId, attemptKey);
      if (!existing) {
        ctx.db
          .prepare(
            `INSERT INTO quiz_attempts
              (player_id, kind, quiz_key, game_day, week_key, answers_json, score, max_score, correct_count, total_count, points_awarded, result_json, created_at)
             VALUES (?, 'daily', ?, ?, ?, '{}', ?, 10, 1, 3, ?, '{"seed":true}', ?)`,
          )
          .run(playerId, attemptKey, info.gameDay, info.weekKey, student.points, student.points, nowIso);
      }
      const ledgerKey = `seed:${info.weekKey}:${student.key}`;
      ctx.db
        .prepare(
          `INSERT OR IGNORE INTO point_ledger
            (player_id, house_slug, delta, personal_delta_hundredths, reason, source_key, game_day, week_key, created_at)
           VALUES (?, ?, ?, ?, 'adjustment', ?, ?, ?, ?)`,
        )
        .run(playerId, student.house, student.points, student.points * 100, ledgerKey, info.gameDay, info.weekKey, nowIso);
    }
  });
}
