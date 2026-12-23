-- 014_daily_visits.sql — ежедневные награды за вход (серия внутри недели).

CREATE TABLE daily_visits (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  visit_day TEXT NOT NULL,
  week_key TEXT NOT NULL,
  streak_day INTEGER NOT NULL,
  points INTEGER NOT NULL,
  chest_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (player_id, visit_day)
);

CREATE INDEX idx_daily_visits_player_week ON daily_visits (player_id, week_key);
