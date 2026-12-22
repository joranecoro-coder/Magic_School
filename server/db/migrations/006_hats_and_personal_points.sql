-- 006_hats_and_personal_points.sql — слот «Сияние» становится «Шляпой»,
-- а очки делятся на вклад факультету (delta) и личные очки с коэффициентом.

CREATE TABLE equipment_new (
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  slot TEXT NOT NULL CHECK (slot IN ('hat', 'mantle', 'wand', 'broom', 'pet')),
  item_id TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (player_id, slot)
);

INSERT INTO equipment_new (player_id, slot, item_id, updated_at)
SELECT player_id, CASE WHEN slot = 'frame' THEN 'hat' ELSE slot END, item_id, updated_at FROM equipment;

DROP TABLE equipment;

ALTER TABLE equipment_new RENAME TO equipment;

ALTER TABLE point_ledger ADD COLUMN personal_delta_hundredths INTEGER NOT NULL DEFAULT 0;

-- Старые начисления сохраняют личные очки на уровне базового вклада (×1.0).
UPDATE point_ledger SET personal_delta_hundredths = delta * 100;
