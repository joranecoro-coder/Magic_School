-- 003_study.sql — магические занятия («Обучение»): попытки и очки дому за занятия.

CREATE TABLE study_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  task_key TEXT NOT NULL,
  subject TEXT NOT NULL CHECK (subject IN ('spells', 'potion', 'herbology')),
  session_key TEXT NOT NULL,
  game_day TEXT NOT NULL,
  week_key TEXT NOT NULL,
  score INTEGER NOT NULL,
  max_score INTEGER NOT NULL,
  points_awarded INTEGER NOT NULL DEFAULT 0,
  result_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (player_id, task_key)
);

CREATE INDEX idx_study_attempts_player_week ON study_attempts (player_id, week_key);
CREATE INDEX idx_study_attempts_session ON study_attempts (session_key);

-- В журнал очков добавляем причину 'study' (очки за магические занятия).
CREATE TABLE point_ledger_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  house_slug TEXT NOT NULL,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('daily', 'weekly', 'study', 'adjustment')),
  source_key TEXT NOT NULL,
  game_day TEXT NOT NULL,
  week_key TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (player_id, reason, source_key)
);

INSERT INTO point_ledger_new (id, player_id, house_slug, delta, reason, source_key, game_day, week_key, created_at)
SELECT id, player_id, house_slug, delta, reason, source_key, game_day, week_key, created_at FROM point_ledger;

DROP TABLE point_ledger;

ALTER TABLE point_ledger_new RENAME TO point_ledger;

CREATE INDEX idx_ledger_week_house ON point_ledger (week_key, house_slug);
CREATE INDEX idx_ledger_player_week ON point_ledger (player_id, week_key);
