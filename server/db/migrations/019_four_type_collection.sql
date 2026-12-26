-- 019_four_type_collection.sql — коллекция 4 типов (мётлы, артефакты, питомцы, гримуары).
-- Сохраняем открытые предметы, экипировку и историю сундуков: удалённые и переименованные
-- ID заменяются ближайшими по смыслу предметами того же типа и редкости.

CREATE TEMP TABLE item_remap (
  old_id TEXT PRIMARY KEY,
  new_id TEXT NOT NULL
);

INSERT INTO item_remap (old_id, new_id) VALUES
  -- Мётлы
  ('broom-copper', 'broom-azure'),
  ('broom-sun', 'broom-starfall'),
  ('broom-crown', 'broom-void'),
  -- Артефакты
  ('artifact-mirror', 'artifact-sextant'),
  ('artifact-mythic-heart', 'artifact-mythic-crown'),
  ('artifact-mythic-comet', 'artifact-mythic-eye'),
  -- Питомцы
  ('pet-common-sparrow', 'pet-heather-toad'),
  ('pet-glass-swallow', 'pet-ink-weaver'),
  ('pet-frost-fox', 'pet-ink-weaver'),
  ('pet-mint-frog', 'pet-ink-weaver'),
  ('pet-celestial-dragon', 'pet-star-ray'),
  ('pet-emerald-serpent', 'pet-star-ray');

-- Открытые предметы: сливаем с существующими, оставляя самую раннюю дату открытия.
INSERT OR IGNORE INTO user_collection (player_id, item_id, unlocked_at)
SELECT uc.player_id, m.new_id, MIN(uc.unlocked_at)
  FROM user_collection uc
  JOIN item_remap m ON m.old_id = uc.item_id
 GROUP BY uc.player_id, m.new_id;

DELETE FROM user_collection WHERE item_id IN (SELECT old_id FROM item_remap);

-- Экипировка: заменяем ID в том же слоте.
UPDATE equipment
   SET item_id = (SELECT m.new_id FROM item_remap m WHERE m.old_id = equipment.item_id)
 WHERE item_id IN (SELECT old_id FROM item_remap);

-- История открытых сундуков.
UPDATE player_chests
   SET item_id = (SELECT m.new_id FROM item_remap m WHERE m.old_id = player_chests.item_id)
 WHERE item_id IN (SELECT old_id FROM item_remap);

-- Устаревшая таблица inventory (на случай, если в ней остались записи).
INSERT OR IGNORE INTO inventory (player_id, item_id, quantity, first_acquired_at, last_acquired_at)
SELECT i.player_id, m.new_id, SUM(i.quantity), MIN(i.first_acquired_at), MAX(i.last_acquired_at)
  FROM inventory i
  JOIN item_remap m ON m.old_id = i.item_id
 GROUP BY i.player_id, m.new_id;

DELETE FROM inventory WHERE item_id IN (SELECT old_id FROM item_remap);

DROP TABLE item_remap;
