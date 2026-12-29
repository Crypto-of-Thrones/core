import { BALANCE } from './balance.js';
import { CASTLE_PACE_END, HEROES, REPAIR_TEN_FROM, isMint200 } from './data.js';

export const DEATH_FROM = Date.UTC(2026, 11, 26, 3);

export const DEATH_MULT = 1.5;

export const DEATH_FEE_PCT = 10;

export const DEATH_FARM = 2083;

export const DEATH_FARM_200 = 417;

export const deathFarmOf = (h) => (isMint200(h) ? DEATH_FARM_200 : DEATH_FARM);

export const CASTLE_LIFE_FROM = CASTLE_PACE_END;

export const CASTLE_LIFE = Object.freeze([0, 2.5, 5, 8, 11.5, 15]);

export const castleLifeOf = (c) => Math.max(...(c?.parts || [c]).map((p) => CASTLE_LIFE[p?.tier - 1] ?? 0));

export const castleLifeMult = (castle, castle2, at) => (at >= CASTLE_LIFE_FROM ? 1 + Math.max(CASTLE_LIFE[castle] ?? 0, CASTLE_LIFE[castle2] ?? 0) / 100 : 1);

export const lifeBackOf = (leg, counted) => (leg.from < CASTLE_LIFE_FROM ? counted * (1 - 1 / castleLifeMult(leg.castle, leg.castle2, CASTLE_LIFE_FROM)) : 0);

export const lifeBackMilli = (x) => Math.floor(x * 1000 + 1e-6);

export function bookLifeBack(h, milli) {
  h.farmed = Math.max(0, farmedOf(h) - milli / 1000);
}

export const roiDaysOf = (rarity) => BALANCE.farm.paybackDays[rarity] * 0.8;

export const REPAIR_COT = Object.freeze({ common: 1.2, uncommon: 3.6, rare: 4.8, epic: 7.2, legendary: 8.4, mythic: 12 });

export const REPAIR_COT_200 = Object.freeze({ common: 1.2, uncommon: 1.2, rare: 1.2, epic: 1.2, legendary: 1.2, mythic: 2.4 });

export const REPAIR_COT_TEN = Object.freeze({ common: 0.96, uncommon: 3.48, rare: 5.16, epic: 6.84, legendary: 10.2, mythic: 12.72 });
export const REPAIR_COT_200_TEN = Object.freeze({ common: 0.24, uncommon: 0.72, rare: 1.08, epic: 1.32, legendary: 2.04, mythic: 2.52 });

export const repairCotOf = (h, at) => {
  const [big, small] = at >= REPAIR_TEN_FROM ? [REPAIR_COT_TEN, REPAIR_COT_200_TEN] : [REPAIR_COT, REPAIR_COT_200];
  return (isMint200(h) ? small : big)[HEROES[h?.key]?.rarity] || 0;
};

export const LIFE_DAYS = Object.freeze({ common: 175, uncommon: 50, rare: 34, epic: 25, legendary: 17, mythic: 14 });

export const lifeDaysOf = (rarity) => LIFE_DAYS[rarity];

export const deathOn = (now) => now >= DEATH_FROM;

export const isOff = (h) => Number.isFinite(h?.off);

export function pausedOf(h, at) {
  const done = Number.isFinite(h?.paused) && h.paused > 0 ? h.paused : 0;
  return done + (isOff(h) ? Math.max(0, at - Math.max(h.off, DEATH_FROM)) : 0);
}

export function setPower(h, on, at) {
  if (on !== isOff(h)) return false;
  if (on) {
    const paused = pausedOf(h, at);
    delete h.off;
    if (paused > 0) h.paused = paused;
  } else h.off = at;
  return true;
}

let startsOff = true;

export function setStartOffForTest(on) {
  if (globalThis.COT_TEST_HOOKS !== true) throw new Error('setStartOffForTest: test hooks are off (globalThis.COT_TEST_HOOKS)');
  startsOff = on;
}

export function startOff(h, at, from = farmedOf(h) > 0 ? at : DEATH_FROM) {
  if (!startsOff || !deathOn(at) || !HEROES[h.key] || h.trial || h.school || isOff(h) || h.paused > 0 || h.born >= DEATH_FROM) return false;
  if (farmedOf(h) >= deathFarmOf(h)) return false;
  Object.assign(h, { off: from, status: 'idle', castle: false, hold: false });
  delete h.pin;
  return true;
}

export const waitsOff = (h) => isOff(h) && h.off >= DEATH_FROM && !(h.paused > 0) && !(h.born >= DEATH_FROM) && !h.trial;

export const diesAt = (h, at) => (h.trial ? Infinity : isOff(h) && at === undefined ? Infinity
  : Math.max(DEATH_FROM, Number.isFinite(h.born) ? h.born : 0) + lifeDaysOf(HEROES[h.key].rarity) * 86400e3 + pausedOf(h, at ?? 0));

export const farmedOf = (h) => (Number.isFinite(h.farmed) && h.farmed > 0 ? Math.min(h.farmed, deathFarmOf(h)) : 0);

export const bornOf = (b) => (Number.isFinite(b) ? b : null);

export const lifeOf = (h) => {
  const paused = pausedOf(h, 0);
  return paused > 0 ? [bornOf(h?.born), farmedOf(h || {}), paused] : [bornOf(h?.born), farmedOf(h || {})];
};

export function inheritLife(lives, limit = DEATH_FARM) {
  let farmed = 0;
  let born = Infinity;
  let end = Infinity;
  for (const [b, f, p] of lives) {
    farmed += Number.isFinite(f) && f > 0 ? f : 0;
    born = b === null || !Number.isFinite(b) ? -Infinity : Math.min(born, b);
    end = Math.min(end, Math.max(DEATH_FROM, Number.isFinite(b) ? b : 0) + (Number.isFinite(p) && p > 0 ? p : 0));
  }
  const paused = Number.isFinite(end) ? end - Math.max(DEATH_FROM, Number.isFinite(born) ? born : 0) : 0;
  return { born: Number.isFinite(born) ? born : null, farmed: Math.min(farmed, limit), ...(paused > 0 ? { paused } : {}) };
}

export function lifeLeftOf(h, now) {
  if (!h || h.trial || !HEROES[h.key] || !deathOn(now)) return null;
  const days = (diesAt(h, now) - now) / (lifeDaysOf(HEROES[h.key].rarity) * 86400e3);
  return Math.max(0, Math.min(1, days, 1 - farmedOf(h) / deathFarmOf(h)));
}

export function lifeLowOf(h, now) {
  if (isOff(h) || lifeLeftOf(h, now) === null) return { days: false, farm: false };
  return { days: Math.ceil(lifeLeftOf({ ...h, farmed: 0 }, now) * 100) < 25, farm: Math.ceil((1 - farmedOf(h) / deathFarmOf(h)) * 100) < 25 };
}

export function deathOf(h, at) {
  if (!h || h.trial || !HEROES[h.key] || !deathOn(at)) return null;
  return farmedOf(h) >= deathFarmOf(h) ? 'farm' : at >= diesAt(h, at) ? 'days' : null;
}

export function bookFarm(h, x, at, mult = 1) {
  if (h.trial || !deathOn(at)) return x;
  const had = farmedOf(h);
  const max = deathFarmOf(h);
  const left = max - had;
  if (x < left * mult) { h.farmed = Math.min(max, had + x / mult); return x; }
  h.farmed = max;
  return left * mult;
}

export function bookRepair(h, at) {
  if (h.trial || !deathOn(at) || !farmedOf(h)) return;
  h.farmed = Math.max(0, farmedOf(h) - repairCotOf(h, at));
}
