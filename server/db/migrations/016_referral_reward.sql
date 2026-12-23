-- 016_referral_reward.sql — награда пригласившему за активного друга (+100 очков факультету и +100 личных).

CREATE TABLE point_ledger_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  house_slug TEXT NOT NULL,
  delta INTEGER NOT NULL,
  personal_delta_hundredths INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL CHECK (reason IN ('daily', 'weekly', 'study', 'study_entry', 'referral', 'adjustment')),
  source_key TEXT NOT NULL,
  game_day TEXT NOT NULL,
  week_key TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (player_id, reason, source_key)
);

INSERT INTO point_ledger_new
  (id, player_id, house_slug, delta, personal_delta_hundredths, reason, source_key, game_day, week_key, created_at)
SELECT id, player_id, house_slug, delta, personal_delta_hundredths, reason, source_key, game_day, week_key, created_at FROM point_ledger;

DROP TABLE point_ledger;

ALTER TABLE point_ledger_new RENAME TO point_ledger;

CREATE INDEX idx_ledger_week_house ON point_ledger (week_key, house_slug);
CREATE INDEX idx_ledger_player_week ON point_ledger (player_id, week_key);
