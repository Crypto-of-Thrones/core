import { GEAR_SLOTS, GEAR_SET_FARM, GEAR_SET_FROM, GEAR_REPAIR, GEAR_WEAR_FROM } from './data.js';

export const SET_SLOTS = Object.keys(GEAR_SLOTS);

export const SET_LIFE_MS = GEAR_REPAIR.days * 86400e3;

export function breakAt(p) {
  if (!p) return -Infinity;
  if (Number.isFinite(p.brk)) return p.brk;
  return GEAR_WEAR_FROM + (Number.isFinite(p.left) ? Math.max(0, Math.min(SET_LIFE_MS, p.left)) : SET_LIFE_MS);
}

export function setRarityOf(rarities) {
  const [r] = rarities;
  return rarities.length === SET_SLOTS.length && Object.hasOwn(GEAR_SET_FARM, r) && rarities.every((x) => x === r) ? r : '';
}

function setOfPieces(pieces) {
  const rarity = setRarityOf(pieces.map((p) => p?.rarity));
  return rarity ? { rarity, until: Math.min(...pieces.map(breakAt)) } : null;
}

function wholeSets(g, at) {
  const out = {};
  if (!(at >= GEAR_SET_FROM)) return out;
  const full = Object.entries(g?.mercs || {}).filter(([, slots]) => SET_SLOTS.every((s) => slots?.[s]));
  if (!full.length) return out;
  const byId = new Map((g.items || []).map((p) => [p.id, p]));
  for (const [mid, slots] of full) {
    const set = setOfPieces(SET_SLOTS.map((s) => byId.get(slots[s])));
    if (set && set.until > at) out[mid] = { farm: GEAR_SET_FARM[set.rarity], until: set.until };
  }
  return out;
}

export function gearLegMaps(g, at = Date.now()) {
  const gearFarm = {};
  const gearUntil = {};
  for (const [mid, s] of Object.entries(wholeSets(g, at))) {
    gearFarm[mid] = s.farm;
    gearUntil[mid] = s.until;
  }
  return { gearFarm, gearUntil };
}

export const gearFarmMap = (g, at = Date.now()) => gearLegMaps(g, at).gearFarm;

function wornSet(g, mercId) {
  const slots = mercId != null && g?.mercs && Object.hasOwn(g.mercs, mercId) ? g.mercs[mercId] : null;
  if (!slots || !SET_SLOTS.every((s) => slots[s])) return null;
  return setOfPieces(SET_SLOTS.map((s) => (g.items || []).find((p) => p.id === slots[s])));
}

export function wornSetOf(g, mercId, at = Date.now()) {
  const set = wornSet(g, mercId);
  return set && set.until > at ? set.rarity : '';
}

export function setKeyOf(g, mercId, at = Date.now()) {
  if (!(at >= GEAR_SET_FROM)) return '';
  const set = wornSet(g, mercId);
  return set && set.until > at ? `${set.rarity}:${set.until}` : '';
}

export const gearFarmPct = (g, mercId, at = Date.now()) => (at >= GEAR_SET_FROM && GEAR_SET_FARM[wornSetOf(g, mercId, at)]) || 0;
