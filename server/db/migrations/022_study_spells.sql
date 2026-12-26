-- 022_study_spells.sql — добавляет предмет «spells» в активные сессии ежедневных заданий.
-- study_attempts уже допускает spells (миграция 021), но study_sessions ограничивал subject двумя значениями.

ALTER TABLE study_sessions RENAME TO study_sessions_before_spells;

CREATE TABLE study_sessions (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (subject IN ('potion', 'astrology', 'spells')),
  task_key TEXT NOT NULL,
  started_at TEXT NOT NULL,
  PRIMARY KEY (player_id, subject)
);

INSERT INTO study_sessions (player_id, subject, task_key, started_at)
SELECT player_id, subject, task_key, started_at FROM study_sessions_before_spells;

DROP TABLE study_sessions_before_spells;
