import { SLOTS, isJewel, wornBy } from './gear.js';

export const GEAR_FUSION = {
  size: 4,
  cost: { common: 50, uncommon: 100, rare: 200, epic: 400 },
  maxPick: 48,
};

const NEXT = { common: 'uncommon', uncommon: 'rare', rare: 'epic', epic: 'legendary' };

export const FUSE_FROM = Object.keys(NEXT);

export const fuseTarget = (rarity) => NEXT[rarity] || null;

export const fuseCount = (n) => Math.floor(n / GEAR_FUSION.size);

export const fusePrice = (n, rarity) => fuseCount(n) * (GEAR_FUSION.cost[rarity] || 0);

export function pieceBlock(g, p, who = (id) => wornBy(g, id)) {
  if (!p || !SLOTS.includes(p.slot) || isJewel(p)) return 'gearFuseKind';
  if (!fuseTarget(p.rarity)) return 'gearFuseRarity';
  if (who(p.id) !== null) return 'gearFuseWorn';
  return '';
}

export function fusePickBlock(g, ids) {
  if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length) return 'gearFusePick';
  if (ids.length % GEAR_FUSION.size || ids.length > GEAR_FUSION.maxPick) return 'gearFusePick';
  const items = g?.items || [];
  const picked = ids.map((id) => items.find((p) => p.id === id));
  if (picked.some((p) => !p)) return 'gearFusePick';
  for (const p of picked) {
    const why = pieceBlock(g, p);
    if (why) return why;
  }
  if (picked.some((p) => p.rarity !== picked[0].rarity)) return 'gearFuseMixed';
  return '';
}

export const rollSlot = (u) => SLOTS[Math.min(SLOTS.length - 1, Math.max(0, Math.floor(u * SLOTS.length)))];

export const rollFuse = (rarity, n, u) => Array.from({ length: n }, (_, i) => ({ slot: rollSlot(u[i]), rarity: fuseTarget(rarity) }));
