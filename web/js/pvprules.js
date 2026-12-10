import { PVP } from './data.js';
import { fight, upsetFight } from './hero.js';
import { fieldPower, fieldLuck, battleId, luckRoll, sha256 } from './fieldluck.js';

export const H = 3600e3;
export const DAY = 24 * H;

export const newbieEnd = (born) => (born < PVP.openAt ? Math.min(born + PVP.newbie * H, PVP.openAt) : born + PVP.newbie * H);

export const protectLockEnd = () => PVP.openAt + (PVP.protectLock || 0) * H;
export const protectLockLeft = (now) => (now >= PVP.openAt ? Math.max(0, protectLockEnd() - now) : 0);

export const shieldLeft = (protUntil, now) =>
  (protectLockLeft(now) > 0 && protUntil - PVP.protect * H < PVP.openAt ? 0 : Math.max(0, protUntil - now));

export const safeCut = (now) => (protectLockLeft(now) > 0 ? Math.max(now, PVP.openAt + PVP.protect * H) : now);

export const hourOf = (now) => Math.floor(now / H);
export const dayOf = (now) => Math.floor(now / DAY);

export const listFloor = () => PVP.listMin;

export const countedMin = (chest, flat = PVP.countedFlat) => Math.min(chest * PVP.counted, flat);

export const defenseReturnPct = (n) => Math.max(0, Math.round((PVP.defenseReturnPct - (Math.max(1, n) - 1) * PVP.defenseReturnStep) * 1e4) / 1e4);

export const pvpBracket = (rarity) => (rarity === 'free' ? 'common' : String(rarity || ''));

export const rarityCap = (rarity) => PVP.rarityCap[rarity] ?? PVP.rarityCap.common;

export const battlePower = fieldPower;

export const ladderEligible = (att, dfd) => battlePower(att) >= PVP.defenseBand * battlePower(dfd);


export function battle(att, dfd, { id, round, roll, seed, revenge = false, rule }) {
  const log = [];
  let out = fight(att, dfd, log, seed);
  const luck = fieldLuck(att, dfd, out.won, roll, revenge, rule);
  if (luck.upset) {
    log.length = 0;
    out = upsetFight(att, dfd, log, seed);
  }
  const stats = (f) => ({ atk: f.atk, def: f.def, hp: f.hp });
  return { out, log, luck: { id, round, u: luck.u, roll, up: luck.upset, rev: !!revenge, att: stats(att), dfd: stats(dfd) } };
}

export function resolveRaid(k, randomness, { rule, countedFlat } = {}) {
  let won = true;
  let log = [];
  let luck = null;
  if (!k.free) {
    const roll = luckRoll(randomness, k.battle);
    const seed = Math.floor(luckRoll(randomness, battleId(k.battle, 'seed', '', '')) * 4294967296);
    const b = battle(k.att, k.dfd, { id: k.battle, round: k.round, roll, seed, revenge: k.revenge, rule });
    ({ log, luck } = b);
    won = b.out.won;
  }
  const take = won ? Math.floor(Math.min(k.chest * PVP.take, k.lootLeft)) : 0;
  const gain = Math.floor(take * PVP.toRaider);
  const flat = countedFlat ?? PVP.countedFlat;
  const floor = countedMin(k.chest / 1000, flat) * 1000;
  const counted = won && take >= floor;
  return { won, take, gain, burned: take - gain, counted, floor, flat, log, luck };
}

export async function poolHash(ids) {
  const bytes = new TextEncoder().encode(`COT-PVP-POOL-v1\n${JSON.stringify(ids)}`);
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(d, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function rowToken(salt, acct) {
  const bytes = new TextEncoder().encode(`COT-PVP-ROW-v1\n${salt}\n${acct}`);
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(d.slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
}

export const LIST_SEAL = 'COT-PVP-LIST-v2';
export const SPLIT_SEAL = 'COT-PVP-SPLIT-v2';
export function listCommit(label, list, salt, body) {
  const d = sha256(new TextEncoder().encode(`${label}\n${list}\n${salt}\n${JSON.stringify(body)}`));
  return Array.from(d, (b) => b.toString(16).padStart(2, '0')).join('');
}

export const splitFlags = (rows, pool, same) => rows.map((tk) => [tk, pool.indexOf(tk) < same]);

export const LIST_SAME = 3;

export function pickSplit(pool, same, u, n, want = LIST_SAME) {
  const top = pool.slice(0, same);
  const low = pool.slice(same);
  const total = Math.min(n, pool.length);
  const b = Math.min(low.length, Math.max(total - want, total - top.length));
  const a = total - b;
  const shuffle = (list, k, off) => {
    for (let i = 0; i < k; i++) {
      const j = i + Math.floor(u[off + i] * (list.length - i));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list.slice(0, k);
  };
  return [...shuffle(top, a, 0), ...shuffle(low, b, a)];
}
