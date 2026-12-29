import { HORSES, HORSE_POWER, HORSE_MYTHIC, mythicFarmAt } from './data.js';
import { t } from './i18nsafe.js';

export const HORSE_RARITIES = Object.keys(HORSES);

export const HORSE_SHOP_OPEN = false;

export const FUSED_HORSES = Object.freeze({ mythic: HORSE_MYTHIC });

export const horseDef = (x) => {
  const k = typeof x === 'string' ? x : x?.rarity;
  return (Object.hasOwn(HORSES, k) ? HORSES[k] : Object.hasOwn(FUSED_HORSES, k) ? FUSED_HORSES[k] : null);
};

export const mountSheetRarity = (r) => r;

export const horseRank = (r) => (Object.hasOwn(FUSED_HORSES, r) ? HORSE_RARITIES.length : HORSE_RARITIES.indexOf(r));

const artKey = (rarity) => rarity;

export const horseArt = (rarity) => `horses/horse_${artKey(rarity)}.png`;

export const horseIcon = (rarity) => `horses/horse_${artKey(rarity)}_icon.png`;

export const horseFarmOf = (x, at = Date.now()) => {
  const d = horseDef(x);
  if (!d) return 0;
  return d === HORSE_MYTHIC ? mythicFarmAt(at) : d.farm;
};

export function horseStatText(x) {
  const d = horseDef(x);
  if (!d) return '';
  const stats = [['atk', t('gear.stat.atk', null, 'ATK')], ['def', t('gear.stat.def', null, 'DEF')], ['spd', t('horses.stat.spd', null, 'SPD')]]
    .filter(([k]) => d[k] > 0).map(([k, l]) => `+${d[k]} ${l}`);
  const farm = horseFarmOf(x);
  if (farm > 0) stats.push(`+${farm}% ${t('horses.stat.farm', null, 'Farm')}`);
  return stats.join(' ');
}

export function horseFarmPct(r, mercId, at = Date.now()) {
  if (mercId == null || mercId === 'hero') return 0;
  const p = horseFarmOf(mountOf(r, mercId), at);
  return p > 0 ? p : 0;
}

export const horseFarmMult = (r, mercId, at = Date.now()) => 1 + horseFarmPct(r, mercId, at) / 100;

export function horseFarmMap(r, at = Date.now()) {
  const out = {};
  for (const mid of Object.keys(r?.mercs || {})) {
    const p = horseFarmPct(r, mid, at);
    if (p > 0) out[mid] = p;
  }
  return out;
}

export function breedFields(x) {
  const y = {};
  if (x?.sex === 'm' || x?.sex === 'f') y.sex = x.sex;
  if (Number.isSafeInteger(x?.gen) && x.gen > 0 && x.gen <= 99) y.gen = x.gen;
  if (Number.isSafeInteger(x?.bred) && x.bred > 0 && x.bred <= 99) y.bred = x.bred;
  if (Number.isSafeInteger(x?.grown) && x.grown > 0) y.grown = x.grown;
  if (isCoat(x?.coat)) y.coat = x.coat;
  if (Number.isSafeInteger(x?.level) && x.level > 1 && x.level <= 99) y.level = x.level;
  Object.assign(y, kinFields(x));
  if (x?.war === true) y.war = true;
  return y;
}

export const isKin = (k) => typeof k === 'string' && /^[A-Za-z0-9_:-]{1,140}$/.test(k);

function kinFields(x) {
  const y = {};
  if (isKin(x?.kin)) y.kin = x.kin;
  if (isKin(x?.sire)) y.sire = x.sire;
  if (isKin(x?.dam)) y.dam = x.dam;
  const gp = Array.isArray(x?.gp) ? x.gp.filter(isKin).slice(0, 4) : [];
  if (gp.length) y.gp = gp;
  return y;
}

export const COATS = 4;

const isCoat = (c) => Number.isSafeInteger(c) && c >= 0 && c < COATS;

export const foalCoat = (u) => Math.min(COATS - 1, Math.floor(((u * 2) % 1) * COATS));

export function coatOf(x) {
  if (isCoat(x?.coat)) return x.coat;
  if (!(Number.isSafeInteger(x?.gen) && x.gen > 0)) return -1;
  let h = 7;
  for (const c of String(x?.id || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % COATS;
}

export const growing = (x, now = Date.now()) => Number.isSafeInteger(x?.grown) && now < x.grown;

export const freshHorses = () => ({ items: [], hero: null, mercs: {}, next: 1 });

export function normalizeHorses(r) {
  const out = freshHorses();
  if (!r || typeof r !== 'object') return out;
  const seen = new Set();
  for (const x of Array.isArray(r.items) ? r.items : []) {
    if (!x || typeof x.id !== 'string' || seen.has(x.id) || !horseDef(x.rarity)) continue;
    seen.add(x.id);
    out.items.push({ id: x.id, rarity: x.rarity, ...breedFields(x) });
  }
  const ridden = new Set();
  if (seen.has(r.hero)) { out.hero = r.hero; ridden.add(r.hero); }
  for (const [mid, hid] of Object.entries(r.mercs && typeof r.mercs === 'object' ? r.mercs : {})) {
    if (!isMercKey(mid) || !seen.has(hid) || ridden.has(hid)) continue;
    out.mercs[mid] = hid;
    ridden.add(hid);
  }
  const n = Math.floor(Number(r.next));
  out.next = Number.isFinite(n) && n > 0 ? n : 1;
  for (const x of out.items) { const k = Number(x.id.replace(/^m/, '')); if (Number.isFinite(k) && k >= out.next) out.next = k + 1; }
  const pairs = [];
  const busy = new Set();
  for (const p of Array.isArray(r.stable) ? r.stable : []) {
    if (!p || typeof p.id !== 'string' || !seen.has(p.a) || !seen.has(p.b) || p.a === p.b || busy.has(p.a) || busy.has(p.b)) continue;
    if (!horseDef(p.rarity) || !Number.isSafeInteger(p.start) || !Number.isSafeInteger(p.end) || !Number.isSafeInteger(p.gen)) continue;
    busy.add(p.a); busy.add(p.b);
    const q = { id: p.id, a: p.a, b: p.b, rarity: p.rarity, gen: p.gen, start: p.start, end: p.end };
    if (p.sex === 'm' || p.sex === 'f') q.sex = p.sex;
    if (isCoat(p.coat)) q.coat = p.coat;
    if (typeof p.draw === 'string') q.draw = p.draw;
    if (isKin(p.sire)) q.sire = p.sire;
    if (isKin(p.dam)) q.dam = p.dam;
    if (p.war === true) q.war = true;
    pairs.push(q);
  }
  if (pairs.length || Array.isArray(r.stable)) out.stable = pairs;
  const pn = Math.floor(Number(r.pnext));
  if (Number.isFinite(pn) && pn > 1) out.pnext = pn;
  for (const p of pairs) { const k = Number(p.id.replace(/^p/, '')); if (Number.isFinite(k) && k >= (out.pnext || 1)) out.pnext = k + 1; }
  return out;
}

export function addHorse(r, rarity, extra = null) {
  const x = { id: `m${r.next++}`, rarity };
  if (extra?.sex === 'm' || extra?.sex === 'f') x.sex = extra.sex;
  if (Number.isSafeInteger(extra?.gen) && extra.gen > 0) x.gen = extra.gen;
  if (Number.isSafeInteger(extra?.grown) && extra.grown > 0) x.grown = extra.grown;
  if (isCoat(extra?.coat)) x.coat = extra.coat;
  const kin = kinFields(extra);
  delete kin.kin;
  Object.assign(x, kin);
  if (extra?.war === true) x.war = true;
  r.items.push(x);
  return x;
}

export const foalSex = (u) => (u < 0.5 ? 'm' : 'f');

export const inStable = (r, horseId) => !!r?.stable?.some((p) => p.a === horseId || p.b === horseId);

export const isMercKey = (x) => typeof x === 'string' && /^[A-Za-z0-9_:-]{1,64}$/.test(x)
  && x !== '__proto__' && x !== 'constructor' && x !== 'prototype';

export function riderOf(r, horseId) {
  if (!r || !horseId) return null;
  if (r.hero === horseId) return 'hero';
  for (const [mid, hid] of Object.entries(r.mercs || {})) if (hid === horseId) return mid;
  return null;
}

export function mountOf(r, mercId = null) {
  const hid = mercId == null || mercId === 'hero' ? r?.hero : isMercKey(mercId) ? r?.mercs?.[mercId] : null;
  return (hid && r.items.find((x) => x.id === hid)) || null;
}

export function mountHorse(r, horseId, mercId = null, now = Date.now()) {
  const toHero = mercId == null || mercId === 'hero';
  if (!toHero && !isMercKey(mercId)) return null;
  const x = r?.items?.find((y) => y.id === horseId);
  if (!x || inStable(r, horseId)) return null;
  if (growing(x, now)) return null;
  const cur = r.items.find((y) => y.id === r.hero && y.id !== x.id);
  if (toHero ? cur && raidScore(cur) > raidScore(x) : r.hero === x.id) coolHeroHorse(r, now);
  dismountHorse(r, horseId);
  if (mercId == null || mercId === 'hero') r.hero = x.id;
  else (r.mercs ||= {})[mercId] = x.id;
  return x;
}

const raidScore = (x) => { const d = horseDef(x); return d ? d.atk + d.def : 0; };

export function coolHeroHorse(r, now = Date.now()) {
  delete r.cool;
}

export const heroHorseCool = (r, now = Date.now()) => 0;

export function dismountHorse(r, horseId) {
  if (r.hero === horseId) r.hero = null;
  for (const [mid, hid] of Object.entries(r.mercs || {})) if (hid === horseId) delete r.mercs[mid];
}

export function dropMercHorse(r, mercId) {
  if (r?.mercs) delete r.mercs[mercId];
}

export function horseBonus(r, mercId = null) {
  const d = horseDef(mountOf(r, mercId));
  return d ? { atk: d.atk, def: d.def, spd: d.spd } : null;
}

export const horsePower = (b) => (b ? b.atk * HORSE_POWER.atk + b.def * HORSE_POWER.def + b.spd * HORSE_POWER.spd : 0);

