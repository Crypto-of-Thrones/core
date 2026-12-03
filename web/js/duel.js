import { DUEL } from './data.js';
import { fieldPower } from './fieldluck.js';

export const DUEL_SCENE = Object.freeze({
  arena: 'arenas/duel_colosseum.png',
  size: Object.freeze([1920, 1536]),
  centre: Object.freeze([960, 827]),
  view: Object.freeze({ w: 720, h: 375, top: 528 }),
});

export const DUEL_QUEUE = Object.freeze({ timeoutMs: 60 * 60e3, pairDay: 3 });

const DAY_MS = 24 * 3600e3;

export const duelDay = (now) => Math.floor(now / DAY_MS);

export const duelSeason = (now) => Math.floor(duelDay(now) / DUEL.seasonDays);

export const seasonEnd = (season) => (season + 1) * DUEL.seasonDays * DAY_MS;

export const duelPower = (f) => Math.round(fieldPower(f));

export function prizeShares(pool, places, split = DUEL.split) {
  const n = Math.max(0, Math.min(split.length, Math.floor(places)));
  if (!n || !(pool > 0)) return Array(n).fill(0);
  const shares = split.slice(0, n);
  const sum = shares.reduce((t, s) => t + s, 0);
  const out = shares.map((s) => Math.floor((pool * s) / sum));
  out[0] += pool - out.reduce((t, x) => t + x, 0);
  return out;
}


