-- 018_daily_activity.sql — активность ученика по игровым дням для Кубка факультетов.
-- Одна запись на игрока в день; в зачёт активных участников идут все, кто заходил в приложение.

CREATE TABLE IF NOT EXISTS daily_activity (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  activity_day TEXT NOT NULL,
  week_key TEXT NOT NULL,
  house_slug TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (player_id, activity_day)
);

CREATE INDEX IF NOT EXISTS idx_daily_activity_week_house ON daily_activity (week_key, house_slug);

-- Сохраняем уже известные входы из ежедневных наград.
INSERT OR IGNORE INTO daily_activity (player_id, activity_day, week_key, house_slug, created_at)
SELECT dv.player_id, dv.visit_day, dv.week_key, p.house_slug, dv.created_at
  FROM daily_visits dv
  JOIN players p ON p.id = dv.player_id
 WHERE p.house_slug IS NOT NULL;
