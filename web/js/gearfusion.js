import { SLOTS, isJewel, wornBy, GEAR_UPGRADE, upgradeLevelOf, isId, normalizeUpgrades } from './gear.js';
import { RARITIES } from './data.js';
import { forgeLevelOf } from './expedition.js';

export { GEAR_UPGRADE, upgradeLevelOf, normalizeUpgrades };

export const GEAR_FUSION = {
  size: 4,
  cost: { common: 5, uncommon: 7.5, rare: 10, epic: 15 },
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
  if (tierOf(p) > 0) return 'gearFuseTier';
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

export function fuseGroups(slotsIn) {
  const count = Object.fromEntries(SLOTS.map((s) => [s, 0]));
  for (const s of slotsIn) count[s] += 1;
  const sure = SLOTS.flatMap((s) => Array(Math.floor(count[s] / GEAR_FUSION.size)).fill(s));
  return [...sure, ...Array(fuseCount(slotsIn.length) - sure.length).fill(null)];
}

export const rollFuse = (rarity, n, u, groups) => Array.from({ length: n }, (_, i) => ({ slot: groups?.[i] || rollSlot(u[i]), rarity: fuseTarget(rarity) }));



export const tierOf = (p) => forgeLevelOf(p?.forge);

export const upgradeLevelPrice = (level) => GEAR_UPGRADE.levels[level] || 0;

export const upgradeMs = (rarity) => (GEAR_UPGRADE.hours[rarity] || 0) * 3600e3;

export const upgradeDone = (j, now = Date.now()) => now >= j.end;

export function upgradeBlock(g, p, who = (id) => wornBy(g, id)) {
  if (!p || !SLOTS.includes(p.slot) || isJewel(p) || !RARITIES[p.rarity]) return 'gearUpKind';
  if (tierOf(p) >= GEAR_UPGRADE.max) return 'gearUpMax';
  if (who(p.id) !== null) return 'gearUpWorn';
  return '';
}

export function upgradePickBlock(g, ids, slot) {
  if (!Array.isArray(ids) || ids.length !== GEAR_UPGRADE.size || new Set(ids).size !== ids.length) return 'gearUpPick';
  const items = g?.items || [];
  const picked = ids.map((id) => items.find((p) => p.id === id));
  if (picked.some((p) => !p)) return 'gearUpPick';
  for (const p of picked) {
    const why = upgradeBlock(g, p);
    if (why) return why;
  }
  const [a] = picked;
  if (picked.some((p) => p.slot !== a.slot || p.rarity !== a.rarity || tierOf(p) !== tierOf(a))) return 'gearUpMixed';
  if ((slot ?? a.slot) !== a.slot) return 'gearUpSlot';
  const level = upgradeLevelOf(g);
  if (!level) return 'gearUpClosed';
  if (tierOf(a) + 1 > level) return 'gearUpLevel';
  if ((g?.upgrades?.length || 0) >= GEAR_UPGRADE.slots) return 'gearUpFull';
  return '';
}


export const upgradeRefsOk = (r) => !!r && Array.isArray(r.piecesIn) && r.piecesIn.length === GEAR_UPGRADE.size
  && r.piecesIn.every(isId) && new Set(r.piecesIn).size === r.piecesIn.length
  && SLOTS.includes(r.slot) && !!RARITIES[r.rarity] && Number.isSafeInteger(r.from) && r.from >= 0 && r.from < GEAR_UPGRADE.max
  && r.to === r.from + 1 && isId(r.job) && !r.piecesIn.includes(r.job)
  && Number.isSafeInteger(r.start) && Number.isSafeInteger(r.end) && r.end - r.start === upgradeMs(r.rarity);

export const upgradeCollectOk = (r) => !!r && isId(r.job) && r.pieceOut === r.job && SLOTS.includes(r.slot) && !!RARITIES[r.rarity]
  && Number.isSafeInteger(r.to) && r.to >= 1 && r.to <= GEAR_UPGRADE.max && Number.isSafeInteger(r.end);


export const SLOT_RESTATE_KINDS = Object.freeze(['gearUpgradeRevert', 'gearUpgradeSlotFix']);

export function pieceSlots(rows, ids, { minted = false, slots = SLOTS } = {}) {
  const want = new Set(ids);
  const out = new Map();
  for (const r of rows) {
    let d = r?.data;
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch { continue; } }
    if (!d || typeof d !== 'object') continue;
    if (minted && SLOT_RESTATE_KINDS.includes(r.kind ?? d.kind)) continue;
    const refs = d.refs;
    if (!refs || typeof refs !== 'object') continue;
    const put = (id, slot) => { if (want.has(id) && slots.includes(slot)) (out.get(id) || out.set(id, []).get(id)).push([r.seq, slot]); };
    const walk = (v) => {
      if (Array.isArray(v)) { v.forEach(walk); return; }
      if (!v || typeof v !== 'object') return;
      for (const k of ['id', 'piece', 'pieceOut', 'job']) if (typeof v[k] === 'string') put(v[k], v.slot);
      Object.values(v).forEach(walk);
    };
    if ((r.kind ?? d.kind) === 'marketBuy') { put(refs.got, refs.goods?.item?.slot); continue; }
    walk(refs);
    const gear = refs.granted?.gear;
    if (Array.isArray(gear)) {
      const lot = refs.item;
      if (lot && typeof lot === 'object' && lot.kind === 'gear') gear.forEach((id) => put(id, lot.slot));
      else if (!lot && gear.length && gear.length % SLOTS.length === 0) gear.forEach((id, i) => put(id, SLOTS[i % SLOTS.length]));
    }
    if (Array.isArray(refs.piecesOut) && Array.isArray(refs.results)) refs.piecesOut.forEach((id, i) => put(id, refs.results[i]?.slot));
  }
  return out;
}

export const slotMentionBefore = (found, id, seq) => (found.get(id) || []).filter(([s]) => s < seq).at(-1) ?? null;
