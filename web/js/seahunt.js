import { EXPEDITION } from './data.js';
import { GEM_KEYS, sfc32 } from './expedition.js';
import { drawRound } from './drand.js';
import { sha256, toHex, utf8 } from './net.js';

export const SEA_HUNT_KIND = 'seaHunt';

export const SEA_HUNT = Object.freeze({
  every: 15 * 60e3,
  muster: 10 * 60e3 + 50e3,
  settle: 5e3,
  drawAt: 12 * 60e3,
  battleAt: 12 * 60e3 + 15e3,
  volleys: 40,
  volleyMs: 3000,
  boats: 60,
  guns: Object.freeze({ common: 10, rare: 12, epic: 15, legendary: 19, mythic: 24 }),
  scale: 10,
  hit: 0.9,
  spread: Object.freeze([0.7, 1.3]),
  crit: 0.1,
  share: 0.85,
  minGuns: 24,
  tieFrom: Date.UTC(2026, 11, 21) / (15 * 60e3),
});

export const CREATURES = Object.freeze({
  kraken: Object.freeze({ top: Object.freeze({ stormglass: 1 }), last: Object.freeze({ tidepearl: 1 }) }),
  serpent: Object.freeze({ top: Object.freeze({ tidepearl: 1 }), last: Object.freeze({ brinestone: 2 }) }),
});

export const huntEvent = (now) => Math.floor(now / SEA_HUNT.every);
export const huntEventOk = (event) => Number.isSafeInteger(event) && event > 0 && event * SEA_HUNT.every < 8.64e15;

export const creatureOf = (event) => (event % 4 === 0 ? 'kraken' : 'serpent');

export function huntTimes(event) {
  const start = event * SEA_HUNT.every;
  const battleAt = start + SEA_HUNT.battleAt;
  return { start, closeAt: start + SEA_HUNT.muster, drawAt: start + SEA_HUNT.drawAt, battleAt, endAt: battleAt + SEA_HUNT.volleys * SEA_HUNT.volleyMs, next: start + SEA_HUNT.every };
}

export const huntOpen = (now) => now < huntTimes(huntEvent(now)).closeAt;

export const huntRound = (event, info) => drawRound(huntTimes(event).drawAt, info);

export const huntDrawId = (event) => `seahunt-${event}`;

export const huntBoatOk = (boat) => typeof boat === 'string' && EXPEDITION.tiers.includes(boat);

export const sealedBoats = (boats) => boats.map((b) => ({ id: b.id, boat: b.boat })).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

export async function huntSeal({ event, round, chain, boats }) {
  return toHex(await sha256(utf8(JSON.stringify({ v: 1, event, round, chain, boats: sealedBoats(boats) }))));
}

const expected = (guns) => guns * SEA_HUNT.scale * SEA_HUNT.volleys * SEA_HUNT.hit * ((SEA_HUNT.spread[0] + SEA_HUNT.spread[1]) / 2) * (1 + SEA_HUNT.crit);

export function creatureHp(boats) {
  const guns = boats.reduce((s, b) => s + SEA_HUNT.guns[b.boat], 0);
  return Math.round(expected(Math.max(SEA_HUNT.minGuns, guns)) * SEA_HUNT.share);
}

export function runHunt(boats, u0, event = 0) {
  const list = sealedBoats(boats);
  const rng = sfc32(Math.floor(u0 * 4294967296) >>> 0);
  const hp = creatureHp(list);
  const [lo, hi] = SEA_HUNT.spread;
  const dmg = list.map(() => 0);
  const order = list.map((_, i) => i);
  const shots = [];
  let left = hp;
  let last = -1;
  for (let v = 0; v < SEA_HUNT.volleys && left > 0 && list.length; v++) {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const i of order) {
      const hit = rng() < SEA_HUNT.hit;
      const part = lo + (hi - lo) * rng();
      const crit = rng() < SEA_HUNT.crit;
      const d = hit ? Math.min(left, Math.round(SEA_HUNT.guns[list[i].boat] * SEA_HUNT.scale * part * (crit ? 2 : 1))) : 0;
      shots.push([v, i, d, hit && crit]);
      dmg[i] += d;
      left -= d;
      if (left <= 0) { last = i; break; }
    }
  }
  const killed = last >= 0;
  const tie = list.map((_, i) => i);
  if (event >= SEA_HUNT.tieFrom) {
    for (let i = tie.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [tie[i], tie[j]] = [tie[j], tie[i]];
    }
  }
  const top = killed ? dmg.reduce((b, d, i) => (d > dmg[b] || (d === dmg[b] && tie[i] < tie[b]) ? i : b), 0) : -1;
  return { hp, left, killed, shots, dmg, tie, top, last };
}

export function huntPrize(event, run, i) {
  const c = CREATURES[creatureOf(event)];
  const out = {};
  for (const [won, gems] of [[run.top === i, c.top], [run.last === i, c.last]]) if (won && run.killed) for (const g of GEM_KEYS) if (gems[g]) out[g] = (out[g] || 0) + gems[g];
  return out;
}

export function huntResult(event, boats, u0, id) {
  const i = sealedBoats(boats).findIndex((b) => b.id === id);
  if (i < 0) return null;
  const run = runHunt(boats, u0, event);
  const place = 1 + run.dmg.filter((d, j) => d > run.dmg[i] || (d === run.dmg[i] && run.tie[j] < run.tie[i])).length;
  return { creature: creatureOf(event), n: boats.length, killed: run.killed, place, dmg: run.dmg[i], top: run.top === i, last: run.last === i, gems: huntPrize(event, run, i) };
}
