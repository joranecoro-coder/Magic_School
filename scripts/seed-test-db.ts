import fs from 'node:fs';
import path from 'node:path';
import { buildContext } from '../server/context';
import { ensureDemoSeed } from '../server/seed';

// Создаёт свежую тестовую базу с учениками и очками для проверки Кубка.
// Использование: npm run db:test-seed [путь к файлу базы]
const target = path.resolve(process.cwd(), process.argv[2] ?? './data/academy.test.sqlite');

for (const suffix of ['', '-wal', '-shm']) {
  const file = `${target}${suffix}`;
  if (fs.existsSync(file)) fs.rmSync(file);
}

const ctx = buildContext({ dbPath: target, demoMode: true, demoSeed: true });
try {
  ensureDemoSeed(ctx);
  ctx.db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  const summary = ctx.db
    .prepare(
      `SELECT p.house_slug AS house,
              COUNT(DISTINCT p.id) AS members,
              SUM(pl.delta) AS points
         FROM players p
         JOIN point_ledger pl ON pl.player_id = p.id
        GROUP BY p.house_slug
        ORDER BY points DESC, house ASC`,
    )
    .all();
  console.log(`Тестовая база создана: ${target}`);
  console.table(summary);
} finally {
  ctx.db.close();
}
