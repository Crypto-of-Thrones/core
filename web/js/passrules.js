import { PASS } from './data.js';
import { featureOpen, featureOpensAt, normalizePlan } from './launchplan.js';

const DAY = 86400e3;

export const ITEM_LAUNCH = Object.freeze({ ticket: 'lottery', joust: 'joust' });

export const rewardLaunched = (items, rec) => (items || []).every((it) => !ITEM_LAUNCH[it.kind] || featureOpen(ITEM_LAUNCH[it.kind], rec?.plan ?? null, (rec?.day ?? 0) * DAY));

export function rewardOpensAt(items, rec) {
  const plan = rec?.plan ?? null;
  let out = null;
  for (const it of items || []) {
    const key = ITEM_LAUNCH[it.kind];
    if (!key || featureOpen(key, plan, (rec?.day ?? 0) * DAY)) continue;
    const at = featureOpensAt(key, plan);
    if (at == null) return null;
    if (!out || at > out.at) out = { at, key };
  }
  return out;
}

export const TRACKS = ['paid', 'free'];

export const MISSIONS = PASS.missions.map((m) => m.key);

export const ROTATING = PASS.rotating.map((m) => m.key);

export const MISSION_DEFS = Object.freeze(Object.fromEntries([...PASS.missions, ...PASS.rotating].map((m) => [m.key, m])));

export const missionGoal = (key) => MISSION_DEFS[key]?.goal ?? 1;

export const rotationSeed = (day) => (Math.imul(day + 1, 0x9e3779b1) ^ 0x9a55c0de) >>> 0;

export function rotationOf(day) {
  let a = rotationSeed(day);
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const bag = [...ROTATING];
  const n = Math.min(PASS.rotatingPerDay, bag.length);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(next() * (bag.length - i));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag.slice(0, n);
}

export const dayMissions = (day) => [...MISSIONS, ...rotationOf(day)];

export const seasonOf = (now) => Math.max(1, Math.floor((now - PASS.start) / (PASS.days * DAY)) + 1);

export const seasonEnd = (season) => PASS.start + season * PASS.days * DAY;

export const dayOf = (now) => Math.floor(now / DAY);

export function passHeld(st, now) {
  const season = seasonOf(now);
  const rec = st?.pass;
  if (rec && rec.season === season && rec.owned === true) return true;
  return Array.isArray(st?.passPrepaid) && st.passPrepaid.includes(season);
}

const noneDone = () => Object.fromEntries([...MISSIONS, ...ROTATING].map((k) => [k, false]));

export const doneCount = (rec) => dayMissions(rec.day).filter((k) => rec.done[k]).length;

export const dayPoints = (rec) => dayMissions(rec.day).reduce((s, k) => s + (rec.done[k] ? MISSION_DEFS[k].pts : 0), 0);

export const allDone = (rec) => dayPoints(rec) >= PASS.dayPoints;

export const freshPass = (now = Date.now()) => ({ season: seasonOf(now), day: dayOf(now), done: noneDone(), owned: false, level: 0, earnedDay: -1, days: 0, freeDay: -1, claimed: { paid: [], free: [] }, plan: null });

export function normalizePass(p, now = Date.now()) {
  const out = freshPass(now);
  if (!p || typeof p !== 'object') return out;
  const int = (v, d) => (Number.isInteger(v) ? v : d);
  out.season = Math.max(1, int(p.season, out.season));
  out.day = int(p.day, out.day);
  for (const k of [...MISSIONS, ...ROTATING]) out.done[k] = p.done?.[k] === true;
  out.owned = p.owned === true;
  out.level = Math.max(0, Math.min(PASS.levels, int(p.level, 0)));
  out.earnedDay = int(p.earnedDay, -1);
  out.days = Math.max(0, Math.min(PASS.levels, int(p.days, 0)));
  out.freeDay = int(p.freeDay, -1);
  for (const t of TRACKS) {
    const list = Array.isArray(p.claimed?.[t]) ? p.claimed[t] : [];
    out.claimed[t] = [...new Set(list.filter((n) => Number.isInteger(n) && n >= 1 && n <= PASS.levels))];
  }
  out.plan = normalizePlan(p.plan);
  return out;
}

export const daysLeft = (rec) => Math.max(1, dayOf(seasonEnd(rec.season)) - rec.day);

export function dayValue(rec) {
  const missing = PASS.levels - rec.level;
  if (missing <= 0) return 0;
  return Math.min(missing, PASS.catchUpCap, Math.max(1, Math.ceil(missing / daysLeft(rec))));
}

export function syncPass(rec, now = Date.now()) {
  let changed = false;
  if (seasonOf(now) > rec.season) { Object.assign(rec, freshPass(now), { plan: rec.plan ?? null }); changed = true; } else if (dayOf(now) > rec.day) { rec.day = dayOf(now); rec.done = noneDone(); changed = true; }
  if (!rec.done.login) { rec.done.login = true; changed = true; }
  if (rec.level < rec.days) {
    rec.level = rec.days;
    rec.earnedDay = Math.max(rec.earnedDay, rec.freeDay);
    changed = true;
  }
  if (allDone(rec) && rec.level < PASS.levels && rec.earnedDay !== rec.day) {
    rec.level += dayValue(rec);
    rec.earnedDay = rec.day;
    changed = true;
  }
  if (allDone(rec) && rec.days < PASS.levels && rec.freeDay !== rec.day) {
    rec.days += 1;
    rec.freeDay = rec.day;
    changed = true;
  }
  return changed;
}

export function markMission(rec, key, now = Date.now()) {
  const synced = syncPass(rec, now);
  if (!dayMissions(rec.day).includes(key) || rec.done[key]) return synced;
  rec.done[key] = true;
  syncPass(rec, now);
  return true;
}

export const VOUCHERS = ['level', 'train', 'joust'];

export const freshVouchers = () => Object.fromEntries(VOUCHERS.map((k) => [k, 0]));

export function normalizeVouchers(v) {
  const out = freshVouchers();
  for (const k of VOUCHERS) if (Number.isInteger(v?.[k]) && v[k] > 0) out[k] = v[k];
  return out;
}

export function rewardTable(season = 1) {
  let table = PASS.rewards;
  for (const [from, rows] of Object.entries(PASS.seasons || {})) if (season >= Number(from)) table = rows;
  return table;
}

export const rewardOf = (n, track, season = 1) => rewardTable(season)[n - 1]?.[track] || null;

export const EARLY_KINDS = Object.freeze(new Set(['boat']));

export const earlyReward = (items) => (items || []).some((it) => EARLY_KINDS.has(it.kind));

export function rewardState(rec, n, track) {
  if (!Number.isSafeInteger(n) || !TRACKS.includes(track)) return 'none';
  const items = rewardOf(n, track, rec.season);
  if (!items) return 'none';
  if (rec.claimed[track].includes(n)) return 'claimed';
  const reached = track === 'paid' ? rec.owned && (n <= rec.level || earlyReward(items)) : n <= rec.days;
  if (!reached) return 'locked';
  return rewardLaunched(items, rec) ? 'ready' : 'soon';
}

export const readyRewards = (rec) => rewardTable(rec.season).flatMap((_, i) => TRACKS.filter((t) => rewardState(rec, i + 1, t) === 'ready').map((track) => ({ n: i + 1, track })));

export function takeReward(rec, n, track) {
  if (rewardState(rec, n, track) !== 'ready') return null;
  rec.claimed[track].push(n);
  return rewardOf(n, track, rec.season);
}
