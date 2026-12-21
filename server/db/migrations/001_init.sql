-- 001_init.sql — базовая схема MVP.
-- Все очки, попытки, сундуки и инвентарь хранятся на сервере.
-- Клиент не может прислать себе очки, предмет или результат теста.

CREATE TABLE players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  telegram_id TEXT NOT NULL UNIQUE,
  username TEXT,
  first_name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  house_slug TEXT,
  starter_wand_id TEXT,
  wand_scores_json TEXT,
  wand_confirmed_at TEXT,
  house_confirmed_at TEXT,
  sorting_scores_json TEXT,
  letter_read_at TEXT,
  onboarding_completed_at TEXT,
  dust INTEGER NOT NULL DEFAULT 0,
  streak_current INTEGER NOT NULL DEFAULT 0,
  streak_best INTEGER NOT NULL DEFAULT 0,
  last_practice_day TEXT,
  practice_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL
);

CREATE TABLE quiz_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('daily', 'weekly')),
  quiz_key TEXT NOT NULL,
  game_day TEXT NOT NULL,
  week_key TEXT NOT NULL,
  answers_json TEXT NOT NULL,
  score INTEGER NOT NULL,
  max_score INTEGER NOT NULL,
  correct_count INTEGER NOT NULL,
  total_count INTEGER NOT NULL,
  points_awarded INTEGER NOT NULL DEFAULT 0,
  result_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX uq_attempts_daily ON quiz_attempts (player_id, quiz_key) WHERE kind = 'daily';
CREATE UNIQUE INDEX uq_attempts_weekly ON quiz_attempts (player_id, quiz_key) WHERE kind = 'weekly';
CREATE INDEX idx_attempts_player_day ON quiz_attempts (player_id, game_day);

CREATE TABLE point_ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  house_slug TEXT NOT NULL,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('daily', 'weekly', 'adjustment')),
  source_key TEXT NOT NULL,
  game_day TEXT NOT NULL,
  week_key TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (player_id, reason, source_key)
);

CREATE INDEX idx_ledger_week_house ON point_ledger (week_key, house_slug);
CREATE INDEX idx_ledger_player_week ON point_ledger (player_id, week_key);

CREATE TABLE player_chests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  chest_id TEXT NOT NULL,
  source_key TEXT NOT NULL,
  source_label TEXT NOT NULL,
  acquired_at TEXT NOT NULL,
  opened_at TEXT,
  item_id TEXT,
  UNIQUE (player_id, source_key)
);

CREATE INDEX idx_player_chests_unopened ON player_chests (player_id, opened_at);

CREATE TABLE inventory (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  first_acquired_at TEXT NOT NULL,
  last_acquired_at TEXT NOT NULL,
  PRIMARY KEY (player_id, item_id)
);

CREATE TABLE equipment (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  slot TEXT NOT NULL CHECK (slot IN ('mantle', 'wand', 'pet', 'frame')),
  item_id TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (player_id, slot)
);

CREATE TABLE chest_pity (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  chest_id TEXT NOT NULL,
  counter INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (player_id, chest_id)
);

CREATE TABLE story_choices (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  chapter_id TEXT NOT NULL,
  choice_id TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  PRIMARY KEY (player_id, chapter_id)
);
