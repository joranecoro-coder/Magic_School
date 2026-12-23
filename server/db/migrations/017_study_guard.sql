-- 017_study_guard.sql — серверный старт занятия для проверки времени и удаление неиспользуемой таблицы старого интро.

CREATE TABLE IF NOT EXISTS study_sessions (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (subject IN ('potion', 'astrology')),
  task_key TEXT NOT NULL,
  started_at TEXT NOT NULL,
  PRIMARY KEY (player_id, subject)
);

DROP TABLE IF EXISTS daily_visit_intro;
