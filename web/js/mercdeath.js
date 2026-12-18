import { BALANCE } from './balance.js';
import { HEROES } from './data.js';

export const DEATH_FROM = Date.UTC(2026, 11, 26, 3);

export const DEATH_MULT = 1.5;

export const DEATH_FEE_PCT = 10;

export const DEATH_FARM = 2083;

export const roiDaysOf = (rarity) => BALANCE.farm.paybackDays[rarity] * 0.8;

export const REPAIR_COT = Object.freeze({ common: 1.2, uncommon: 3.6, rare: 4.8, epic: 7.2, legendary: 8.4, mythic: 12 });

export const LIFE_DAYS = Object.freeze({ common: 175, uncommon: 61, rare: 37, epic: 29, legendary: 22, mythic: 17 });

export const lifeDaysOf = (rarity) => LIFE_DAYS[rarity];

export const deathOn = (now) => now >= DEATH_FROM;

export const diesAt = (h) => (h.trial ? Infinity : Math.max(DEATH_FROM, Number.isFinite(h.born) ? h.born : 0) + lifeDaysOf(HEROES[h.key].rarity) * 86400e3);

export const farmedOf = (h) => (Number.isFinite(h.farmed) && h.farmed > 0 ? Math.min(h.farmed, DEATH_FARM) : 0);

export const bornOf = (b) => (Number.isFinite(b) ? b : null);

export const lifeOf = (h) => [bornOf(h?.born), farmedOf(h || {})];

export function inheritLife(lives) {
  let farmed = 0;
  let born = Infinity;
  for (const [b, f] of lives) {
    farmed += Number.isFinite(f) && f > 0 ? f : 0;
    born = b === null || !Number.isFinite(b) ? -Infinity : Math.min(born, b);
  }
  return { born: Number.isFinite(born) ? born : null, farmed: Math.min(farmed, DEATH_FARM) };
}

export function deathOf(h, at) {
  if (!h || h.trial || !HEROES[h.key] || !deathOn(at)) return null;
  return farmedOf(h) >= DEATH_FARM ? 'farm' : at >= diesAt(h) ? 'days' : null;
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
