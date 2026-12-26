-- 021_study_retries.sql — до трёх попыток на одно ежедневное занятие.

DROP INDEX IF EXISTS idx_study_attempts_player_week;
DROP INDEX IF EXISTS idx_study_attempts_session;

ALTER TABLE study_attempts RENAME TO study_attempts_before_retries;

CREATE TABLE study_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  task_key TEXT NOT NULL,
  subject TEXT NOT NULL CHECK (subject IN ('spells', 'potion', 'astrology')),
  session_key TEXT NOT NULL,
  attempt_number INTEGER NOT NULL DEFAULT 1 CHECK (attempt_number BETWEEN 1 AND 3),
  game_day TEXT NOT NULL,
  week_key TEXT NOT NULL,
  score INTEGER NOT NULL,
  max_score INTEGER NOT NULL,
  points_awarded INTEGER NOT NULL DEFAULT 0,
  result_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (player_id, task_key, attempt_number)
);

INSERT INTO study_attempts
  (id, player_id, task_key, subject, session_key, attempt_number, game_day, week_key, score, max_score, points_awarded, result_json, created_at)
SELECT
  id, player_id, task_key, subject, session_key, 1, game_day, week_key, score, max_score, points_awarded, result_json, created_at
FROM study_attempts_before_retries;

DROP TABLE study_attempts_before_retries;

CREATE INDEX idx_study_attempts_player_week ON study_attempts (player_id, week_key);
CREATE INDEX idx_study_attempts_session ON study_attempts (session_key);
