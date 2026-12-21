-- 002_character_and_broom.sql — персонаж при поступлении и слот метлы.
-- Старые ученики, уже открывшие письмо, получают персонажа по умолчанию,
-- чтобы не проходить выбор заново.

ALTER TABLE players ADD COLUMN character_id TEXT;

UPDATE players SET character_id = 'rowan' WHERE letter_read_at IS NOT NULL;

CREATE TABLE equipment_new (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  slot TEXT NOT NULL CHECK (slot IN ('mantle', 'wand', 'broom', 'pet', 'frame')),
  item_id TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (player_id, slot)
);

INSERT INTO equipment_new (player_id, slot, item_id, updated_at)
SELECT player_id, slot, item_id, updated_at FROM equipment;

DROP TABLE equipment;

ALTER TABLE equipment_new RENAME TO equipment;
