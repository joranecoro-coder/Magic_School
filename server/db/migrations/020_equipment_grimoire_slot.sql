-- 020_equipment_grimoire_slot.sql — слот «Книга» (гримуар) в гардеробе.
-- SQLite не умеет менять CHECK у существующей таблицы, поэтому пересобираем equipment
-- с сохранением всех надетых предметов игроков.

CREATE TABLE equipment_new (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  slot TEXT NOT NULL CHECK (slot IN ('broom', 'pet', 'artifact', 'grimoire')),
  item_id TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (player_id, slot)
);

INSERT INTO equipment_new (player_id, slot, item_id, updated_at)
SELECT player_id, slot, item_id, updated_at FROM equipment;

DROP TABLE equipment;

ALTER TABLE equipment_new RENAME TO equipment;
