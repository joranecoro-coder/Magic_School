-- 009_study_progress.sql — хранит текущий уровень каждого занятия для прогрессии и 12-часового восстановления.

CREATE TABLE study_progress (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (subject IN ('spells', 'potion', 'astrology')),
  level INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (player_id, subject)
);
