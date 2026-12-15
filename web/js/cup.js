import { battle, pvpBracket } from './pvprules.js';
import { RARITIES } from './data.js';
import { drawRound } from './drand.js';
import { sha256, toHex, utf8 } from './net.js';
import { horseDef } from './horses.js';

export const cupDivision = (rarity) => pvpBracket(rarity);

export const cupDivisionOk = (d) => typeof d === 'string' && Object.hasOwn(RARITIES, d);

export const CUP = Object.freeze({
  size: 8,
  min: 4,
  testMax: 32,
  liveAll: 8,
  entry: 1000,
  shares: Object.freeze([60, 15, 5]),
  poolPct: 20,
  perDay: 10,
  draws: 2,
  npcMin: 0.85,
  npcMax: 1.15,
  matchMs: 6000,
});

export const CUP_LUCK = Object.freeze({ normal: Object.freeze({ base: 0.01, floor: 0.01 }), revenge: Object.freeze({ base: 0.01, floor: 0.01 }) });

export const cupPot = (paid) => paid * CUP.entry * 1000;

export const cupPay = (place, paid) => (place >= 0 && place < CUP.shares.length ? Math.floor((cupPot(paid) * CUP.shares[place]) / 100) : 0);

export const sizeOk = (n) => Number.isSafeInteger(n) && n >= CUP.min && n % 2 === 0;

export const testSizeOk = (n) => sizeOk(n) && n <= CUP.testMax;

export const TEST_SIZES = Object.freeze(Array.from({ length: (CUP.testMax - CUP.min) / 2 + 1 }, (_, i) => CUP.min + 2 * i));

export const NPC_LORDS = Object.freeze([
  'Ser Aldric Vane', 'Lady Brisa Thorne', 'Lord Cedric Morrow', 'Dame Elsa Rook', 'Ser Gareth Pike', 'Lady Ivy Ashdown', 'Lord Osric Hale',
  'Ser Bram Kettle', 'Lady Corra Wynd', 'Lord Dunstan Marsh', 'Dame Fenna Holt', 'Ser Hollis Grey', 'Lady Isolde Ferrow', 'Lord Jory Blackmere',
  'Dame Kestra Lowe', 'Ser Lucan Fell', 'Lady Maren Stroud', 'Lord Nyle Ambry', 'Dame Odessa Crane', 'Ser Perrin Vale', 'Lady Quilla Rhyne',
  'Lord Roderic Saltash', 'Dame Seren Hawke', 'Ser Tobin Ashgrove', 'Lady Ulla Venn', 'Lord Varric Dunmore', 'Dame Wenna Tallow', 'Ser Yorick Brand',
  'Lady Zara Holloway', 'Lord Edric Penhallow', 'Dame Gwyn Larkspur',
]);

export function stream(u) {
  let a = Math.floor((Number(u) || 0) * 4294967296) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const fighterOk = (f) => !!f && [f.atk, f.def, f.hp].every((n) => Number.isSafeInteger(n) && n >= 0) && f.hp >= 1;

export const heroStats = (f) => ({ atk: Math.round(Number(f?.atk) || 0), def: Math.round(Number(f?.def) || 0), hp: Math.max(1, Math.round(Number(f?.hp) || 0)) });

export function cupField(me, u, size = CUP.size) {
  const next = stream(u);
  const mine = Math.floor(next() * size);
  const k = () => CUP.npcMin + next() * (CUP.npcMax - CUP.npcMin);
  const seats = new Array(size);
  seats[mine] = { name: null, npc: false, ...heroStats(me) };
  let n = 0;
  for (let i = 0; i < size; i++) {
    if (i === mine) continue;
    const atk = Math.round(me.atk * k());
    const def = Math.round(me.def * k());
    const hp = Math.max(1, Math.round(me.hp * k()));
    seats[i] = { name: NPC_LORDS[n++], npc: true, atk, def, hp };
  }
  return { seats, mine };
}

export const stageKey = (lords) => (lords === 2 ? 'final' : lords === 4 ? 'semi' : lords === 8 ? 'quarter' : `r${lords}`);

export function cupPlan(n) {
  let lords = 2;
  while (lords < n) lords *= 2;
  const slots = lords / 2;
  const order = [...Array.from({ length: Math.ceil(slots / 2) }, (_, i) => 2 * i), ...Array.from({ length: Math.floor(slots / 2) }, (_, i) => 2 * i + 1)];
  const bye = new Set(order.slice(0, lords - n));
  const plan = [];
  let seat = 0;
  let cur = [];
  for (let s = 0; s < slots; s++) {
    const a = { seat: seat++ };
    const b = bye.has(s) ? null : { seat: seat++ };
    cur.push(plan.push({ stage: stageKey(lords), a, b }) - 1);
  }
  while (cur.length > 1) {
    if (cur.length === 2) plan.push({ stage: 'third', a: { lose: cur[0] }, b: { lose: cur[1] } });
    const nxt = [];
    for (let i = 0; i < cur.length; i += 2) nxt.push(plan.push({ stage: stageKey(cur.length), a: { win: cur[i] }, b: { win: cur[i + 1] } }) - 1);
    cur = nxt;
  }
  return plan;
}

export function cupStages(matches) {
  const out = [];
  matches.forEach((m, k) => {
    const last = out[out.length - 1];
    if (last && last.key === m.stage) last.matches.push(k);
    else out.push({ key: m.stage, matches: [k] });
  });
  return out;
}

export function cupPlay(seats, u) {
  const next = stream(u);
  const matches = [];
  const seatOf = (side) => (side.seat != null ? side.seat : side.win != null ? matches[side.win].winner : matches[side.lose].loser);
  for (const p of cupPlan(seats.length)) {
    const a = seatOf(p.a);
    if (!p.b) { matches.push({ stage: p.stage, a, b: null, winner: a, loser: null, bye: true }); continue; }
    const b = seatOf(p.b);
    const roll = next();
    const seed = Math.floor(next() * 4294967296) >>> 0;
    const won = battle(heroStats(seats[a]), heroStats(seats[b]), { id: `cup${matches.length}`, round: 0, roll, seed, rule: CUP_LUCK }).out.won;
    matches.push({ stage: p.stage, a, b, winner: won ? a : b, loser: won ? b : a, roll, seed });
  }
  const final = matches[matches.length - 1];
  const third = matches[matches.length - 2];
  const out = cupStages(matches)
    .filter((st) => !['final', 'third', 'semi'].includes(st.key))
    .reverse()
    .flatMap((st) => st.matches.map((k) => matches[k].loser).filter((x) => x != null).sort((x, y) => x - y));
  return { matches, places: [final.winner, final.loser, third.winner, third.loser, ...out] };
}

export const outStage = (matches, seat) => matches.find((m) => m.loser === seat && !['third', 'final', 'semi'].includes(m.stage))?.stage || '';

export const matchLive = (m, n, mine) => !m.bye && (n <= CUP.liveAll || m.a === mine || m.b === mine || ['semi', 'third', 'final'].includes(m.stage));

export const cupShowMs = (n) => (n <= CUP.liveAll ? n : 4 + Math.log2(n)) * CUP.matchMs;

export function matchLog(seats, m) {
  return battle(heroStats(seats[m.a]), heroStats(seats[m.b]), { id: 'log', round: 0, roll: m.roll, seed: m.seed, rule: CUP_LUCK }).log;
}

export function cupRun(me, u0, u1, size = CUP.size) {
  const { seats, mine } = cupField(me, u0, size);
  const { matches, places } = cupPlay(seats, u1);
  return { seats, mine, matches, places, place: places.indexOf(mine) };
}

export const cupDay = (now) => Math.floor(now / 86400e3);

export const cupsToday = (rec, now) => (rec?.day === cupDay(now) && Number.isSafeInteger(rec.n) ? rec.n : 0);

export const cupBlock = (rec, now) => (cupsToday(rec, now) >= CUP.perDay ? 'cupLimit' : '');


export const CUP_WEEK = Object.freeze({
  closeHour: 22,
  settleMs: 10e3,
  slackMs: 120e3,
  voidMs: 6 * 3600e3,
  fill: 8,
  nameMax: 24,
});

export const CUP_POOL = Object.freeze({
  fromWeek: 2971,
  prize: Object.freeze({ mythic: 10000, legendary: 8000, epic: 6000, rare: 4000, uncommon: 2000, common: 1000 }),
  shares: Object.freeze([75, 18.75, 6.25]),
});

export const cupPoolWeek = (week) => Number.isSafeInteger(week) && week >= CUP_POOL.fromWeek;

export const cupWeekEntry = (week) => (cupPoolWeek(week) ? 0 : CUP.entry);

export const cupPoolPay = (division, place) => {
  const pool = Object.hasOwn(CUP_POOL.prize, division) ? CUP_POOL.prize[division] : 0;
  return place >= 0 && place < CUP_POOL.shares.length ? Math.floor((pool * 1000 * CUP_POOL.shares[place]) / 100) : 0;
};

export const CUP_WEEK_KIND = 'cupWeek';

const WEEK_MS = 7 * 86400e3;
export const WEEK_ZERO = Date.UTC(1970, 0, 4, CUP_WEEK.closeHour);

export const cupWeek = (now) => Math.floor((now - WEEK_ZERO) / WEEK_MS) + 1;
export const cupCloseAt = (week) => WEEK_ZERO + week * WEEK_MS;
export const cupOpenAt = (week) => cupCloseAt(week - 1);
export const cupWeekRound = (week, info) => drawRound(cupCloseAt(week) + CUP_WEEK.slackMs, info);
export const cupWeekId = (week, division) => `tc-${week}-${division}`;

export const weekOk = (w) => Number.isSafeInteger(w) && w >= 1;

export const CUP_HORSE_WEEK = 2971;

export const cupHorseOk = (h) => h === '' || (typeof h === 'string' && !!horseDef(h));

export function cupCloseHero(e, was, horse) {
  if (!cupHorseOk(was) || !cupHorseOk(horse)) return null;
  const [off, on] = [horseDef(was), horseDef(horse)];
  const out = { ...e, atk: e.atk - (off?.atk || 0) + (on?.atk || 0), def: e.def - (off?.def || 0) + (on?.def || 0), horse, was };
  return fighterOk(out) ? out : null;
}

const rowHorses = (e) => (cupHorseOk(e.horse) && cupHorseOk(e.was) ? { horse: e.horse, was: e.was } : {});

export const sealedCup = (list) => list
  .map((e) => ({ id: String(e.id), name: String(e.name ?? ''), atk: e.atk, def: e.def, hp: e.hp, ...(e.npc ? { npc: true } : {}), ...rowHorses(e) }))
  .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

export async function cupWeekSeal({ week, division, round, chain, field }) {
  return toHex(await sha256(utf8(JSON.stringify({ v: 1, week, division, round, chain, field: sealedCup(field) }))));
}

export function cupWeekField(entries, { dev = false, week = 0 } = {}) {
  const lords = entries.map((e) => ({ id: e.id, name: String(e.name ?? '').slice(0, CUP_WEEK.nameMax), ...heroStats(e), ...rowHorses(e) }));
  if (dev && lords.length) {
    const avg = (k) => lords.reduce((s, e) => s + e[k], 0) / lords.length;
    const base = { atk: avg('atk'), def: avg('def'), hp: avg('hp') };
    const total = Math.max(CUP_WEEK.fill, lords.length + (lords.length % 2));
    const next = stream(((Math.imul(week | 0, 2654435761) >>> 0) / 4294967296));
    const k = () => CUP.npcMin + next() * (CUP.npcMax - CUP.npcMin);
    for (let i = 0; lords.length < total; i++) {
      const atk = Math.round(base.atk * k());
      const def = Math.round(base.def * k());
      const hp = Math.max(1, Math.round(base.hp * k()));
      lords.push({ id: `npc-${week}-${i}`, name: NPC_LORDS[i % NPC_LORDS.length], atk, def, hp, npc: true });
    }
    return { field: lords, out: [] };
  }
  if (lords.length < CUP.min) return { field: [], out: lords.map((e) => e.id) };
  if (lords.length % 2) return { field: lords.slice(0, -1), out: [lords[lords.length - 1].id] };
  return { field: lords, out: [] };
}

export function cupWeekSeats(field, u0) {
  const seats = sealedCup(field);
  const next = stream(u0);
  for (let i = seats.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [seats[i], seats[j]] = [seats[j], seats[i]];
  }
  return seats;
}

export function cupWeekRun(field, u) {
  const seats = cupWeekSeats(field, u[0]);
  const { matches, places } = cupPlay(seats, u[1]);
  return { seats, matches, places };
}

export function cupWeekPlace(run, id) {
  const seat = run.seats.findIndex((s) => s.id === id);
  return { seat, place: seat < 0 ? -1 : run.places.indexOf(seat) };
}
