import { DUEL } from './data.js';
import { fieldPower } from './fieldluck.js';

export const DUEL_SCENE = Object.freeze({
  arena: 'arenas/duel_colosseum.png',
  size: Object.freeze([1920, 1536]),
  centre: Object.freeze([960, 827]),
  view: Object.freeze({ w: 720, h: 375, top: 528 }),
});

export const DUEL_QUEUE = Object.freeze({ timeoutMs: 60 * 60e3, pairDay: 3, perDay: 10 });

export const DUEL_CLOSED = true;
export const DUEL_CLOSES_AT = Date.parse('2026-12-08T21:00:00Z');

export const duelShut = (now) => DUEL_CLOSED && now >= DUEL_CLOSES_AT;

const DAY_MS = 24 * 3600e3;

export const duelDay = (now) => Math.floor(now / DAY_MS);

export const DUEL_RESET_DAY = 20792;
const RESET_SEASON = Math.floor((DUEL_RESET_DAY - 1) / DUEL.seasonDays) + 1;

export const DUEL_POOL_TO_REWARDS_SEASON = RESET_SEASON - 1;

export function duelSeason(now) {
  const day = duelDay(now);
  return day < DUEL_RESET_DAY ? Math.floor(day / DUEL.seasonDays) : RESET_SEASON + Math.floor((day - DUEL_RESET_DAY) / DUEL.seasonDays);
}

export function seasonEnd(season) {
  if (season < RESET_SEASON) return Math.min((season + 1) * DUEL.seasonDays, DUEL_RESET_DAY) * DAY_MS;
  return (DUEL_RESET_DAY + (season - RESET_SEASON + 1) * DUEL.seasonDays) * DAY_MS;
}

export const DUEL_DAILY = Object.freeze({ prizes: Object.freeze([1000, 500, 250]), fund: 'events' });

export const DAY_BOARD = 'duelDay';

export const duelDayEnd = (day) => (day + 1) * DAY_MS;

export const DUEL_DAILY_FROM_DAY = DUEL_RESET_DAY;

export const dayPrizeOf = (place, day) => (Number.isInteger(place) && place >= 1 && !(day < DUEL_DAILY_FROM_DAY) ? DUEL_DAILY.prizes[place - 1] || 0 : 0);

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


