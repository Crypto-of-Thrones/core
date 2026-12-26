import { HEROES, RARITIES, FARM, SUMMON_COST, OUTSIDE_REST, BATTERY, FIELD_CAP, SQUIRE, SHIELD_HIT, shieldWear, skillMods, maxShieldOf, legMintMult, mintPower } from './data.js';
import { payoutMult } from './realmlive.js';
import { squireStep, castleByRank } from './squire.js';
import { maxEnergyOf } from './hunt.js';
import { stakeFarmPct, teamFactor } from './stakerules.js';
import { isTrial, paidFirst, trialFarmMult } from './trial.js';
import { restFedSec, restGainSec } from './homestead.js';

export const HUNT_STEP_S = 10;
export const AWAY_MAX_S = 7 * 86400;
export const AWAY_MIN_PAY_S = 5;
export const PACE_DEFAULT = 0.8;
export const TURN_SPREAD_MAX_MS = 60e3;

export function turnWait(now, lastHour, turnMs, spreadMs) {
  const hour = Math.floor(now / 3600e3);
  if (lastHour !== hour - 1) return 0;
  return Math.max(0, turnMs + spreadMs - (now % 3600e3));
}
export const SETTLE_SPREAD = 0.1;

export const spreadOf = (u) => 1 + SETTLE_SPREAD * (2 * u - 1);

export const LIVE_FLOOR = 1 - SETTLE_SPREAD;

export const HUNT_MULT = 1;

export function huntRun(heroes, sec, { paid = sec, share = 1, rate, rest, squire, broken, hit, onPay = null, fed = null, dead = null, book = null }) {
  const total = Math.max(0, Number(sec) || 0);
  const pace = Math.max(0, Math.min(1, share));
  let t = 0, earned = 0, trial = 0, school = 0, kills = 0, huntSec = 0, fieldSec = 0, tick = 0;
  while (t < total) {
    const dt = Math.min(HUNT_STEP_S, total - t);
    if (dead) {
      for (let i = heroes.length - 1; i >= 0; i--) {
        if (dead(heroes[i])) { Object.assign(heroes[i], { status: 'idle', castle: false }); heroes.splice(i, 1); }
      }
    }
    const field = paidFirst(heroes.filter((h) => h.status === 'work' && !broken(h))).slice(0, FIELD_CAP);
    let onField = 0;
    for (const h of field) {
      const drain = FARM.huntDrain / 60;
      const cap = fed ? fed(h, dt) : dt;
      const on = Math.min(cap, h.energy / drain);
      h.energy = Math.max(0, h.energy - on * drain);
      huntSec += on;
      onField = Math.max(onField, on);
      const pay = Math.max(0, Math.min(on, paid - t));
      if (pay > 0) {
        kills += ((pay * pace * FARM.killsPerMin[HEROES[h.key].rarity]) / 60) * mintPower(h);
        if (isTrial(h)) {
          const x = pay * pace * rate(h);
          trial += x;
          if (onPay) onPay(x, true, h);
        } else if (h.school) {
          const full = pay * pace * rate(h);
          const x = book ? book(h, full) : full;
          school += x;
          if (onPay) onPay(x, 'school', h);
          if (hit(h, shieldWear(h, (pay * SHIELD_HIT.awayPerMin) / 60))) continue;
        } else {
          const full = pay * pace * rate(h);
          const x = book ? book(h, full) : full;
          earned += x;
          if (onPay) onPay(x, false, h);
          if (hit(h, shieldWear(h, (pay * SHIELD_HIT.awayPerMin) / 60))) continue;
        }
      }
      if (h.energy <= 0 || cap < dt) h.status = 'rest';
    }
    fieldSec += onField;
    rest(dt);
    if (squire && (tick += dt) >= SQUIRE.tick) { tick = 0; squire(); }
    t += dt;
  }
  return { earned, trial, school, kills, huntSec, fieldSec };
}

export function huntSpan(heroes, from, to, opts) {
  const cuts = [...new Set(heroes.map((h) => h.since).filter((s) => s > from && s < to))].sort((a, b) => a - b);
  const out = { earned: 0, trial: 0, school: 0, kills: 0, huntSec: 0, fieldSec: 0 };
  let a = from;
  for (const b of [...cuts, to]) {
    if (b > a) {
      const list = heroes.filter((h) => !(h.since > a));
      const r = huntRun(list, (b - a) / 1000, opts(list, a));
      for (const k of Object.keys(out)) out[k] += r[k];
    }
    a = b;
  }
  return out;
}


export function heroPowerOf(hero) {
  const d = HEROES[hero.key];
  return Math.round((d.stats.pow * 3 + d.stats.spd + d.stats.sta * 2 + d.stats.bmb * 4 + d.stats.rng * 4) * RARITIES[d.rarity].mult * (1 + (hero.level - 1) * 0.1) * mintPower(hero));
}

export function castlesAsOne(a, b = null) {
  if (!a || !b) return a || b || null;
  const parts = a.rest >= b.rest ? [a, b] : [b, a];
  return { ...a, name: `${a.name} + ${b.name}`, slots: a.slots + b.slots, bonus: Math.max(a.bonus, b.bonus), rest: parts[0].rest, parts };
}

export function castleSeats(heroes, castle, rank = () => 0) {
  if (!castle?.parts) return null;
  const [fast, slow] = castle.parts;
  const guests = heroes.filter((x) => x.status === 'rest' && x.castle).sort((x, y) => rank(y) - rank(x));
  return new Map(guests.map((x, i) => [x.id, i < fast.slots ? fast.rest : slow.rest]));
}

export function restRateOf(hero, castle, keep = false) {
  const base = (hero.castle && castle ? castle.rest : OUTSIDE_REST) + (hero.battery ? BATTERY.bonus : 0);
  return base * (keep ? 1.2 : 1);
}

export const teamPowerOf = (heroes) => heroes.reduce((t, x) => t + (x.status !== 'idle' ? heroPowerOf(x) : 0), 0);

export function stakeMultOf(lots, heroes, at = Infinity) {
  const staked = (lots || []).reduce((t, l) => t + (l.pool === 'farm' && l.at <= at ? l.amount : 0), 0);
  return staked > 0 ? 1 + stakeFarmPct(staked, teamFactor(teamPowerOf(heroes))) / 100 : 1;
}

export function farmPerEnergyOf(h, mult = 1) {
  const r = HEROES[h.key].rarity;
  const perHour = SUMMON_COST / (FARM.days[r] * 24);
  const level = 1 + Math.min(FARM.levelCap, FARM.perLevel * (h.level - 1));
  return (perHour / 60) * (1 / OUTSIDE_REST + 1 / FARM.huntDrain) * level * mult * payoutMult() * trialFarmMult(h) * legMintMult(h);
}

export function killPayOf(h, mult = 1) {
  const r = HEROES[h.key].rarity;
  return (farmPerEnergyOf(h, mult) * FARM.huntDrain * FARM.hitsPerKill[r]) / (FARM.killsPerMin[r] * FARM.hitsPerKill[r]);
}

export const ruleRateOf = (h, mult = 1) => (FARM.killsPerMin[HEROES[h.key].rarity] / 60) * killPayOf(h, mult) * (1 + skillMods(h.key).gold / 100);

export const RETURN_MIN = 1;

export const canReturnOf = (h) => h.energy >= Math.max(1, maxEnergyOf(h) * RETURN_MIN);

export const brokenOf = (h) => h.shield <= 0;

export function hitShieldOf(h, points) {
  if (brokenOf(h)) return false;
  h.shield = Math.max(0, h.shield - points);
  if (h.shield > 0) return false;
  h.status = 'idle';
  h.hold = false;
  h.castle = false;
  return true;
}

export function restStep(heroes, dt, { castle = null, autoSend = true, keep = false, hunger = false, now = 0, starve = hunger, castleRank = null, slow = false } = {}) {
  const slots = castle ? castle.slots : 0;
  let inside = 0;
  for (const x of heroes) {
    if (x.status === 'work' && starve && hunger && !restFedSec(x, hunger, now, 1)) Object.assign(x, { status: 'rest', castle: false, hold: false });
    if (x.status !== 'rest') { x.castle = false; delete x.ate; continue; }
    if (x.castle) { if (inside < slots) inside++; else x.castle = false; }
  }
  if (autoSend && castleRank && slots > 0) {
    castleByRank(heroes.filter((x) => x.status === 'rest' && x.castle), heroes.filter((x) => x.status === 'rest' && !x.castle && !x.hold && x.energy < maxEnergyOf(x)),
      slots, castleRank, (x) => x.energy / maxEnergyOf(x));
  } else if (autoSend && inside < slots) {
    const tired = heroes.filter((x) => x.status === 'rest' && !x.castle && !x.hold && x.energy < maxEnergyOf(x))
      .sort((a, b) => a.energy / maxEnergyOf(a) - b.energy / maxEnergyOf(b));
    for (const x of tired.slice(0, slots - inside)) x.castle = true;
  }
  const seats = castleSeats(heroes, castle, castleRank || undefined);
  for (const x of heroes) {
    if (x.status !== 'rest') continue;
    const max = maxEnergyOf(x);
    const fed = restGainSec(x, hunger, now, dt, slow);
    if (fed > 0) x.energy = Math.min(max, x.energy + (fed / 60) * restRateOf(x, seats?.has(x.id) ? { rest: seats.get(x.id) } : castle, keep));
    if (x.energy >= max && !x.hold) {
      x.status = 'idle';
      x.castle = false;
      delete x.ate;
    }
  }
}

export const squirePowerOf = (h) => heroPowerOf(h) - (isTrial(h) ? 1e6 : 0);

const SQUIRE_RARITY_ORDER = Object.keys(RARITIES);
export const squireRankOf = (h) => (isTrial(h) ? -1 : Math.max(0, SQUIRE_RARITY_ORDER.indexOf(HEROES[h.key]?.rarity)));

export function squirePass(heroes, castle = null, restTired = true, mode = 'rarity', skip = null, castleRarity = false) {
  if (skip) heroes = heroes.filter((x) => !skip(x));
  const bench = heroes.filter((x) => x.status === 'idle' && !brokenOf(x) && (restTired || x.energy >= maxEnergyOf(x) * SQUIRE.ready));
  return squireStep(heroes.filter((x) => x.status === 'work' || x.status === 'rest' || bench.includes(x)), {
    cap: FIELD_CAP, slots: castle ? castle.slots : 0, ready: SQUIRE.ready, maxEnergy: maxEnergyOf, maxShield: maxShieldOf, ...squireOrderOf(mode),
    ...(castleRarity ? { castleRank: castleRarity === true ? squireRankOf : castleRarity } : {}),
  }) > 0;
}

export const squireOrderOf = (mode) => (mode === 'farm'
  ? { power: (h) => ruleRateOf(h), rank: (h) => (isTrial(h) ? -1 : 0) }
  : mode === 'kill'
    ? { power: (h) => ruleRateOf(h), rank: (h) => (isTrial(h) ? -1 : (FARM.killsPerMin[HEROES[h.key]?.rarity] || 0) * mintPower(h)) }
    : { power: squirePowerOf, rank: squireRankOf });

export const SQUIRE_MODES = ['rarity', 'farm', 'kill'];

export const SQUIRE_FOCUS = ['day', 'rarity', 'kill'];

export const squireModeOf = (f) => (f === 'rarity' || f === 'kill' ? f : 'farm');

export const squireFarmRankOf = (h) => (isTrial(h) ? -1 : ruleRateOf(h));

export const castleRankOf = (mode) => (mode === 'farm' ? squireFarmRankOf : squireRankOf);
