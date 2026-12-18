import { TICK_HZ } from './descentsim.js';

export const DAILY = Object.freeze({ prizes: Object.freeze([1000, 500, 150]), fund: 'events', maxRuns: 10 });

export const PRIZE_FEATURE = 'descentPrize';

export const BOARD = 'descent';

export const DAY_MS = 24 * 3600e3;

export const CLOSE_GRACE_MS = 10 * 60e3;

export const RUN_TTL_MS = 9 * 3600e3;

export const descentDay = (now) => Math.floor(now / DAY_MS);

export const dayEnd = (day) => (day + 1) * DAY_MS;

export const DAILY_500_FROM_DAY = descentDay(Date.UTC(2026, 11, 26));

export const DAILY_500 = Object.freeze([300, 150, 50]);

export const prizesOn = (day) => (day >= DAILY_500_FROM_DAY ? DAILY_500 : DAILY.prizes);

export const prizeOf = (place, day = descentDay(Date.now())) => (Number.isInteger(place) && place >= 1 ? prizesOn(day)[place - 1] || 0 : 0);

export function tieKey(ticks, startAt) {
  const t = Math.max(0, Math.floor(ticks) || 0);
  const off = ((Math.floor(startAt) % DAY_MS) + DAY_MS) % DAY_MS;
  return t * DAY_MS + off;
}

export const ticksOf = (key) => Math.max(0, Math.floor((Number(key) || 0) / DAY_MS));

export function runTime(ticks) {
  const s = Math.floor(Math.max(0, Number(ticks) || 0) / TICK_HZ);
  const two = (n) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  const ms = `${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
  return h ? `${h}:${ms}` : ms;
}

export const dayPayout = (places, day) => prizesOn(day).slice(0, Math.max(0, Math.floor(places) || 0)).reduce((a, b) => a + b, 0);

export function descentSeed(run, u0) {
  if (typeof run !== 'string' || !run || !(u0 >= 0 && u0 < 1)) throw new Error('descent: bad seed input');
  return `${run}:${Math.floor(u0 * 2 ** 32).toString(16).padStart(8, '0')}`;
}

export const runHero = (key, f) => ({ key, atk: Math.round(f.atk), def: Math.round(f.def), hp: Math.round(f.hp) });

export const minPlayMs = (ticks) => Math.floor((Math.max(0, ticks) * 1000 * 0.95) / TICK_HZ);
