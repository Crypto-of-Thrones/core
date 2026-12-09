import { HORSE_RARITIES } from './horses.js';
import { HORSE_LEVEL, raceWeight, pickWinner, raceOrder } from './horserace.js';
import { drawRound } from './drand.js';
import { sha256, toHex, utf8 } from './net.js';

export const BET = Object.freeze({
  lanes: 8,
  min: 10,
  max: 5000,
  tickets: 20,
  feePct: 10,
  openGapMs: 10 * 60e3,
  closeHour: 22,
  slackMs: 120e3,
  draws: 2,
});

export const BET_KIND = 'horseBet';

const DAY_MS = 86400e3;

export const closeAt = (day) => day * DAY_MS + BET.closeHour * 3600e3;
export const openAt = (day) => closeAt(day - 1) + BET.openGapMs;
export const betDay = (now) => Math.floor((now - openAt(0)) / DAY_MS);
export const betOpen = (now) => now >= openAt(betDay(now)) && now < closeAt(betDay(now));
export const betRaceId = (day) => `hb-${day}`;
export const betRound = (day, info) => drawRound(closeAt(day) + BET.slackMs, info);

export const stakeOk = (n) => Number.isSafeInteger(n) && n >= BET.min && n <= BET.max;
export const laneOk = (n) => Number.isSafeInteger(n) && n >= 0 && n < BET.lanes;

export const HOUSE_NAMES = Object.freeze([
  'Ashen Courser', 'Dusk Strider', 'Ember Mane', 'Frost Galloper', 'Iron Hoof', 'Storm Herald', 'Thornwind', 'Gilded Gale',
  'Moonrunner', 'Red Bramble', 'Silver Fen', 'Cinder Dash', 'Night Banner', 'Oak Thunder', 'Raven Wing', 'Salt Marsh',
  'Brass Comet', 'Wolfsbane', 'Highmoor', 'Copper Vale', 'Black Tide', 'Saffron Flame', 'Grey Warden', 'King’s Folly',
]);

const RARITY_PARTS = Object.freeze([40, 25, 18, 12, 5]);

function stream(seed) {
  let a = (seed >>> 0) ^ 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function betField(day) {
  const next = stream(Math.imul(Number(day) | 0, 2654435761));
  const names = [...HOUSE_NAMES];
  const total = RARITY_PARTS.reduce((s, x) => s + x, 0);
  return Array.from({ length: BET.lanes }, () => {
    let x = next() * total;
    let k = 0;
    while (k < RARITY_PARTS.length - 1 && x >= RARITY_PARTS[k]) x -= RARITY_PARTS[k++];
    const rarity = HORSE_RARITIES[k];
    const top = Math.max(1, HORSE_LEVEL.max - 2 * k);
    const level = 1 + Math.floor(next() * top);
    const name = names.splice(Math.floor(next() * names.length), 1)[0];
    return { name, rarity, level };
  });
}

export function betChances(day) {
  const w = betField(day).map((h) => raceWeight(h.rarity, h.level));
  const total = w.reduce((s, x) => s + x, 0);
  return w.map((x) => (x * 100) / total);
}

export function betResult(day, u) {
  const field = betField(day);
  const rarities = field.map((h) => h.rarity);
  const levels = field.map((h) => h.level);
  const winner = pickWinner(rarities, u[0], levels);
  return { winner, order: raceOrder(rarities, winner, u[1], levels) };
}

export function betPools(list) {
  const pools = new Array(BET.lanes).fill(0);
  for (const b of list) pools[b.lane] += b.amount;
  return pools;
}

export function betPayout(stake, lane, winner, pools) {
  const total = pools.reduce((s, x) => s + x, 0);
  const backed = pools[winner] || 0;
  if (!backed) return stake;
  if (lane !== winner) return 0;
  const net = total - Math.floor((total * BET.feePct) / 100);
  return Math.max(stake, Number((BigInt(stake) * BigInt(net)) / BigInt(backed)));
}

export function betOdds(pools) {
  return pools.map((p, i) => (p ? betPayout(p, i, i, pools) / p : null));
}

export const sealedBets = (list) => list.map((b) => ({ id: b.id, lane: b.lane, amount: b.amount })).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

export async function betSeal({ day, round, chain, bets }) {
  return toHex(await sha256(utf8(JSON.stringify({ v: 1, day, round, chain, bets: sealedBets(bets) }))));
}
