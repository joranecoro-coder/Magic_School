import { randomBytes } from 'node:crypto';
import type { BindReferralResponse, HouseSlug, ReferralInvited, ReferralsResponse } from '../../shared/types';
import type { AppContext, PlayerRow } from '../context';
import type { Db } from '../db';
import { weekInfo } from '../time';

interface ReferralInvitedRow {
  invited_id: number;
  created_at: string;
  reward_granted_at: string | null;
  display_name: string;
  house_slug: string | null;
  points: number;
}

/** Все очки, которые игрок принёс своему факультету (задания, входы, награды за друзей). */
export function housePointsTotal(db: Db, playerId: number): number {
  const row = db.prepare('SELECT COALESCE(SUM(delta), 0) AS total FROM point_ledger WHERE player_id = ?').get(playerId) as {
    total: number;
  };
  return Number(row.total);
}

/** Личный код приглашения игрока. Создаётся лениво и не меняет остальной прогресс. */
export function ensureReferralCode(ctx: AppContext, playerId: number): string {
  const row = ctx.db.prepare('SELECT referral_code FROM players WHERE id = ?').get(playerId) as
    | { referral_code: string | null }
    | undefined;
  if (row?.referral_code) return row.referral_code;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = randomBytes(4).toString('hex');
    const taken = ctx.db.prepare('SELECT 1 AS ok FROM players WHERE referral_code = ?').get(code);
    if (taken) continue;
    ctx.db.prepare('UPDATE players SET referral_code = ? WHERE id = ?').run(code, playerId);
    return code;
  }
  throw new Error('Не удалось создать код приглашения');
}

/**
 * Привязывает нового игрока к пригласившему по коду.
 * Привязать можно только аккаунт без начисленных очков и ещё не привязанный ранее.
 */
export function bindReferral(ctx: AppContext, player: PlayerRow, rawCode: string): BindReferralResponse {
  const code = rawCode.trim().toLowerCase();
  if (!/^[a-z0-9_-]{4,64}$/.test(code)) return { bound: false, reason: 'unknown_code' };
  const referrer = ctx.db.prepare('SELECT id FROM players WHERE referral_code = ?').get(code) as { id: number } | undefined;
  if (!referrer) return { bound: false, reason: 'unknown_code' };
  if (referrer.id === player.id) return { bound: false, reason: 'self' };
  const existing = ctx.db.prepare('SELECT id FROM referrals WHERE invited_id = ?').get(player.id);
  if (existing) return { bound: false, reason: 'already_bound' };
  if (player.telegram_id.startsWith('seed:')) return { bound: false, reason: 'not_eligible' };
  const ledger = ctx.db.prepare('SELECT COUNT(*) AS count FROM point_ledger WHERE player_id = ?').get(player.id) as { count: number };
  if (Number(ledger.count) > 0) return { bound: false, reason: 'not_eligible' };
  const nowIso = ctx.clock().toISOString();
  ctx.db
    .prepare('INSERT INTO referrals (referrer_id, invited_id, start_param, created_at) VALUES (?, ?, ?, ?)')
    .run(referrer.id, player.id, code, nowIso);
  return { bound: true, reason: 'bound' };
}

/**
 * Отмечает приглашённого активным, когда он набрал порог очков факультету.
 * Бесплатный «Кованый» сундук начисляется не сразу, а по одному за каждых
 * `activePerChest` активных рефералов (см. POST /api/chest/open, method: free).
 */
export function maybeRewardReferrer(ctx: AppContext, invitedId: number, nowIso: string): void {
  const referral = ctx.db
    .prepare(
      `SELECT r.id, r.referrer_id, p.house_slug AS referrer_house
         FROM referrals r
         JOIN players p ON p.id = r.referrer_id
        WHERE r.invited_id = ? AND r.reward_granted_at IS NULL`,
    )
    .get(invitedId) as { id: number; referrer_id: number; referrer_house: string | null } | undefined;
  if (!referral) return;
  const { thresholdPoints, activeFriendPoints } = ctx.content.config.referral;
  if (housePointsTotal(ctx.db, invitedId) < thresholdPoints) return;
  const updated = ctx.db
    .prepare('UPDATE referrals SET reward_granted_at = ? WHERE id = ? AND reward_granted_at IS NULL')
    .run(nowIso, referral.id);
  if (Number(updated.changes) !== 1) return;
  if (!referral.referrer_house || activeFriendPoints <= 0) return;
  const info = weekInfo(ctx.clock(), ctx.content.config.timezone);
  ctx.db
    .prepare(
      `INSERT OR IGNORE INTO point_ledger
         (player_id, house_slug, delta, personal_delta_hundredths, reason, source_key, game_day, week_key, created_at)
       VALUES (?, ?, ?, ?, 'referral', ?, ?, ?, ?)`,
    )
    .run(
      referral.referrer_id,
      referral.referrer_house,
      activeFriendPoints,
      activeFriendPoints * 100,
      `referral:${invitedId}`,
      info.gameDay,
      info.weekKey,
      nowIso,
    );
}

export function buildReferralsResponse(ctx: AppContext, player: PlayerRow): ReferralsResponse {
  const code = ensureReferralCode(ctx, player.id);
  const { rewardChestId, thresholdPoints } = ctx.content.config.referral;
  const rewardChest = ctx.content.chestById.get(rewardChestId);
  const link = ctx.botUsername
    ? `https://t.me/${ctx.botUsername}?start=${code}`
    : ctx.demoMode
      ? `${ctx.appUrl}/?ref=${code}`
      : '';
  const rows = ctx.db
    .prepare(
      `SELECT r.invited_id, r.created_at, r.reward_granted_at, p.display_name, p.house_slug,
              COALESCE((SELECT SUM(pl.delta) FROM point_ledger pl WHERE pl.player_id = r.invited_id), 0) AS points
         FROM referrals r
         JOIN players p ON p.id = r.invited_id
        WHERE r.referrer_id = ?
        ORDER BY r.created_at DESC, r.id DESC`,
    )
    .all(player.id) as unknown as ReferralInvitedRow[];
  const invited: ReferralInvited[] = rows.map((row) => {
    const houseSlug = (row.house_slug as HouseSlug | null) ?? null;
    const house = houseSlug ? ctx.content.houseBySlug.get(houseSlug) : undefined;
    return {
      id: Number(row.invited_id),
      displayName: row.display_name,
      houseSlug,
      houseName: house?.name ?? null,
      points: Number(row.points),
      joinedAt: row.created_at,
      rewardGranted: Boolean(row.reward_granted_at),
      rewardGrantedAt: row.reward_granted_at,
    };
  });
  const activePerChest = ctx.content.config.referral.activePerChest;
  const activeFriendPoints = ctx.content.config.referral.activeFriendPoints;
  const activeInvitedCount = invited.filter((entry) => entry.points >= thresholdPoints).length;
  const freeChestsEarned = Math.floor(activeInvitedCount / activePerChest);
  const usedRow = ctx.db
    .prepare("SELECT COUNT(*) AS count FROM player_chests WHERE player_id = ? AND source_key LIKE 'open:free:%'")
    .get(player.id) as { count: number };
  const freeChestsUsed = Number(usedRow.count);
  return {
    code,
    link,
    thresholdPoints,
    rewardChestId,
    rewardChestName: rewardChest?.name ?? rewardChestId,
    rewardChestAccent: rewardChest?.accent ?? '#E8B45A',
    invited,
    totalInvited: invited.length,
    rewardedCount: invited.filter((entry) => entry.rewardGranted).length,
    activePerChest,
    activeFriendPoints,
    activeInvitedCount,
    freeChestsEarned,
    freeChestsUsed,
    freeChestsAvailable: Math.max(0, freeChestsEarned - freeChestsUsed),
  };
}
