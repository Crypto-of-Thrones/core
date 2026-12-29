import { mintPower, isMint200, GEAR, GEAR_SLOTS, GEAR_POWER, GEAR_REPAIR, GEAR_WEAR_FROM, DUNGEON, RARITIES, HEROES, JEWELRY, JEWEL_SLOTS, BATTLE, EXPEDITION, MARKET } from './data.js';
import { trainedMark } from './training.js';
import { FORGE_MAX, forgeBonus, forgeLevelOf, rushPrice } from './expedition.js';
import { t } from './i18nsafe.js';
import { horseBonus, horsePower, mountOf, isMercKey } from './horses.js';

export const SLOTS = Object.keys(GEAR_SLOTS);

export const GEAR_UPGRADE = {
  levels: [1000, 1000, 1000],
  size: 2,
  max: FORGE_MAX,
  slots: 2,
  hours: { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5, mythic: 6 },
  tierMult: 2,
  cost: { common: 5, uncommon: 10, rare: 15, epic: 20, legendary: 25, mythic: 30 },
};

export const GEAR_UPGRADE_PAID_FROM = Date.UTC(2026, 11, 10, 12, 0);

export const upgradeMergePrice = (rarity, ts) => (ts >= GEAR_UPGRADE_PAID_FROM ? GEAR_UPGRADE.cost[rarity] || 0 : 0);

export const upgradeLevelOf = (g) => Math.min(GEAR_UPGRADE.levels.length, Math.max(0, Math.floor(Number(g?.upgradeLevel)) || 0));

export const isId = (x) => typeof x === 'string' && !!x;

export const normalizeUpgrades = (list) => (Array.isArray(list) ? list : [])
  .filter((j) => j && isId(j.id) && SLOTS.includes(j.slot) && RARITIES[j.rarity] && Number.isSafeInteger(j.to) && j.to >= 1
    && j.to <= GEAR_UPGRADE.max && Number.isSafeInteger(j.start) && Number.isSafeInteger(j.end))
  .slice(0, GEAR_UPGRADE.slots)
  .map(({ id, slot, rarity, to, start, end }) => ({ id, slot, rarity, to, start, end }));

export const JEWEL_KEYS = Object.keys(JEWEL_SLOTS);

export const ALL_SLOTS = [...SLOTS, ...JEWEL_KEYS];

export const isJewel = (pieceOrSlot) => !!JEWEL_SLOTS[typeof pieceOrSlot === 'string' ? pieceOrSlot : pieceOrSlot?.slot];

export const tierPlate = (piece) => (isJewel(piece) || forgeLevelOf(piece?.forge) ? `<i class="gr-tier" aria-hidden="true">T${forgeLevelOf(piece.forge)}</i>` : '');

const ORDER = Object.keys(RARITIES);

export const gearDef = (piece) => {
  const d = GEAR[piece?.slot]?.[piece?.rarity] || JEWELRY[piece?.slot]?.[piece?.rarity] || null;
  if (!piece?.forge || !d) return d;
  if (isJewel(piece)) return forgeBonus(d, piece.forge);
  const m = GEAR_UPGRADE.tierMult ** forgeLevelOf(piece.forge);
  return { ...d, atk: d.atk * m, def: d.def * m, hp: d.hp * m };
};


export const GEAR_LIFE_MS = GEAR_REPAIR.days * 86400e3;

export function wearLeft(p, worn = false, now = Date.now()) {
  if (!SLOTS.includes(p?.slot)) return GEAR_LIFE_MS;
  const clamp = (ms) => Math.max(0, Math.min(GEAR_LIFE_MS, ms));
  const kept = Number.isFinite(p.left) ? clamp(p.left) : GEAR_LIFE_MS;
  if (!worn && !Number.isFinite(p.brk)) return kept;
  return clamp((Number.isFinite(p.brk) ? p.brk : GEAR_WEAR_FROM + kept) - Math.max(now, GEAR_WEAR_FROM));
}

export function wearPct(p, worn = false, now = Date.now()) {
  const left = wearLeft(p, worn, now);
  return left === 0 || left === GEAR_LIFE_MS ? (left ? 100 : 0) : Math.max(1, Math.min(99, Math.floor((left / GEAR_LIFE_MS) * 100)));
}

function startWear(p, now) {
  if (!SLOTS.includes(p?.slot)) return;
  p.brk = Math.max(now, GEAR_WEAR_FROM) + wearLeft(p, false, now);
  delete p.left;
}

export function stopWear(p, now = Date.now()) {
  if (!SLOTS.includes(p?.slot)) return;
  const left = wearLeft(p, true, now);
  delete p.brk;
  if (left < GEAR_LIFE_MS) p.left = left; else delete p.left;
}

export function fillWear(p, worn, now = Date.now()) {
  delete p.left;
  delete p.brk;
  if (worn) startWear(p, now);
}

export function gearRepairs(g, now = Date.now()) {
  const who = wornByTest(g);
  return (g?.items || []).map((p) => { const worn = who(p.id); return { p, left: wearLeft(p, worn !== null, now), worn }; })
    .filter((x) => x.left * 100 <= GEAR_LIFE_MS * GEAR_REPAIR.atPct)
    .sort((a, b) => a.left - b.left);
}

export function gearRepairBlock(g, ids, now = Date.now()) {
  if (!Array.isArray(ids) || !ids.length || ids.length > GEAR_REPAIR.maxPick || new Set(ids).size !== ids.length) return 'gearRepairPick';
  const own = new Map((g?.items || []).map((p) => [p.id, p]));
  if (!ids.every((id) => SLOTS.includes(own.get(id)?.slot) && GEAR_REPAIR.cost[own.get(id).rarity])) return 'gearRepairPick';
  const open = new Set(gearRepairs(g, now).map((x) => x.p.id));
  return ids.every((id) => open.has(id)) ? '' : 'gearRepairFull';
}

export const gearRepairPrice = (pieces) => pieces.reduce((s, p) => s + (GEAR_REPAIR.cost[p.rarity] || 0), 0);

export const gearArt = (slot, rarity) => `gear/${slot}_${rarity}.png`;

export const slotArt = (slot) => `gear/slot_${slot}.png`;

export function gearStatText(piece) {
  const d = gearDef(piece);
  if (!d) return '';
  return [['atk', t('gear.stat.atk', null, 'ATK')], ['def', t('gear.stat.def', null, 'DEF')], ['hp', t('gear.stat.hp', null, 'HP')]].filter(([k]) => d[k] > 0).map(([k, l]) => `+${d[k]} ${l}`).join(' ');
}

export const freshGear = () => ({ items: [], equipped: Object.fromEntries(ALL_SLOTS.map((s) => [s, null])), mercs: {}, next: 1 });

export const freshDungeon = () => ({ runs: [], next: 1, found: Object.fromEntries(ORDER.map((r) => [r, 0])), rest: [] });

export function normalizeGear(g) {
  const out = freshGear();
  if (!g || typeof g !== 'object') return out;
  const seen = new Set();
  if (Array.isArray(g.items)) {
    for (const p of g.items) {
      if (!p || typeof p.id !== 'string' || seen.has(p.id) || !gearDef(p)) continue;
      seen.add(p.id);
      out.items.push({ id: p.id, slot: p.slot, rarity: p.rarity, ...(Number.isFinite(p.resaleAt) ? { resaleAt: p.resaleAt } : {}) });
      const lvl = forgeLevelOf(p.forge);
      if (lvl) out.items.at(-1).forge = lvl;
      if (SLOTS.includes(p.slot)) for (const k of ['brk', 'left']) if (Number.isFinite(p[k]) && p[k] >= 0) out.items.at(-1)[k] = p[k];
    }
  }
  for (const s of ALL_SLOTS) {
    const id = g.equipped?.[s];
    if (out.items.some((p) => p.id === id && p.slot === s)) out.equipped[s] = id;
  }
  const worn = new Set(Object.values(out.equipped).filter(Boolean));
  for (const [mid, slots] of Object.entries(g.mercs && typeof g.mercs === 'object' ? g.mercs : {})) {
    if (!isMercKey(mid) || !slots || typeof slots !== 'object') continue;
    const keep = {};
    for (const s of ALL_SLOTS) {
      const id = slots[s];
      if (!worn.has(id) && out.items.some((p) => p.id === id && p.slot === s)) { keep[s] = id; worn.add(id); }
    }
    if (Object.keys(keep).length) out.mercs[mid] = keep;
  }
  const level = upgradeLevelOf(g);
  if (level) out.upgradeLevel = level;
  const jobs = normalizeUpgrades(g.upgrades);
  if (jobs.length) out.upgrades = jobs;
  const n = Math.floor(Number(g.next));
  out.next = Number.isFinite(n) && n > 0 ? n : 1;
  for (const p of [...out.items, ...(out.upgrades || [])]) { const k = Number(p.id.replace(/^g/, '')); if (Number.isFinite(k) && k >= out.next) out.next = k + 1; }
  return out;
}

export function normalizeDungeon(d, restore = () => {}) {
  const out = freshDungeon();
  if (!d || typeof d !== 'object') return out;
  if (Array.isArray(d.runs)) {
    for (const r of d.runs) {
      const party = Array.isArray(r?.party) ? r.party.filter((x) => x && HEROES[x.key]) : [];
      const ok = r && DUNGEON.paths.some((t) => t.key === r.path) && Number.isFinite(r.start) && Number.isFinite(r.end) && r.end >= r.start && party.length;
      if (!ok) { if (party.length) restore(party); continue; }
      const due = Number.isFinite(r.due) && r.due >= r.end ? { due: r.due } : {};
      out.runs.push({ id: String(r.id), path: r.path, start: r.start, end: r.end, ...due, luck: clampLuck(Number(r.luck) || 0), party });
    }
  }
  const n = Math.floor(Number(d.next));
  out.next = Number.isFinite(n) && n > 0 ? n : out.runs.length + 1;
  for (const r of out.runs) { const k = Number(r.id.replace(/^d/, '')); if (Number.isFinite(k) && k >= out.next) out.next = k + 1; }
  for (const r of ORDER) { const v = Math.floor(Number(d.found?.[r])); if (Number.isFinite(v) && v > 0) out.found[r] = v; }
  out.rest = (Array.isArray(d.rest) ? d.rest : []).filter((x) => Number.isFinite(x) && x > 0).slice(-DUNGEON.runs);
  return out;
}

export const pathOf = (key) => DUNGEON.paths.find((t) => t.key === key) || null;

const clampLuck = (l) => Math.max(0, Math.min(DUNGEON.maxLuck, l));

export const canExplore = (merc) => !!merc && !!HEROES[merc.key] && !merc.trial && !merc.joust && !isMint200(merc);

export const onHunt = (merc) => merc?.status === 'work';

export const strongestIds = (mercs, max, powerOf, blocked = () => false) => mercs
  .filter((m) => !blocked(m))
  .map((m, i) => [m, powerOf(m), i])
  .sort((a, b) => b[1] - a[1] || a[2] - b[2])
  .slice(0, Math.max(0, max))
  .map(([m]) => m.id);

export function pickerOrder(mercs, powerOf) {
  const pow = new Map(mercs.map((x) => [x, powerOf(x)]));
  return mercs.sort((a, b) => onHunt(a) - onHunt(b) || pow.get(b) - pow.get(a) || ORDER.indexOf(HEROES[b.key].rarity) - ORDER.indexOf(HEROES[a.key].rarity) || b.level - a.level);
}

export function strongestPick(mercs, max, min, powerOf, blocked = () => false) {
  const ids = strongestIds(mercs.filter((m) => !onHunt(m)), max, powerOf, blocked);
  const need = Math.min(max, min) - ids.length;
  return need > 0 ? [...ids, ...strongestIds(mercs.filter(onHunt), need, powerOf, blocked)] : ids;
}

export const freshAutoRun = () => ({ on: false, path: DUNGEON.paths[0].key, pool: [] });

export function normalizeAutoRun(a) {
  const r = a && typeof a === 'object' ? a : {};
  const pool = Array.isArray(r.pool) ? [...new Set(r.pool.filter((x) => typeof x === 'string' && x))].slice(0, DUNGEON.autoPool) : [];
  return { on: r.on === true, path: pathOf(r.path) ? r.path : DUNGEON.paths[0].key, pool };
}

export function autoParty(pool, pathKey, powerOf) {
  const path = pathOf(pathKey);
  if (!path) return [];
  const ids = strongestPick([...pool], DUNGEON.party, DUNGEON.minParty, powerOf);
  if (ids.length < DUNGEON.minParty) return [];
  const power = ids.reduce((s, id) => s + powerOf(pool.find((x) => x.id === id)), 0);
  return power >= path.power ? ids : [];
}

export function partyLuck(pathKey, party) {
  const t = pathOf(pathKey);
  if (!t?.luck) return 0;
  const members = party.reduce((s, x) => s + (DUNGEON.memberLuck[HEROES[x.key]?.rarity] || 0), 0);
  return clampLuck(t.luck + members);
}

export function dropWeights(luck = 0) {
  const l = clampLuck(luck);
  const total = ORDER.reduce((s, r) => s + RARITIES[r].weight, 0);
  const w = {};
  let rest = total;
  for (const r of ORDER.slice(1)) { w[r] = RARITIES[r].weight * (1 + l); rest -= w[r]; }
  return { [ORDER[0]]: rest, ...w };
}

export function dropChances(luck = 0) {
  const w = dropWeights(luck);
  const total = Object.values(w).reduce((s, v) => s + v, 0);
  return Object.fromEntries(Object.entries(w).map(([r, v]) => [r, v / total]));
}

export function rollDropRarity(luck = 0, rng = Math.random) {
  const w = dropWeights(luck);
  let n = rng() * Object.values(w).reduce((s, v) => s + v, 0);
  for (const r of ORDER) { if ((n -= w[r]) < 0) return r; }
  return ORDER[0];
}

export function rollTreasure(luck = 0, rng = Math.random) {
  const rarity = rollDropRarity(luck, rng);
  const slot = SLOTS[Math.min(SLOTS.length - 1, Math.floor(rng() * SLOTS.length))];
  return { slot, rarity };
}

export function gearBonus(g, now = Date.now()) {
  const out = { atk: 0, def: 0, hp: 0 };
  if (!g) return out;
  for (const s of ALL_SLOTS) {
    const id = g.equipped?.[s];
    if (id == null) continue;
    const p = g.items.find((x) => x.id === id);
    const d = gearDef(p);
    if (d && wearLeft(p, true, now) > 0) { out.atk += d.atk; out.def += d.def; out.hp += d.hp; }
  }
  return out;
}

export function wornBy(g, pieceId) {
  if (!g || !pieceId) return null;
  if (Object.values(g.equipped || {}).includes(pieceId)) return 'hero';
  for (const [mid, slots] of Object.entries(g.mercs || {})) if (Object.values(slots || {}).includes(pieceId)) return mid;
  return null;
}

export function wornByTest(g) {
  const wearer = new Map();
  for (const id of Object.values(g?.equipped || {})) if (!wearer.has(id)) wearer.set(id, 'hero');
  for (const [mid, slots] of Object.entries(g?.mercs || {})) for (const id of Object.values(slots || {})) if (!wearer.has(id)) wearer.set(id, mid);
  return (pieceId) => (g && pieceId ? wearer.get(pieceId) ?? null : null);
}

export const wearerGear = (g, mercId = null) => (mercId == null || mercId === 'hero' ? g : { items: g?.items || [], equipped: (isMercKey(mercId) && g?.mercs?.[mercId]) || {} });

const badMerc = (mercId) => mercId != null && mercId !== 'hero' && !isMercKey(mercId);

export function equipPiece(g, pieceId, mercId = null, now = Date.now()) {
  if (badMerc(mercId)) return null;
  const p = g?.items?.find((x) => x.id === pieceId);
  if (!p || !ALL_SLOTS.includes(p.slot)) return null;
  if (mercId == null || mercId === 'hero') {
    const cur = g.items.find((x) => x.id === g.equipped?.[p.slot] && x.id !== p.id);
    if (cur && gearPower(gearDef(cur)) > gearPower(gearDef(p))) coolSlot(g, p.slot, now);
  }
  const prev = (mercId == null ? g.equipped : g.mercs?.[mercId])?.[p.slot];
  if (prev && prev !== p.id) stopWear(g.items.find((x) => x.id === prev), now);
  if (wornBy(g, p.id) !== null) stopWear(p, now);
  startWear(p, now);
  takeOff(g, pieceId);
  if (mercId == null) g.equipped[p.slot] = p.id;
  else { g.mercs ||= {}; (g.mercs[mercId] ||= {})[p.slot] = p.id; }
  return p;
}

export function equipBlock(g, pieceId, mercId = null, now = Date.now()) {
  if (badMerc(mercId)) return 'hero';
  const p = g?.items?.find((x) => x.id === pieceId);
  if (!p) return 'piece';
  if (wornBy(g, pieceId) !== null) return 'gearWorn';
  return (mercId == null || mercId === 'hero') && heroSlotCool(g, p.slot, now) ? 'gearCool' : '';
}

export const heroSlotCool = (g, slot, now = Date.now()) => 0;

function coolSlot(g, slot, now) {
  if (g.cool) { delete g.cool[slot]; if (!Object.keys(g.cool).length) delete g.cool; }
}

export function unequipSlot(g, slot, mercId = null, now = Date.now()) {
  if (!ALL_SLOTS.includes(slot)) return false;
  if (mercId == null) {
    if (!g?.equipped?.[slot]) return false;
    stopWear(g.items?.find((x) => x.id === g.equipped[slot]), now);
    g.equipped[slot] = null;
    coolSlot(g, slot, now);
    return true;
  }
  if (badMerc(mercId)) return false;
  const m = g?.mercs?.[mercId];
  if (!m?.[slot]) return false;
  stopWear(g.items?.find((x) => x.id === m[slot]), now);
  delete m[slot];
  if (!Object.keys(m).length) delete g.mercs[mercId];
  return true;
}

export const UNEQUIP_RARITY_MAX = 200;

export function unequipRarityPlan(g, rarity, canTake, max = UNEQUIP_RARITY_MAX) {
  const byId = new Map((g?.items || []).map((p) => [p.id, p]));
  const out = [];
  for (const [mid, slots] of Object.entries(g?.mercs || {})) {
    if (!canTake(mid)) continue;
    for (const s of SLOTS) {
      const id = slots?.[s];
      if (id && byId.get(id)?.rarity === rarity) out.push({ piece: id, slot: s, off: mid });
      if (out.length >= max) return out;
    }
  }
  return out;
}

export function unequipMercPlan(g, mercId) {
  if (mercId == null || badMerc(mercId)) return [];
  const slots = g?.mercs?.[mercId] || {};
  return ALL_SLOTS.filter((s) => slots[s]).map((s) => ({ piece: slots[s], slot: s, off: mercId }));
}

function takeOff(g, pieceId) {
  for (const s of ALL_SLOTS) if (g.equipped?.[s] === pieceId) g.equipped[s] = null;
  for (const [mid, slots] of Object.entries(g.mercs || {})) {
    for (const s of ALL_SLOTS) if (slots[s] === pieceId) delete slots[s];
    if (!Object.keys(slots).length) delete g.mercs[mid];
  }
}

export function dropMercGear(g, mercId, now = Date.now()) {
  if (!g?.mercs) return;
  if (Object.hasOwn(g.mercs, mercId)) for (const id of Object.values(g.mercs[mercId] || {})) stopWear(g.items?.find((x) => x.id === id), now);
  delete g.mercs[mercId];
}

export function pvpBonus(g, mercId, now = Date.now()) {
  const b = gearBonus(wearerGear(g, mercId), now);
  return b.atk || b.def || b.hp ? b : null;
}

export const gearPower = (b) => (b ? b.atk * GEAR_POWER.atk + b.def * GEAR_POWER.def + b.hp * GEAR_POWER.hp : 0);

export function bestGearPlan(g, mercId = null, now = Date.now()) {
  const items = g?.items || [];
  const hero = mercId == null || mercId === 'hero';
  const worn = wearerGear(g, mercId).equipped || {};
  const score = (p) => gearPower(gearDef(p));
  const wearerOf = wornByTest(g);
  const out = [];
  for (const slot of ALL_SLOTS) {
    if (hero && heroSlotCool(g, slot, now)) continue;
    const cur = items.find((x) => x.id === worn[slot]) || null;
    let best = null;
    for (const p of items) {
      if (p.slot !== slot || !gearDef(p) || wearerOf(p.id) !== null || !wearLeft(p, false, now)) continue;
      const d = best ? score(p) - score(best) : 1;
      if (d > 0 || (d === 0 && ORDER.indexOf(p.rarity) > ORDER.indexOf(best.rarity))) best = p;
    }
    const gain = best ? score(best) - (cur && wearLeft(cur, true, now) ? score(cur) : 0) : 0;
    if (gain > 0) out.push({ slot, piece: best.id, prev: cur?.id ?? null, gain });
  }
  return out;
}

export const mercPower = (hero, g, horses = null, now = Date.now()) => heroPower(hero) + gearPower(pvpBonus(g, hero.id, now)) + horsePower(horseBonus(horses, hero.id));

export const partyPowerOf = (party, g, horses = null, now = Date.now()) => party.reduce((s, h) => s + mercPower(h, g, horses, now), 0);

export const partyGearRefs = (party, g, horses = null, now = Date.now()) => {
  const rows = party.map((h) => pvpBonus(g, h.id, now));
  const rides = party.map((h) => mountOf(horses, h.id)?.rarity || null);
  return {
    ...(rows.some(Boolean) ? { gear: rows.map((b) => (b ? [b.atk, b.def, b.hp] : [0, 0, 0])) } : {}),
    ...(rides.some(Boolean) ? { horses: rides } : {}),
  };
};

export function mountedBonus(g, horses, mercId) {
  const b = pvpBonus(g, mercId);
  const m = horseBonus(horses, mercId);
  if (!m) return b;
  return { atk: (b?.atk || 0) + m.atk, def: (b?.def || 0) + m.def, hp: b?.hp || 0, spd: m.spd };
}

export const VIGIL_GEAR_TIERS = false;

export function vigilBonus(g, horses, mercId, tiers = VIGIL_GEAR_TIERS) {
  if (tiers) return mountedBonus(g, horses, mercId);
  const worn = new Set(Object.values(g?.mercs?.[mercId] || {}));
  const items = (g?.items || []).filter((p) => worn.has(p.id)).map(({ forge, ...p }) => p);
  return mountedBonus({ ...g, items }, horses, mercId);
}

export function pvpFighter(f, b, hpScale = 1) {
  if (!b) return f;
  const hp = f.hp + Math.round(b.hp * hpScale);
  return { ...f, atk: f.atk + b.atk, def: (f.def || 0) + b.def, hp, ...(f.max !== undefined ? { max: f.max + Math.round(b.hp * hpScale) } : {}), ...(b.spd ? { spd: (f.spd || 0) + b.spd } : {}) };
}

export const pvpArmor = (def) => (def > 0 ? BATTLE.armor / (BATTLE.armor + def) : 1);

export function gearedFighter(f, g, now = Date.now()) {
  const b = gearBonus(g, now);
  return { atk: f.atk + b.atk, def: f.def + b.def, hp: f.hp + b.hp };
}

export const gearMark = (n) => (n > 0 ? `<em class="gr-plus" title="${t('gear.mark.title', { n }, '+{n} from equipment')}">+${n}</em>` : '');

export const mountMark = (n) => (n > 0 ? `<em class="gr-plus" title="${t('gear.mark.mountTitle', { n }, '+{n} from the mount')}">+${n}</em>` : '');

export function riddenFighter(f, horses) {
  const m = horseBonus(horses, null);
  return m ? { ...f, atk: f.atk + m.atk, def: f.def + m.def } : f;
}

export const stakeMark = (n) => (n > 0 ? `<em class="gr-plus" title="${t('gear.mark.stakeTitle', { n }, '+{n} from the Hero Stake')}">+${n}</em>` : '');

export const wallMark = (n) => (n > 0 ? `<em class="gr-plus" title="${t('gear.mark.wallTitle', { n }, '+{n} from the wall')}">+${n}</em>` : '');

export const statSum = (total, trained, gear, mount = 0, stake = 0, wall = 0) => `<b>${total}</b>${trained > 0 || gear > 0 || mount > 0 || stake > 0 || wall > 0
  ? `<small class="st-sum">(${total - trained - gear - mount - stake - wall}${trainedMark(trained)}${gearMark(gear)}${mountMark(mount)}${stakeMark(stake)}${wallMark(wall)})</small>` : ''}`;

export function heroPower(hero) {
  const d = HEROES[hero.key];
  return Math.round((d.stats.pow * 3 + d.stats.spd + d.stats.sta * 2 + d.stats.bmb * 4 + d.stats.rng * 4) * RARITIES[d.rarity].mult * (1 + (hero.level - 1) * 0.1) * mintPower(hero));
}

export const REVEAL_MS = 1350;

export const runLeft = (run, now = Date.now()) => Math.max(0, Math.ceil((run.end - now) / 1000));

export const runDone = (run, now = Date.now()) => now >= run.end;

export const autoCollectable = (runs, now, refusedUntil = new Map(), clock = Date.now()) =>
  runs.find((r) => runDone(r, now) && !((refusedUntil.get(r.id) || 0) > clock)) || null;


export const runDue = (run) => (Number.isFinite(run?.due) ? run.due : run.end);

export const runReadyAt = (run) => runDue(run);

export const runValue = (luck = 0) => Object.entries(dropChances(luck)).reduce((s, [r, p]) => s + p * (MARKET.gearBase[r] || 0), 0);

export function runSpeedupPrice(run, now = Date.now()) {
  if (!pathOf(run?.path) || !(now < run.end) || !(run.end > run.start)) return 0;
  const hourly = rushPrice('dungeon', run.end - now);
  if (hourly !== null) return hourly;
  const { premium, minShare, step } = EXPEDITION.speedup;
  const full = runValue(run.luck || 0) * premium;
  const left = Math.min(1, Math.ceil(((run.end - now) / (run.end - run.start)) / step - 1e-9) * step);
  return Math.ceil(Math.max(left, minShare) * full);
}

export const runRests = (rest, now = Date.now()) => (Array.isArray(rest) ? rest.filter((x) => Number.isFinite(x) && x > now).sort((a, b) => a - b) : []);

export const slotsUsed = (d, now = Date.now()) => (d?.runs?.length || 0) + runRests(d?.rest, now).length;

export const runCap = (pass) => (pass === true ? DUNGEON.runs : DUNGEON.freeRuns);
