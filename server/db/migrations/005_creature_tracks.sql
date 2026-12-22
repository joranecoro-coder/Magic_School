-- 005_creature_tracks.sql — заменяет травологию следопытством, сохраняя историю попыток.

ALTER TABLE study_attempts RENAME TO study_attempts_before_creature_tracks;

CREATE TABLE study_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  task_key TEXT NOT NULL,
  subject TEXT NOT NULL CHECK (subject IN ('spells', 'potion', 'creatures', 'astrology')),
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
  id,
  player_id,
  CASE WHEN subject = 'herbology' THEN REPLACE(task_key, ':herbology', ':creatures') ELSE task_key END,
  CASE WHEN subject = 'herbology' THEN 'creatures' ELSE subject END,
  session_key,
  game_day,
  week_key,
  score,
  max_score,
  points_awarded,
  CASE
    WHEN subject = 'herbology'
      THEN json_set(
        result_json,
        '$.subject', 'creatures',
        '$.taskKey', REPLACE(json_extract(result_json, '$.taskKey'), ':herbology', ':creatures')
      )
    ELSE result_json
  END,
  created_at
FROM study_attempts_before_creature_tracks;

DROP TABLE study_attempts_before_creature_tracks;

CREATE INDEX idx_study_attempts_player_week ON study_attempts (player_id, week_key);
CREATE INDEX idx_study_attempts_session ON study_attempts (session_key);
