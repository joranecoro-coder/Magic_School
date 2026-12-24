import { randomInt } from 'node:crypto';
import type { AuthConfig, TelegramIdentity } from './auth';
import { loadContent, type AppContent } from './content';
import { openDatabase, type Db } from './db';
import { resolveEquipped } from './game/equipment';
import type { House, GrantedChest, MeResponse, PlayerState, PublicConfig, Stage, Wand } from '../shared/types';
import { nextDayResetAt, weekInfo } from './time';

export interface AppOptions {
  contentDir?: string;
  dbPath?: string;
  demoMode?: boolean;
  demoSeed?: boolean;
  botToken?: string;
  botUsername?: string;
  webhookSecret?: string;
  appUrl?: string;
  clock?: () => Date;
  rng?: () => number;
  maxInitDataAgeSeconds?: number;
  allowedTelegramIds?: string[];
}

export interface AppContext {
  content: AppContent;
  db: Db;
  clock: () => Date;
  rng: () => number;
  demoMode: boolean;
  demoSeed: boolean;
  botToken: string;
  botUsername: string;
  webhookSecret: string;
  appUrl: string;
  authConfig: AuthConfig;
}

export interface PlayerRow {
  id: number;
  telegram_id: string;
  username: string | null;
  first_name: string;
  display_name: string;
  character_id: string | null;
  house_slug: string | null;
  starter_wand_id: string | null;
  wand_scores_json: string | null;
  wand_confirmed_at: string | null;
  house_confirmed_at: string | null;
  sorting_scores_json: string | null;
  letter_read_at: string | null;
  onboarding_completed_at: string | null;
  dust: number;
  streak_current: number;
  streak_best: number;
  last_practice_day: string | null;
  practice_count: number;
  created_at: string;
  last_seen_at: string;
}

function envBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

const defaultClock = () => new Date();
const defaultRng = () => randomInt(0, 1_000_000_000) / 1_000_000_000;

export function buildContext(options: AppOptions = {}): AppContext {
  const isProduction = process.env.NODE_ENV === 'production';
  const demoMode = options.demoMode ?? envBool(process.env.DEMO_MODE, !isProduction);
  const demoSeed = options.demoSeed ?? (envBool(process.env.DEMO_SEED, demoMode) && demoMode);
  const botToken = options.botToken ?? process.env.TELEGRAM_BOT_TOKEN ?? '';
  const botUsername = (options.botUsername ?? process.env.TELEGRAM_BOT_USERNAME ?? '').replace(/^@/, '').trim();
  const webhookSecret = options.webhookSecret ?? process.env.TELEGRAM_WEBHOOK_SECRET ?? '';
  const appUrl = (options.appUrl ?? process.env.APP_URL ?? (isProduction ? 'http://localhost:3000' : 'http://localhost:5173')).replace(/\/+$/, '');
  const content = loadContent(options.contentDir);
  const db = openDatabase(options.dbPath ?? process.env.DATABASE_PATH ?? './data/academy.sqlite');
  const maxAge = options.maxInitDataAgeSeconds ?? 86400;
  const allowedTelegramIds = options.allowedTelegramIds ?? (process.env.ALLOWED_TELEGRAM_IDS ?? '')
    .split(/[,\s]+/)
    .map((id) => id.trim())
    .filter(Boolean);
  return {
    content,
    db,
    clock: options.clock ?? defaultClock,
    rng: options.rng ?? defaultRng,
    demoMode,
    demoSeed,
    botToken,
    botUsername,
    webhookSecret,
    appUrl,
    authConfig: { botToken, demoMode, maxAgeSeconds: maxAge, allowedTelegramIds },
  };
}

export function publicConfig(content: AppContent): PublicConfig {
  const { welcomeChestId: _w, ...rest } = content.config;
  return rest;
}

export function getPlayerById(db: Db, id: number): PlayerRow | undefined {
  return db.prepare('SELECT * FROM players WHERE id = ?').get(id) as PlayerRow | undefined;
}

const LAST_SEEN_WRITE_INTERVAL_MS = 5 * 60 * 1000;

export function getOrCreatePlayer(ctx: AppContext, identity: TelegramIdentity): PlayerRow {
  const now = ctx.clock();
  const nowIso = now.toISOString();
  const existing = ctx.db.prepare('SELECT * FROM players WHERE telegram_id = ?').get(identity.telegramId) as PlayerRow | undefined;
  if (existing) {
    const nameChanged =
      existing.username !== identity.username ||
      existing.first_name !== identity.firstName ||
      existing.display_name !== identity.firstName;
    const lastSeenMs = new Date(existing.last_seen_at).getTime();
    const lastSeenStale = !Number.isFinite(lastSeenMs) || now.getTime() - lastSeenMs >= LAST_SEEN_WRITE_INTERVAL_MS;
    if (nameChanged || lastSeenStale) {
      ctx.db
        .prepare('UPDATE players SET username = ?, first_name = ?, display_name = ?, last_seen_at = ? WHERE id = ?')
        .run(identity.username, identity.firstName, identity.firstName, nowIso, existing.id);
      return {
        ...existing,
        username: identity.username,
        first_name: identity.firstName,
        display_name: identity.firstName,
        last_seen_at: nowIso,
      };
    }
    return existing;
  }
  const info = ctx.db
    .prepare(
      `INSERT INTO players (telegram_id, username, first_name, display_name, created_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(identity.telegramId, identity.username, identity.firstName, identity.firstName, nowIso, nowIso);
  return getPlayerById(ctx.db, Number(info.lastInsertRowid))!;
}

export function stageOf(player: PlayerRow): Stage {
  if (!player.letter_read_at) return 'letter';
  // Сначала палочка и распределение, затем ученик выбирается уже в цветах своего дома.
  if (!player.starter_wand_id) return 'wand_test';
  if (!player.wand_confirmed_at) return 'wand_result';
  if (!player.house_slug) return 'sorting_test';
  if (!player.house_confirmed_at) return 'sorting_result';
  if (!player.character_id) return 'character';
  return 'ready';
}

export function toPlayerState(player: PlayerRow, personalPoints = 0): PlayerState {
  return {
    id: player.id,
    firstName: player.first_name,
    username: player.username,
    displayName: player.display_name,
    characterId: player.character_id,
    houseSlug: (player.house_slug as PlayerState['houseSlug']) ?? null,
    stage: stageOf(player),
    starterWandId: player.starter_wand_id,
    dust: player.dust,
    streakCurrent: player.streak_current,
    streakBest: player.streak_best,
    lastPracticeDay: player.last_practice_day,
    practiceCount: player.practice_count,
    personalPoints,
    createdAt: player.created_at,
  };
}

/** Личные очки игрока (включая дробные) — сумма сотых из журнала начислений. */
export function personalPointsTotal(db: Db, playerId: number, weekKey?: string): number {
  const row = weekKey
    ? (db
        .prepare('SELECT COALESCE(SUM(personal_delta_hundredths), 0) AS total FROM point_ledger WHERE player_id = ? AND week_key = ?')
        .get(playerId, weekKey) as { total: number })
    : (db
        .prepare('SELECT COALESCE(SUM(personal_delta_hundredths), 0) AS total FROM point_ledger WHERE player_id = ?')
        .get(playerId) as { total: number });
  return Number(row.total) / 100;
}

/** Отмечает заход ученика в приложение один раз за игровой день. */
export function recordDailyActivity(ctx: AppContext, player: PlayerRow): void {
  if (!player.house_slug || stageOf(player) !== 'ready') return;
  const now = ctx.clock();
  const info = weekInfo(now, ctx.content.config.timezone);
  ctx.db
    .prepare(
      `INSERT OR IGNORE INTO daily_activity (player_id, activity_day, week_key, house_slug, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(player.id, info.gameDay, info.weekKey, player.house_slug, now.toISOString());
}

export function unopenedChestsCount(db: Db, playerId: number): number {
  const row = db.prepare('SELECT COUNT(*) AS count FROM player_chests WHERE player_id = ? AND opened_at IS NULL').get(playerId) as { count: number };
  return Number(row.count);
}

export function houseForPlayer(ctx: AppContext, player: PlayerRow): House | null {
  return player.house_slug ? (ctx.content.houseBySlug.get(player.house_slug as House['slug']) ?? null) : null;
}

export function starterWandForPlayer(ctx: AppContext, player: PlayerRow): Wand | null {
  return player.starter_wand_id ? (ctx.content.wandById.get(player.starter_wand_id) ?? null) : null;
}

export function buildMe(ctx: AppContext, player: PlayerRow): MeResponse {
  const now = ctx.clock();
  const info = weekInfo(now, ctx.content.config.timezone);
  return {
    player: toPlayerState(player, personalPointsTotal(ctx.db, player.id)),
    house: houseForPlayer(ctx, player),
    starterWand: starterWandForPlayer(ctx, player),
    character: player.character_id ? (ctx.content.characterById.get(player.character_id) ?? null) : null,
    characters: ctx.content.characters,
    equipped: resolveEquipped(ctx.content, ctx.db, player.id),
    houses: ctx.content.houses,
    config: publicConfig(ctx.content),
    gameDay: info.gameDay,
    weekKey: info.weekKey,
    resetAt: nextDayResetAt(now, ctx.content.config.timezone).toISOString(),
    unopenedChestsCount: unopenedChestsCount(ctx.db, player.id),
  };
}

export interface ChestGrantInput {
  chestId: string;
  sourceKey: string;
  sourceLabel: string;
}

/**
 * Выдаёт сундуки игроку. Должна вызываться внутри транзакции.
 * Уникальность (player_id, source_key) защищает от повторной выдачи.
 */
export function grantChests(db: Db, content: AppContent, playerId: number, grants: ChestGrantInput[], nowIso: string): GrantedChest[] {
  const granted: GrantedChest[] = [];
  const stmt = db.prepare(
    `INSERT OR IGNORE INTO player_chests (player_id, chest_id, source_key, source_label, acquired_at)
     VALUES (?, ?, ?, ?, ?)`,
  );
  for (const grant of grants) {
    const chest = content.chestById.get(grant.chestId);
    if (!chest) throw new Error(`Неизвестный сундук: ${grant.chestId}`);
    const info = stmt.run(playerId, grant.chestId, grant.sourceKey, grant.sourceLabel, nowIso);
    if (Number(info.changes) > 0) {
      granted.push({ chestId: grant.chestId, name: chest.name, sourceLabel: grant.sourceLabel });
    }
  }
  return granted;
}

export function compact<T>(items: (T | null | undefined | false)[]): T[] {
  return items.filter(Boolean) as T[];
}

export function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
