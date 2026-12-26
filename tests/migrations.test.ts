import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../server/db';

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('миграции БД', () => {
  it('021_study_retries сохраняет старые попытки и разрешает повторы с тем же task_key', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'academy-migration-'));
    tempDirs.push(dir);
    const dbPath = path.join(dir, 'legacy.sqlite');
    const migrationsDir = fileURLToPath(new URL('../server/db/migrations/', import.meta.url));
    const legacyFiles = fs
      .readdirSync(migrationsDir)
      .filter((name) => name.endsWith('.sql') && name < '021_')
      .sort((a, b) => a.localeCompare(b, 'en'));

    const legacy = new DatabaseSync(dbPath);
    legacy.exec('PRAGMA foreign_keys = ON;');
    legacy.exec('CREATE TABLE schema_migrations (version TEXT PRIMARY KEY, applied_at TEXT NOT NULL);');
    const appliedAt = '2026-12-14T09:00:00.000Z';
    for (const file of legacyFiles) {
      legacy.exec(fs.readFileSync(path.join(migrationsDir, file), 'utf8'));
      legacy.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(file, appliedAt);
    }

    legacy
      .prepare(
        `INSERT INTO players (telegram_id, first_name, display_name, created_at, last_seen_at)
         VALUES ('demo:legacy', 'Legacy', 'Legacy', ?, ?)`,
      )
      .run(appliedAt, appliedAt);
    const player = legacy.prepare("SELECT id FROM players WHERE telegram_id = 'demo:legacy'").get() as { id: number };
    const taskKey = 'study2:potion:0:potion';
    const sessionKey = 'study2:potion:0';
    legacy
      .prepare(
        `INSERT INTO study_attempts
          (player_id, task_key, subject, session_key, game_day, week_key, score, max_score, points_awarded, result_json, created_at)
         VALUES (?, ?, 'potion', ?, '2026-12-14', 'W2026-12-14', 100, 100, 100, ?, ?)`,
      )
      .run(player.id, taskKey, sessionKey, JSON.stringify({ score: 100, dustAwarded: 100 }), appliedAt);
    legacy.close();

    const db = openDatabase(dbPath);
    const stored = db
      .prepare('SELECT task_key, attempt_number, score, result_json FROM study_attempts WHERE player_id = ?')
      .get(player.id) as { task_key: string; attempt_number: number; score: number; result_json: string };
    expect(stored).toMatchObject({ task_key: taskKey, attempt_number: 1, score: 100 });
    expect(JSON.parse(stored.result_json)).toMatchObject({ score: 100 });

    expect(() =>
      db
        .prepare(
          `INSERT INTO study_attempts
            (player_id, task_key, subject, session_key, attempt_number, game_day, week_key, score, max_score, points_awarded, result_json, created_at)
           VALUES (?, ?, 'potion', ?, 2, '2026-12-14', 'W2026-12-14', 75, 100, 75, '{}', ?)`,
        )
        .run(player.id, taskKey, sessionKey, appliedAt),
    ).not.toThrow();
    expect(
      (db.prepare('SELECT COUNT(*) AS count FROM study_attempts WHERE player_id = ?').get(player.id) as { count: number })
        .count,
    ).toBe(2);
    expect(() =>
      db
        .prepare(
          `INSERT INTO study_sessions (player_id, subject, task_key, started_at)
           VALUES (?, 'spells', 'study2:spells:0:spells', ?)`,
        )
        .run(player.id, appliedAt),
    ).not.toThrow();
    db.close();
  });
});
