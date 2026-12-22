-- 008_remove_creatures.sql — убирает «Следы существ» из занятий, сохраняя старые попытки в архиве.

CREATE TABLE study_attempts_archive (
  id INTEGER PRIMARY KEY,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  task_key TEXT NOT NULL,
  subject TEXT NOT NULL,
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

INSERT INTO study_attempts_archive
  (id, player_id, task_key, subject, session_key, game_day, week_key, score, max_score, points_awarded, result_json, created_at)
SELECT
  id, player_id, task_key, subject, session_key, game_day, week_key, score, max_score, points_awarded, result_json, created_at
FROM study_attempts
WHERE subject = 'creatures';

ALTER TABLE study_attempts RENAME TO study_attempts_before_remove_creatures;

CREATE TABLE study_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  task_key TEXT NOT NULL,
  subject TEXT NOT NULL CHECK (subject IN ('spells', 'potion', 'astrology')),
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

INSERT INTO study_attempts
  (id, player_id, task_key, subject, session_key, game_day, week_key, score, max_score, points_awarded, result_json, created_at)
SELECT
  id, player_id, task_key, subject, session_key, game_day, week_key, score, max_score, points_awarded, result_json, created_at
FROM study_attempts_before_remove_creatures
WHERE subject IN ('spells', 'potion', 'astrology');

DROP TABLE study_attempts_before_remove_creatures;

CREATE INDEX idx_study_attempts_player_week ON study_attempts (player_id, week_key);
CREATE INDEX idx_study_attempts_session ON study_attempts (session_key);
CREATE INDEX idx_study_attempts_archive_player_week ON study_attempts_archive (player_id, week_key);
