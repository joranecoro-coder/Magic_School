-- 015_visit_intro.sql — флаг показа первого окна с расписанием наград за вход.

CREATE TABLE daily_visit_intro (
  player_id INTEGER PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  seen_at TEXT NOT NULL
);
