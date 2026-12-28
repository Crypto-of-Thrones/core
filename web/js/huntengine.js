import { DEATH_FROM, castleLifeMult, deathFarmOf, deathOf, bookFarm } from './mercdeath.js';
import { CASTLES, HEROES, HORSES, FARM, FARM_BASE_DAYS, FARM_ROI, LEVEL_MAX, CASTLE_PACE_END, castleFarmMult, castlePaceAt, maxShieldOf, mintConvert, shieldFarmMult, legMintMult, MINT_TIER, MINT200, isMint200, mythicFarmAt, GEAR_SET_FARM, GEAR_SET_FROM, FARM_DAYS_FROM, FARM_DAYS_NEXT } from './data.js';
import { isTrial } from './trial.js';
import { OIL_PAY, maxEnergyOf } from './hunt.js';
import { FIGHT_HOUR, FIGHT_DAILY } from './promos.js';
import { REALM_LIVE } from './realmlive.js';
import { restFedSec, starvingAt, hungerBarMs, hungerSlowAt, squireFeedAt, nextFoodReset, hungerMsLeft } from './homestead.js';
import { horseFarmMap } from './horses.js';
import { gearLegMaps, SET_LIFE_MS } from './gearset.js';
import { huntSpan, ruleRateOf, castlesAsOne, restStep, squirePass, squireModeOf, castleRankOf, brokenOf, hitShieldOf, stakeMultOf, PACE_DEFAULT, LIVE_FLOOR, HUNT_MULT } from './huntsim.js';

export const ENGINE_V = 1;

export const FORGIVE_UNTIL = Date.UTC(2026, 10, 23, 3);

export const FORGIVE_REVEAL_UNTIL = FORGIVE_UNTIL + 60 * 3600e3;

export const HUNGER_HUNT_FROM = Date.UTC(2026, 10, 27);

export const MINT_NO_E_FROM = Date.UTC(2026, 11, 4, 21);

export const MINT_NO_E_UNTIL = Date.UTC(2026, 11, 10, 12);

export const MINT_NO_E_AGAIN_FROM = Date.UTC(2026, 11, 11, 14);

export const mintNoEAt = (from) => (from >= MINT_NO_E_FROM && from < Math.min(MINT_NO_E_UNTIL, MINT_TIER.convertAt))
  || from >= MINT_NO_E_AGAIN_FROM;

export const CASTLE2_FROM = Date.UTC(2026, 11, 14);

export const HOLD_FARM = { pct: 10, days: 7, from: Date.UTC(2026, 11, 10) };

export function holdStartOf(withdrawals, heroes, at = Infinity) {
  let last = -Infinity;
  for (const w of Array.isArray(withdrawals) ? withdrawals : []) {
    if (w && Number.isFinite(w.t) && w.t <= at && w.status !== 'refunded' && w.status !== 'rejected') last = Math.max(last, w.t);
  }
  if (last > -Infinity) return last;
  let first = Infinity;
  for (const h of Array.isArray(heroes) ? heroes : []) if (Number.isFinite(h?.since)) first = Math.min(first, h.since);
  return first < Infinity ? first : HOLD_FARM.from;
}

export const holdFarmAt = (from, holdFrom) => from >= HOLD_FARM.from && Number.isFinite(holdFrom) && from - holdFrom >= HOLD_FARM.days * 864e5;

export const LIVE_FLOOR_UNTIL = Date.UTC(2026, 10, 13, 12);

export const VERIFIER_TYPES_FROM = Date.UTC(2026, 11, 27);
export const typesDue = (at) => Number.isFinite(at) && at >= VERIFIER_TYPES_FROM;

export const HUNT_CREDITS = Object.freeze(['chest', 'war', 'roiCut', 'roiVault', 'live.earned', 'live.war', 'schoolCut.roiCut', 'schoolCut.roiVault']);

export const creditsWhole = (refs, paths) => paths.every((path) => {
  const v = path.split('.').reduce((o, k) => o?.[k], refs);
  return v === undefined || (Number.isSafeInteger(v) && v >= 0);
});

const LEG_FLAGS = ['live', 'autoSend', 'keep', 'hunger', 'squire', 'squireRest', 'castleRarity', 'shieldFarm', 'squireFarm', 'castleFarm', 'squireKill', 'hungerHunt', 'hungerSlow', 'mintNoE'];

export const LIVE_AHEAD = Object.freeze([
  Object.freeze({ actionId: 'ac4d9e99-134b-42eb-95b5-b0fe7350861c', from: Date.UTC(2026, 10, 28, 9), chest: 2, war: 1 }),
]);

export const liveAheadOk = (actionId, from, f) => !!f && LIVE_AHEAD.some((x) => x.actionId === actionId && x.from === from && x.chest === f.chest && x.war === f.war);

export const HERO_FIELDS = ['id', 'key', 'level', 'energy', 'shield', 'status', 'castle', 'hold', 'pin', 'battery', 'since', 'trial', 'ate', 'mint', 'fedUntil', 'horseFarm', 'gearFarm', 'gearUntil', 'born', 'farmed', 'school', 'paused'];

export const FIGHT_Q = FIGHT_DAILY.step;

function withFarmPct(s, field, map) {
  const p = map ? Number(map[s.id]) : 0;
  if (Number.isFinite(p) && p > 0) s[field] = p;
  else delete s[field];
  return s;
}

function farmMultsOf(input) {
  const out = new Map();
  const pct = (p) => (Number.isFinite(p) && p > 0 ? 1 + p / 100 : 1);
  for (const h of input.heroes || []) {
    const horse = pct(h.horseFarm);
    const set = Number.isFinite(h.gearUntil) ? pct(h.gearFarm) : 1;
    if (set === 1) { if (horse !== 1) out.set(h.id, () => horse); continue; }
    const until = h.gearUntil;
    out.set(h.id, (at) => (at < until ? horse * set : horse));
  }
  return out;
}

export function heroSnap(h) {
  const out = {};
  for (const k of HERO_FIELDS) if (h[k] !== undefined) out[k] = h[k];
  if (out.school) out.school = { lid: out.school.lid, pct: out.school.pct, until: out.school.until };
  return out;
}

export function legInput(heroes, from, to, { live = false, paid, castle = -1, castle2 = -1, autoSend = true, keep = false, hunger = false, squire = false, squireFarm = false, squireKill = false, oilUntil = 0, lots = [], realm = null, horseFarm = null, gearFarm = null, gearUntil = null, holdFrom = null, pantry = 0 } = {}) {
  return {
    v: ENGINE_V,
    from,
    to,
    live: !!live,
    ...(paid === 0 ? { paid: 0 } : {}),
    realm: { emission: realm?.emission ?? REALM_LIVE.emission, index: realm?.index ?? REALM_LIVE.index },
    castle: Number.isInteger(castle) && CASTLES[castle] ? castle : -1,
    ...(Number.isInteger(castle) && CASTLES[castle] ? { castleBonus: castlePaceAt(CASTLES[castle], from) } : {}),
    ...(CASTLES[castle] && Number.isInteger(castle2) && CASTLES[castle2] && from >= CASTLE2_FROM ? { castle2, castle2Bonus: castlePaceAt(CASTLES[castle2], from) } : {}),
    farmDays: { ...(from >= FARM_DAYS_FROM ? FARM_DAYS_NEXT : realm?.farmDays || FARM.days) },
    autoSend: autoSend !== false,
    keep: !!keep,
    hunger: !!hunger,
    squire: !!squire,
    squireRest: true,
    castleRarity: true,
    shieldFarm: true,
    ...(squire && squireFarm ? { squireFarm: true } : {}),
    ...(squire && squireFarm ? { castleFarm: true } : {}),
    ...(squire && squireKill ? { squireKill: true } : {}),
    ...(hunger ? { hungerHunt: true } : {}),
    ...(hunger && hungerSlowAt(from) ? { hungerSlow: true } : {}),
    ...(!live && squire && hunger && hungerSlowAt(from) && squireFeedAt(from) && Number.isSafeInteger(pantry) && pantry > 0 ? { squireFeed: pantry } : {}),
    ...(mintNoEAt(from) ? { mintNoE: true } : {}),
    ...(heroes.length && holdFarmAt(from, holdFrom) ? { holdFarm: HOLD_FARM.pct } : {}),
    oilUntil: live && Number.isFinite(oilUntil) ? oilUntil : 0,
    lots: (lots || []).filter((l) => l && l.pool === 'farm').map((l) => ({ pool: 'farm', amount: l.amount, at: l.at })),
    heroes: heroes.map((h) => {
      const s = withFarmPct(withFarmPct(mintConvert(heroSnap(h), from), 'horseFarm', horseFarm), 'gearFarm', gearFarm);
      if (!(to > DEATH_FROM)) { delete s.born; delete s.farmed; delete s.paused; }
      return s.gearFarm !== undefined ? withFarmPct(s, 'gearUntil', gearUntil) : (delete s.gearUntil, s);
    }),
  };
}

export function castleIndexOf(castles) {
  const owned = castles?.owned || [];
  const active = castles?.active;
  if (Number.isInteger(active)) return active >= 0 && owned[active] > 0 && CASTLES[active] ? active : -1;
  for (let i = CASTLES.length - 1; i >= 0; i--) if (owned[i] > 0) return i;
  return -1;
}

export function castle2IndexOf(castles, at = Date.now()) {
  const first = castleIndexOf(castles);
  if (first < 0 || !(at >= CASTLE2_FROM)) return -1;
  const free = (i) => Number.isInteger(i) && !!CASTLES[i] && (castles.owned[i] || 0) > (i === first ? 1 : 0);
  if (free(castles.active2)) return castles.active2;
  for (let i = CASTLES.length - 1; i >= 0; i--) if (free(i)) return i;
  return -1;
}

export const castlesServing = (castles, at = Date.now()) => [castleIndexOf(castles), castle2IndexOf(castles, at)].filter((i) => i >= 0);

export const castleServingOf = (castles) => castlesAsOne(...castlesServing(castles).map((i) => CASTLES[i]));

const castlesMax = (at = Date.now()) => (at >= CASTLE2_FROM ? 2 : 1);

export const castleSpare = (castles, i) => (castles?.owned?.[i] || 0) > castlesServing(castles).filter((k) => k === i).length;

export function castleCanServe(castles, i) {
  const on = castlesServing(castles);
  return castleSpare(castles, i) && !(on.length >= castlesMax() && Math.min(...on) === i);
}

export function serveCastleIn(castles, i, best = false) {
  const on = castlesServing(castles).sort((a, b) => b - a);
  const max = castlesMax();
  if (castleSpare(castles, i) && (on.length < max || !best || i > on[max - 1])) on.splice(max - 1, 1, i);
  on.sort((a, b) => b - a);
  if (on.length) castles.active = on[0];
  if (on.length > 1) castles.active2 = on[1];
}

export function legRules({ castles, squire, boosts, lots, horses, gear, withdrawals, heroes } = {}, hunger = false, at = Date.now()) {
  return {
    castle: castleIndexOf(castles),
    castle2: castle2IndexOf(castles, CASTLE2_FROM),
    autoSend: castles?.autoSend !== false,
    keep: !!boosts?.keep,
    hunger: !!hunger,
    squire: (squire?.owned || 0) > 0 && squire.on !== false,
    squireFarm: (squire?.owned || 0) > 0 && squire.on !== false && squireModeOf(squire.focus) === 'farm',
    squireKill: (squire?.owned || 0) > 0 && squire.on !== false && squireModeOf(squire.focus) === 'kill',
    oilUntil: Number.isFinite(boosts?.oil) ? boosts.oil : 0,
    lots: lots || [],
    horseFarm: horseFarmMap(horses, at),
    ...gearLegMaps(gear, at),
    holdFrom: holdStartOf(withdrawals, heroes, at),
  };
}

export function accountForecast(acct, from, to, warShare, hunger = false) {
  const heroes = (acct?.heroes || []).filter((h) => HEROES[h.key]).map((h) => (['work', 'rest', 'idle'].includes(h.status) ? h : { ...h, status: 'idle' }));
  const ids = new Set(heroes.filter((h) => h.status === 'work' && !brokenOf(h) && !isTrial(h)).map((h) => h.id));
  const realm = acct?.emission > 0 ? { emission: acct.emission, index: REALM_LIVE.index } : null;
  return forecastLeg(legInput(heroes, from, to, { live: true, ...legRules(acct, hunger, from), realm }), warShare, ids);
}

export const LEGACY_CASTLE_BONUS = Object.freeze([0, 10, 25, 40, 60, 80]);

export function castleBonusOf(input) {
  if (!(input?.castle >= 0)) return 0;
  if (input.castleBonus === undefined) return LEGACY_CASTLE_BONUS[input.castle] ?? 0;
  if (!Number.isFinite(input.castleBonus) || input.castleBonus < 0) throw new Error(`hunt engine: bad castleBonus ${input.castleBonus}`);
  return input.castleBonus;
}

export const LEGACY_PAYBACK_DAYS = Object.freeze({ common: 82, uncommon: 31.5, rare: 16.9, epic: 12.6, legendary: 9.8, mythic: 7 });

export const LEGACY_FARM_DAYS = Object.freeze(Object.fromEntries(Object.entries(FARM_BASE_DAYS).map(([r, d]) => [r, d / (FARM_BASE_DAYS[r] / (0.8 * LEGACY_PAYBACK_DAYS[r]))])));

export function farmDaysOf(input) {
  if (input?.farmDays === undefined) return LEGACY_FARM_DAYS;
  const days = input.farmDays;
  if (!days || typeof days !== 'object') throw new Error('hunt engine: bad farmDays');
  for (const r of Object.keys(FARM.days)) if (!Number.isFinite(days[r]) || days[r] <= 0) throw new Error(`hunt engine: bad farmDays.${r} ${days[r]}`);
  return days;
}

function feedStep(part, at, pantry, meals) {
  const hungry = part
    .map((h, i) => ({ h, i }))
    .filter(({ h }) => (h.status === 'rest' || h.status === 'idle') && !h.trial && !(hungerMsLeft(h, at) > 0))
    .sort((a, b) => (a.h.energy / maxEnergyOf(a.h)) - (b.h.energy / maxEnergyOf(b.h)) || a.i - b.i);
  for (const { h } of hungry) {
    if (pantry <= 0) break;
    h.fedUntil = nextFoodReset(at);
    meals.push([h.id, at]);
    pantry--;
  }
  return pantry;
}

export function runLeg(input, heroes = null, tap = null) {
  if (!input || input.v !== ENGINE_V) throw new Error(`hunt engine: unknown input version ${input?.v}`);
  const list = heroes || input.heroes.map((h) => ({ ...h }));
  const second = input.castle >= 0 && input.castle2 >= 0 ? CASTLES[input.castle2] : null;
  const castle = input.castle >= 0 ? castlesAsOne(CASTLES[input.castle], second) : null;
  const castlePay = castleFarmMult(castle && { bonus: Math.max(castleBonusOf(input), second ? input.castle2Bonus : 0) });
  const lifeMult = castleLifeMult(input.castle, second ? input.castle2 : -1, input.from);
  const heroMult = farmMultsOf(input);
  const live = !!input.live;
  const q = {};
  let at = input.from;
  let sent = 0;
  const schoolBy = {};
  const rented = list.some((h) => h.school);
  const onPay = live || tap || rented ? (x, trial, h) => {
    if (trial === 'school') schoolBy[h.id] = (schoolBy[h.id] || 0) + x;
    else if (live) {
      const k = Math.floor(at / FIGHT_Q);
      q[k] ||= [0, 0];
      q[k][trial ? 1 : 0] += x;
    }
    if (tap) tap(x, trial, h);
  } : null;
  const { keep, hunger, autoSend, lots } = input;
  const slow = hunger && input.hungerSlow === true;
  const starve = hunger && input.hungerHunt === true && !slow;
  let pantry = slow && input.squire && Number.isSafeInteger(input.squireFeed) && input.squireFeed > 0 ? input.squireFeed : 0;
  const meals = [];
  const castleRank = input.castleRarity === true ? castleRankOf(input.castleFarm === true ? 'farm' : 'rarity') : null;
  const shieldPay = input.shieldFarm === true ? shieldFarmMult : () => 1;
  const legE = input.realm?.emission ?? 1;
  const mintPay = input.mintNoE === true && legE > 0 ? (h) => (legMintMult(h) < 1 ? 1 / legE : 1) : () => 1;
  const holdPay = Number.isFinite(input.holdFarm) && input.holdFarm > 0 ? 1 + input.holdFarm / 100 : 1;
  const oilUntil = live ? input.oilUntil || 0 : 0;
  const oil = OIL_PAY / 1000;
  const farmDays = farmDaysOf(input);
  const saved = { emission: REALM_LIVE.emission, index: REALM_LIVE.index, days: FARM.days };
  REALM_LIVE.emission = input.realm?.emission ?? 1;
  REALM_LIVE.index = input.realm?.index ?? 1;
  FARM.days = farmDays;
  try {
    const run = huntSpan(list, input.from, input.to, (part, start) => {
      at = start;
      let stakeAt = -1;
      let stake = 1;
      const stakeNow = () => {
        if (stakeAt !== at) { stakeAt = at; stake = stakeMultOf(lots, part, at); }
        return stake;
      };
      return {
        ...(input.paid === 0 ? { paid: 0 } : {}), share: PACE_DEFAULT, rate: (h) => ruleRateOf(h, stakeNow() * castlePay * (heroMult.get(h.id)?.(at) ?? 1)) * shieldPay(h) * mintPay(h) * holdPay * (at < oilUntil ? oil : 1),
        rest: (dt) => {
          if (pantry > 0) pantry = feedStep(part, at, pantry, meals);
          restStep(part, dt, { castle, autoSend, keep, hunger, now: at, starve, castleRank, slow });
          at += dt * 1000;
        },
        ...(starve ? { fed: (h, dt) => restFedSec(h, true, at, dt) } : {}),
        squire: input.squire ? () => {
          const off = part.filter((h) => h.status !== 'work');
          squirePass(part, castle, input.squireRest === true, input.squireKill === true ? 'kill' : input.squireFarm === true ? 'farm' : 'rarity', starve ? (h) => starvingAt(h, true, at) : null, castleRank);
          sent += off.filter((h) => h.status === 'work').length;
        } : null,
        broken: brokenOf, hit: hitShieldOf, onPay,
        ...(input.to > DEATH_FROM || rented ? { dead: (h) => (input.to > DEATH_FROM && deathOf(h, at) !== null) || schoolOver(h, at) } : {}),
        ...(input.to > DEATH_FROM ? { book: (h, x) => bookFarm(h, x, at, lifeMult) } : {}),
      };
    });
    const out = live ? { ...run, q } : run;
    if (Object.keys(schoolBy).length) out.schoolBy = schoolBy;
    if (meals.length) out.meals = meals;
    return sent ? { ...out, sent } : out;
  } finally {
    REALM_LIVE.emission = saved.emission;
    REALM_LIVE.index = saved.index;
    FARM.days = saved.days;
  }
}

export function addQuarters(a, b) {
  for (const [k, [e, t]] of Object.entries(b || {})) {
    a[k] ||= [0, 0];
    a[k][0] += e;
    a[k][1] += t;
  }
  return a;
}

export function fightBonus(wins, q, locked) {
  let earned = 0;
  let trial = 0;
  const fight = [];
  for (const w of wins || []) {
    let e = 0;
    let t = 0;
    let quarters = 0;
    for (const [k, [qe, qt]] of Object.entries(q || {})) {
      if (Number(k) * FIGHT_Q < w.start || (Number(k) + 1) * FIGHT_Q > w.end) continue;
      quarters++;
      e += qe;
      t += qt;
    }
    const m = locked ? 0 : FIGHT_HOUR.mult - 1;
    earned += e * m;
    trial += t * m;
    fight.push({ day: w.day, round: w.round, randomness: w.randomness, signature: w.signature, secret: w.secret, commit: w.commit, seed: w.seed, start: w.start, end: w.end, quarters, bonus: e * m, ...(locked ? { locked: true } : {}) });
  }
  return { earned, trial, fight };
}

export const carryLeg = (acc, run) => ({
  earned: (acc?.earned || 0) + run.earned,
  trial: (acc?.trial || 0) + run.trial,
  ...(run.schoolBy || acc?.schoolBy ? { schoolBy: addSchool(addSchool({}, acc?.schoolBy), run.schoolBy) } : {}),
  kills: (acc?.kills || 0) + run.kills,
  fieldSec: (acc?.fieldSec || 0) + run.fieldSec,
  ...(run.q || acc?.q ? { q: addQuarters(addQuarters({}, acc?.q), run.q) } : {}),
});

export function replayHour(engine, fight = []) {
  if (!engine || engine.v !== ENGINE_V || !Array.isArray(engine.legs) || !engine.legs.length) throw new Error('hunt engine: no legs to replay');
  let acc = null;
  for (const leg of engine.legs) acc = carryLeg(acc, runLeg(leg));
  const live = !!engine.legs.at(-1).live;
  const fb = live && fight?.length ? fightBonus(fight, acc.q, !!fight[0].locked) : null;
  return {
    gross: acc.earned + (fb ? fb.earned : 0),
    trial: acc.trial + (fb ? fb.trial : 0),
    kills: acc.kills,
    fieldSec: acc.fieldSec,
    ...(acc.schoolBy ? { schoolBy: acc.schoolBy } : {}),
  };
}

function addSchool(a, b) {
  for (const [k, x] of Object.entries(b || {})) a[k] = (a[k] || 0) + x;
  return a;
}

const schoolOver = (h, at) => !!h.school && !(at < h.school.until);

export const SCHOOL_PCT = Object.freeze({ min: 25, max: 50 });

export function schoolSplit(gross, pct, mult, warShare) {
  const earned = Math.max(0, Math.floor(gross * mult * 1000));
  const war = Math.round(earned * warShare);
  const net = earned - war;
  const student = Math.floor((net * pct) / 100);
  return { earned, war, student, owner: net - student };
}

export function schoolRows(schoolBy, legs, mult, warShare) {
  const rows = [];
  for (const [id, gross] of Object.entries(schoolBy || {})) {
    let sc = null;
    for (const leg of legs || []) { sc = (leg.heroes || []).find((h) => h.id === id)?.school || null; if (sc) break; }
    if (!sc) throw new Error(`hunt engine: rented mercenary ${id} without its contract`);
    rows.push({ id, lid: sc.lid, pct: sc.pct, gross, ...schoolSplit(gross, sc.pct, mult, warShare) });
  }
  return rows;
}

export const schoolSum = (rows, k) => (Array.isArray(rows) ? rows.reduce((s, r) => s + (r?.[k] || 0), 0) : 0);

export function legEnergyBreaks(legs, left = new Map()) {
  const out = [];
  if (!Array.isArray(legs)) return out;
  for (const [i, b] of legs.entries()) {
    if (i && legs[i - 1]?.to !== b?.from) left.clear();
    if (!b || !Array.isArray(b.heroes)) continue;
    for (const h of b.heroes) {
      const was = left.get(h?.id);
      if (was && was.energy !== h.energy && !(Math.abs(was.energy - h.energy) <= was.eps)) out.push({ leg: i, id: h.id, at: b.from, since: was.at, eps: was.eps });
    }
    if (i + 1 < legs.length) legEnergyAfter(b, left);
  }
  return out;
}

export function legEnergyAfter(leg, left, eps = 0) {
  const list = leg.heroes.map((h) => ({ ...h }));
  try {
    runLeg(leg, list);
  } catch {
    for (const h of list) left.delete(h.id);
    return;
  }
  for (const h of list) left.set(h.id, { energy: h.energy, at: leg.to, eps });
}

function legsWhy(refs, dated) {
  const legs = refs.engine?.legs;
  if (!Array.isArray(legs)) return null;
  const t = (v) => Number.isFinite(v);
  let at = refs.from;
  if (!t(refs.from) || !t(refs.to) || refs.from > refs.to) return 'legs';
  for (const leg of legs) {
    if (!leg || !t(leg.from) || !t(leg.to) || leg.from < at || leg.to < leg.from || leg.to > refs.to) return 'legs';
    at = leg.to;
    if (typesDue(dated)) {
      if (leg.castle !== -1 && !(Number.isSafeInteger(leg.castle) && CASTLES[leg.castle])) return 'castle';
      if (LEG_FLAGS.some((k) => leg[k] !== undefined && typeof leg[k] !== 'boolean')) return 'flags';
    }
    const f = (v) => v === undefined || (t(v) && v > 0 && v <= 1);
    if (leg.realm !== undefined && (!leg.realm || !f(leg.realm.emission) || !f(leg.realm.index))) return 'realm';
    if (leg.castle >= 0 && (leg.castleBonus !== undefined || leg.from >= CASTLE_PACE_END) && !castleKnown(leg.castle, leg.castleBonus, leg.from)) return 'castle';
    if ((leg.castle2 !== undefined || leg.castle2Bonus !== undefined) && (!Number.isInteger(leg.castle2) || !CASTLES[leg.castle2] || !(leg.castle >= 0) || leg.castleBonus === undefined
      || !(leg.from >= CASTLE2_FROM) || !castleKnown(leg.castle2, leg.castle2Bonus, leg.from))) return 'castle2';
    if (leg.farmDays !== undefined && !farmDaysKnown(leg.farmDays)) return 'farmDays';
    if (leg.farmDays !== undefined && isFarmDaysTable0(leg.farmDays) && !(leg.from < FARM_TABLE0_UNTIL)) return 'farmDays';
    if (Object.keys(FARM_DAYS_NEXT).every((r) => leg.farmDays?.[r] === FARM_DAYS_NEXT[r]) !== (leg.from >= FARM_DAYS_FROM)) return 'farmDays';
    if (leg.hunger === true && leg.hungerHunt !== true && !(leg.from < HUNGER_HUNT_FROM)) return 'hunger';
    if (leg.hungerSlow !== undefined && (leg.hungerSlow !== true || leg.hunger !== true || !hungerSlowAt(leg.from))) return 'hungerSlow';
    if (leg.squireFeed !== undefined && (!Number.isSafeInteger(leg.squireFeed) || leg.squireFeed <= 0 || leg.live !== false || leg.squire !== true || leg.hungerSlow !== true || !squireFeedAt(leg.from))) return 'squireFeed';
    if (leg.mintNoE !== undefined && (leg.mintNoE !== true || !mintNoEAt(leg.from))) return 'mintNoE';
    if (leg.holdFarm !== undefined && (leg.holdFarm !== HOLD_FARM.pct || !(leg.from >= HOLD_FARM.from))) return 'holdFarm';
  }
  return null;
}

export function legHeroesBad(heroes, from) {
  if (!Array.isArray(heroes)) return false;
  const ids = new Set();
  for (const h of heroes) {
    if (!h || !Object.hasOwn(HEROES, h.key) || !Number.isSafeInteger(h.level) || h.level < 1 || ids.has(h.id)) return true;
    ids.add(h.id);
    if (h.shield !== undefined && !(h.shield >= 0)) return true;
    if (h.energy !== undefined && !(Number.isFinite(h.energy) && h.energy >= 0 && h.energy <= maxEnergyOf(h))) return true;
    if (h.level > LEVEL_MAX[HEROES[h.key].rarity]) return true;
    if (h.shield !== undefined && h.shield > maxShieldOf(h)) return true;
    if (h.since !== undefined && !Number.isFinite(h.since)) return true;
    if (h.horseFarm !== undefined && !Object.values(HORSES).some((x) => x.farm === h.horseFarm)
      && mythicFarmAt(from) !== h.horseFarm) return true;
    if (h.gearFarm !== undefined && !(from >= GEAR_SET_FROM && Object.values(GEAR_SET_FARM).includes(h.gearFarm))) return true;
    if (h.gearFarm !== undefined && !(Number.isFinite(h.gearUntil) && h.gearUntil > from && h.gearUntil <= from + SET_LIFE_MS)) return true;
    if (h.gearUntil !== undefined && h.gearFarm === undefined) return true;
    if (h.farmed !== undefined && !(Number.isFinite(h.farmed) && h.farmed >= 0 && h.farmed <= deathFarmOf(h))) return true;
    if (isMint200(h) && (h.trial || !(from >= MINT200.from))) return true;
    if (from >= MINT_TIER.convertAt && !h.trial && h.mint !== MINT_TIER.id && !isMint200(h)) return true;
    if (h.born !== undefined && !(Number.isFinite(h.born) && h.since >= h.born)) return true;
    if (h.paused !== undefined && !(Number.isFinite(h.paused) && h.paused > 0 && Number.isFinite(from) && h.paused <= Math.max(0, from - DEATH_FROM + 1000))) return true;
    if (h.off !== undefined) return true;
    if (h.school !== undefined && !(h.school && Number.isSafeInteger(h.school.pct) && h.school.pct >= SCHOOL_PCT.min && h.school.pct <= SCHOOL_PCT.max
      && Number.isFinite(h.school.until) && typeof h.school.lid === 'string' && h.school.lid && !h.trial)) return true;
    if (h.fedUntil !== undefined && !(Number.isFinite(h.fedUntil) && Number.isFinite(from) && h.fedUntil <= from + FED_AHEAD_MS())) return true;
  }
  return false;
}

export const FED_SLACK_MS = 3600e3;
export const FED_AHEAD_MS = () => Math.max(24 * 3600e3, hungerBarMs()) + FED_SLACK_MS;

export const FARM_TABLE0_UNTIL = Date.UTC(2026, 10, 20, 16);
export const isFarmDaysTable0 = (days) => !!days && typeof days === 'object' && Object.keys(RECORDED_FARM_DAYS[0]).every((k) => days[k] === RECORDED_FARM_DAYS[0][k]);

export const RECORDED_CASTLE_BONUS = Object.freeze([0, 25, 50, 80, 115, 150]);

const castleKnown = (i, bonus, from) => !!CASTLES[i] && bonus === (from < CASTLE_PACE_END ? RECORDED_CASTLE_BONUS[i] : 0);

export const RECORDED_FARM_DAYS = Object.freeze([
  Object.freeze({ common: 65.60000000000001, uncommon: 22.496000000000002, rare: 13.52, epic: 6.720000000000001, legendary: 2.6528, mythic: 1.4072 }),
  Object.freeze({ common: 162.5, uncommon: 56.25, rare: 37.5, epic: 30, legendary: 22.5, mythic: 17.5 }),
]);

export function farmDaysKnown(days) {
  const same = (a) => Object.keys(FARM.days).every((r) => days?.[r] === a[r]) && Object.keys(days || {}).length === Object.keys(a).length;
  return same(FARM.days) || same(FARM_DAYS_NEXT) || RECORDED_FARM_DAYS.some(same);
}

export function fightRepeated(fight) {
  if (!Array.isArray(fight)) return false;
  const days = fight.map((f) => f?.day);
  return new Set(days).size !== days.length;
}

export function checkHour(refs, warShare, actionId = null, dated = refs?.to) {
  if (!refs?.engine) return { ok: false, why: 'no engine input' };
  const inputWhy = fightRepeated(refs.fight) ? 'fight' : legsWhy(refs, dated);
  if (inputWhy) return { ok: false, why: inputWhy };
  let replay;
  try {
    replay = replayHour(refs.engine, refs.fight);
  } catch (e) {
    return { ok: false, why: e.message };
  }
  const why = refs.fixed === true && refs.mult !== HUNT_MULT ? 'mult'
    : replay.gross !== refs.gross ? 'gross'
    : Math.round(replay.kills) !== refs.kills ? 'kills'
      : Math.round(replay.fieldSec) !== refs.fieldSec ? 'fieldSec'
        : refs.earned !== Math.max(0, Math.floor(refs.gross * refs.mult * 1000)) ? 'earned'
          : schoolWhy(refs, replay, warShare) || splitWhy(refs, warShare, actionId, dated);
  return why ? { ok: false, why, replay } : { ok: true, replay };
}

function schoolWhy(refs, replay, warShare) {
  let want;
  try { want = replay.schoolBy ? schoolRows(replay.schoolBy, refs.engine?.legs, refs.mult, warShare) : []; } catch { return 'school'; }
  if (!want.length) return refs.school === undefined ? null : 'school';
  return JSON.stringify(refs.school) === JSON.stringify(want) ? null : 'school';
}

export function roiBoundsOk(refs) {
  const cut = refs?.roiCut ?? 0;
  const vault = refs?.roiVault ?? 0;
  return Number.isSafeInteger(cut) && Number.isSafeInteger(vault) && vault >= 0 && vault <= cut && cut <= refs.earned;
}

export const huntCutOf = (amount, pct) => Math.floor((amount * pct) / 100 / 10 + 1e-6) * 10;

export function roiCutOk(refs) {
  const { roiCut, roiPct, roiVault } = refs;
  if (roiCut === undefined) return roiPct === undefined && roiVault === undefined;
  if (!(Number.isFinite(roiPct) && roiPct > 0 && roiPct <= FARM_ROI.capPct)) return false;
  const rest = Math.max(0, refs.earned - (refs.live?.earned || 0) - refs.war);
  return roiCut > 0 && roiCut === huntCutOf(rest, roiPct) && (roiVault ?? 0) === huntCutOf(roiCut, FARM_ROI.vaultPct);
}

export function splitWhy(refs, warShare, actionId = null, dated = refs?.to) {
  if (!roiBoundsOk(refs) || !roiCutOk(refs)) return 'roi';
  if (!(refs.chest >= 0 && refs.war >= 0)) return 'split';
  if (typesDue(dated) && !creditsWhole(refs, HUNT_CREDITS)) return 'split';
  const live = refs.live || null;
  const f = refs.forgiven;
  if (f !== undefined) {
    const n = (v) => Number.isSafeInteger(v) && v >= 0;
    if (!live || !f || !n(f.chest) || !n(f.war) || f.chest + f.war === 0 || (f.chest > 0 && refs.chest !== 0) || (f.war > 0 && refs.war !== 0)) return 'forgiven';
    if (!(Number.isFinite(refs.from) && refs.from < FORGIVE_UNTIL) && !(refs.forgivenWhy === 'liveAhead' && liveAheadOk(actionId, refs.from, f))) return 'forgiven';
  }
  const fc = f?.chest || 0;
  const fw = f?.war || 0;
  return live && !liveOk(live, f ? Infinity : refs.gross, warShare, refs.to) ? 'live'
    : refs.war - fw + (live?.war || 0) !== Math.round(refs.earned * warShare) ? 'war'
      : refs.chest - fc + refs.war + (refs.roiCut || 0) + (live?.earned || 0) !== refs.earned ? 'split' : null;
}


const liveFloorOk = (f, at) => f === HUNT_MULT || (f === LIVE_FLOOR && Number.isFinite(at) && at <= LIVE_FLOOR_UNTIL);

export const liveEarned = (gross, floor = HUNT_MULT) => Math.max(0, Math.floor(gross * floor * 1000));

export const liveWar = (earned, warShare) => Math.round(earned * warShare);

export function forecastLeg(input, warShare, ids = null) {
  let part = 0;
  const run = runLeg(input, null, ids ? (x, trial, h) => { if (!trial && ids.has(h.id)) part += x; } : null);
  const gross = ids ? part : run.earned;
  const earned = liveEarned(gross);
  const war = liveWar(earned, warShare);
  return { gross, earned, war, chest: earned - war };
}

export const liveOk = (live, gross, warShare, to) => {
  const f = live?.floor ?? LIVE_FLOOR;
  return liveFloorOk(f, to) &&Number.isFinite(live?.gross) && live.gross >= 0 && live.gross <= gross
    && live.earned === liveEarned(live.gross, f) && live.war === liveWar(live.earned, warShare);
};

export const checkLive = (r, warShare) => roiBoundsOk(r) && r.chest >= 0 && r.war >= 0 && liveFloorOk(r.floor, r.at) &&Number.isFinite(r.prev) && Number.isFinite(r.gross) && r.prev >= 0 && r.gross >= r.prev
  && r.earned === liveEarned(r.gross, r.floor) - liveEarned(r.prev, r.floor)
  && r.war === liveWar(liveEarned(r.gross, r.floor), warShare) - liveWar(liveEarned(r.prev, r.floor), warShare)
  && r.chest + r.war + (r.roiCut || 0) === r.earned;
