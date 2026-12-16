import { HORSES } from './data.js';
import { HORSE_RARITIES, growing, inStable } from './horses.js';
import { sha256, toHex, utf8 } from './net.js';

export const RACE = Object.freeze({
  lanes: 5,
  entry: 100,
  prize: 500,
  perDay: 30,
  base: 10,
  draws: 2,
  seconds: 20,
  waitMs: 10 * 60e3,
});

export const WIN_PER_ENTRY = RACE.prize / RACE.lanes;

export const PLACE_PAY = Object.freeze([250, 150, 100]);

export const TOP3_FROM = Date.UTC(2026, 11, 4, 15, 0);

export const STAKE_BACK_FROM = Date.UTC(2026, 11, 16, 15, 0);

export const placePay = (place, lockedAt) => (lockedAt >= TOP3_FROM ? PLACE_PAY[place] ?? 0 : place === 0 ? RACE.prize : 0);

export const RACE_ART = Object.freeze({ w: 384, h: 288, ms: 70 });

export const HORSE_LEVEL = Object.freeze({ max: 10, spd: 2, cost: Object.freeze([50, 100, 150, 200, 250, 300, 350, 400, 450]) });

export const levelOf = (x) => (Number.isSafeInteger(x?.level) && x.level >= 1 && x.level <= HORSE_LEVEL.max ? x.level : 1);

export const levelCost = (level) => (Number.isSafeInteger(level) && level >= 1 && level < HORSE_LEVEL.max ? HORSE_LEVEL.cost[level - 1] : null);

export const raceSpd = (rarity, level = 1) => (Object.hasOwn(HORSES, rarity) ? HORSES[rarity].spd + (levelOf({ level }) - 1) * HORSE_LEVEL.spd : 0);

export const raceWeight = (rarity, level = 1) => (Object.hasOwn(HORSES, rarity) ? RACE.base + raceSpd(rarity, level) : 0);

export const fieldOk = (field, levels) => Array.isArray(field) && field.length === RACE.lanes && field.every((r) => HORSE_RARITIES.includes(r))
  && (levels === undefined || (Array.isArray(levels) && levels.length === RACE.lanes && levels.every((l) => levelOf({ level: l }) === l)));

const weightsOf = (field, levels) => field.map((r, i) => raceWeight(r, levels?.[i] ?? 1));

export function levelBlock(r, horseId) {
  const x = (r?.items || []).find((h) => h.id === horseId);
  if (!x || !Object.hasOwn(HORSES, x.rarity)) return 'raceHorse';
  return levelOf(x) >= HORSE_LEVEL.max ? 'levelMax' : '';
}

export function pickWinner(field, u, levels) {
  const w = weightsOf(field, levels);
  const total = w.reduce((s, x) => s + x, 0);
  let x = Math.min(Math.max(Number(u) || 0, 0), 1 - Number.EPSILON) * total;
  for (let i = 0; i < w.length; i++) {
    if (x < w[i]) return i;
    x -= w[i];
  }
  return w.length - 1;
}

function stream(u) {
  let a = Math.floor((Number(u) || 0) * 4294967296) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function raceOrder(field, winner, u, levels) {
  const next = stream(u);
  const all = weightsOf(field, levels);
  const left = field.map((_, i) => i).filter((i) => i !== winner);
  const out = [winner];
  while (left.length) {
    const w = left.map((i) => all[i]);
    let x = next() * w.reduce((s, v) => s + v, 0);
    let k = 0;
    while (k < left.length - 1 && x >= w[k]) x -= w[k++];
    out.push(left.splice(k, 1)[0]);
  }
  return out;
}

const LEGS = 8;

export function racePlan(field, order, u) {
  const next = stream((Number(u) || 0) / 2 + 0.25);
  const lead = RACE.seconds - 3;
  const finish = new Array(field.length);
  let t = lead;
  order.forEach((lane, i) => {
    if (i) t += 0.25 + next() * 0.45;
    finish[lane] = t;
  });
  return field.map((_, lane) => {
    const pace = Array.from({ length: LEGS }, () => 0.7 + next() * 0.6);
    const sum = pace.reduce((s, v) => s + v, 0);
    const pts = [[0, 0]];
    let x = 0;
    pace.forEach((p, i) => {
      x += p / sum;
      pts.push([(finish[lane] * (i + 1)) / LEGS, i === LEGS - 1 ? 1 : x]);
    });
    return { finish: finish[lane], pts };
  });
}

export function progressAt(p, t) {
  if (t <= 0) return 0;
  if (t >= p.finish) return 1 + Math.min(0.06, (t - p.finish) * 0.05);
  const i = p.pts.findIndex(([s]) => s >= t);
  const [t0, x0] = p.pts[i - 1];
  const [t1, x1] = p.pts[i];
  return x0 + ((x1 - x0) * (t - t0)) / (t1 - t0);
}

export const raceDay = (now) => Math.floor(now / 86400e3);

export const racesToday = (rec, now) => (rec?.day === raceDay(now) && Number.isSafeInteger(rec.n) ? rec.n : 0);

export function raceBlock(r, horseId, rec, now) {
  const x = (r?.items || []).find((h) => h.id === horseId);
  if (!x || !Object.hasOwn(HORSES, x.rarity)) return 'raceHorse';
  if (growing(x, now)) return 'horseYoung';
  if (inStable(r, horseId)) return 'breedBusy';
  if (racesToday(rec, now) >= RACE.perDay) return 'raceLimit';
  return '';
}

export async function raceSeal({ race, day, lockedAt, round, chain, field, levels, costs }) {
  return toHex(await sha256(utf8(JSON.stringify({ v: 1, race, day, lockedAt, round, chain, field, levels, costs }))));
}
