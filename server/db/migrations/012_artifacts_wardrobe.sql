-- 012_artifacts_wardrobe.sql — гардероб без шляп и мантий:
-- слоты «метла», «питомец» и «артефакт»; палочка одна на игрока и в слотах не хранится.

CREATE TABLE equipment_new (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  slot TEXT NOT NULL CHECK (slot IN ('broom', 'pet', 'artifact')),
  item_id TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (player_id, slot)
);

INSERT INTO equipment_new (player_id, slot, item_id, updated_at)
SELECT player_id, slot, item_id, updated_at FROM equipment WHERE slot IN ('broom', 'pet');

DROP TABLE equipment;

ALTER TABLE equipment_new RENAME TO equipment;
