-- 010_referrals_payments.sql — реферальная программа («Друзья») и покупка сундуков за Telegram Stars.
-- Прогресс существующих игроков не затрагивается: коды приглашений выдаются лениво.

ALTER TABLE players ADD COLUMN referral_code TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_players_referral_code ON players(referral_code);

CREATE TABLE IF NOT EXISTS referrals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  referrer_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  invited_id INTEGER NOT NULL UNIQUE REFERENCES players(id) ON DELETE CASCADE,
  start_param TEXT,
  created_at TEXT NOT NULL,
  reward_granted_at TEXT,
  reward_chest_id TEXT,
  CHECK (referrer_id <> invited_id)
);

CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals(referrer_id);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  chest_id TEXT NOT NULL,
  stars INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'failed')),
  payload TEXT NOT NULL UNIQUE,
  telegram_payment_charge_id TEXT UNIQUE,
  provider_payment_charge_id TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_payments_player ON payments(player_id);
