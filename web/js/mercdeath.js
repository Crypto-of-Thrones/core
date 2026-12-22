import { BALANCE } from './balance.js';
import { HEROES } from './data.js';

export const DEATH_FROM = Date.UTC(2026, 11, 26, 3);

export const DEATH_MULT = 1.5;

export const DEATH_FEE_PCT = 10;

export const DEATH_FARM = 2083;

export const roiDaysOf = (rarity) => BALANCE.farm.paybackDays[rarity] * 0.8;

export const REPAIR_COT = Object.freeze({ common: 1.2, uncommon: 3.6, rare: 4.8, epic: 7.2, legendary: 8.4, mythic: 12 });

export const LIFE_DAYS = Object.freeze({ common: 67, uncommon: 50, rare: 34, epic: 25, legendary: 17, mythic: 14 });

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

export const diesAt = (h, at) => (h.trial ? Infinity : isOff(h) && at === undefined ? Infinity
  : Math.max(DEATH_FROM, Number.isFinite(h.born) ? h.born : 0) + lifeDaysOf(HEROES[h.key].rarity) * 86400e3 + pausedOf(h, at ?? 0));

export const farmedOf = (h) => (Number.isFinite(h.farmed) && h.farmed > 0 ? Math.min(h.farmed, DEATH_FARM) : 0);

export const bornOf = (b) => (Number.isFinite(b) ? b : null);

export const lifeOf = (h) => {
  const paused = pausedOf(h, 0);
  return paused > 0 ? [bornOf(h?.born), farmedOf(h || {}), paused] : [bornOf(h?.born), farmedOf(h || {})];
};

export function inheritLife(lives) {
  let farmed = 0;
  let born = Infinity;
  let end = Infinity;
  for (const [b, f, p] of lives) {
    farmed += Number.isFinite(f) && f > 0 ? f : 0;
    born = b === null || !Number.isFinite(b) ? -Infinity : Math.min(born, b);
    end = Math.min(end, Math.max(DEATH_FROM, Number.isFinite(b) ? b : 0) + (Number.isFinite(p) && p > 0 ? p : 0));
  }
  const paused = Number.isFinite(end) ? end - Math.max(DEATH_FROM, Number.isFinite(born) ? born : 0) : 0;
  return { born: Number.isFinite(born) ? born : null, farmed: Math.min(farmed, DEATH_FARM), ...(paused > 0 ? { paused } : {}) };
}

export function deathOf(h, at) {
  if (!h || h.trial || !HEROES[h.key] || !deathOn(at)) return null;
  return farmedOf(h) >= DEATH_FARM ? 'farm' : at >= diesAt(h, at) ? 'days' : null;
}

export function bookFarm(h, x, at) {
  if (h.trial || !deathOn(at)) return x;
  const had = farmedOf(h);
  const left = DEATH_FARM - had;
  if (x < left) { h.farmed = had + x; return x; }
  h.farmed = DEATH_FARM;
  return left;
}

export function bookRepair(h, at) {
  if (h.trial || !deathOn(at) || !farmedOf(h)) return;
  h.farmed = Math.max(0, farmedOf(h) - REPAIR_COT[HEROES[h.key].rarity]);
}
