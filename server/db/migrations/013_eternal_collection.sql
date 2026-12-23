-- 013_eternal_collection.sql — вечная коллекция предметов и учёт открытий сундуков.
-- Предметы в user_collection никогда не удаляются и не сгорают.

CREATE TABLE user_collection (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  unlocked_at TEXT NOT NULL,
  PRIMARY KEY (player_id, item_id)
);

CREATE INDEX idx_user_collection_player ON user_collection (player_id);

-- Переносим старые полученные предметы (совпадающие ID останутся в коллекции).
INSERT OR IGNORE INTO user_collection (player_id, item_id, unlocked_at)
SELECT player_id, item_id, first_acquired_at FROM inventory;

CREATE INDEX idx_player_chests_purchases ON player_chests (player_id, chest_id, acquired_at);
