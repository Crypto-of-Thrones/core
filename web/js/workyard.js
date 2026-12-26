
export const YARDS = Object.freeze({ quarry: 'stone', lumber: 'wood' });

export const LEVEL_TARGETS = Object.freeze(['castle', ...Object.keys(YARDS)]);

export const WORKYARD = Object.freeze({
  workerCost: 1000,
  rate: 12,
  rarity: Object.freeze({ common: 100, uncommon: 110, rare: 120, epic: 135, legendary: 155, mythic: 180 }),
  levelBonus: 10,
  storeHours: 24,
  capBase: 2,
  castleMax: 8,
  yardMax: 10,
  castleCost: Object.freeze([[1000, 1000], [2250, 2250], [4500, 4500], [8000, 8000], [13500, 13500], [21500, 21500], [32500, 32500]].map(Object.freeze)),
  yardCost: Object.freeze({
    quarry: Object.freeze([[400, 800], [800, 1500], [1300, 2500], [2000, 4000], [3000, 6000], [4300, 8500], [6000, 11800], [8000, 15800], [10300, 20500]].map(Object.freeze)),
    lumber: Object.freeze([[800, 400], [1500, 800], [2500, 1300], [4000, 2000], [6000, 3000], [8500, 4300], [11800, 6000], [15800, 8000], [20500, 10300]].map(Object.freeze)),
  }),
});

export const WALL = Object.freeze({ levels: 100, levelWood: 10000, defense: 1, stages: 10 });
export const WALL_WOOD = WALL.levels * WALL.levelWood;
export const wallStage = (n) => Math.floor((Math.max(0, Math.min(WALL.levels, n)) * WALL.stages) / WALL.levels);

export const WORKER_LIFE = Object.freeze({ days: 30, from: Date.UTC(2026, 11, 27, 3) });

export const workerDies = (born) => Math.max(WORKER_LIFE.from, Number.isFinite(born) ? born : 0) + WORKER_LIFE.days * 86400e3;

export const workerDaysLeft = (born, now) => Math.min(WORKER_LIFE.days, Math.max(0, Math.ceil((workerDies(born) - now) / 86400e3)));

const HOUR = 3600e3;
const lvl = (x, max) => (Number.isSafeInteger(x) && x >= 1 && x <= max ? x : 1);
const count = (x) => (Number.isSafeInteger(x) && x >= 0 ? x : 0);

const staffId = (id) => typeof id === 'string' && /^s[1-9][0-9]{0,8}$/.test(id);

export function normalizeWorkyard(r, now = 0) {
  const src = r && typeof r === 'object' ? r : {};
  const yards = {};
  const seen = new Set();
  for (const k of Object.keys(YARDS)) {
    const y = src.yards?.[k] && typeof src.yards[k] === 'object' ? src.yards[k] : {};
    const crew = [];
    for (const c of Array.isArray(y.crew) ? y.crew : []) {
      if (!Array.isArray(c) || !staffId(c[0]) || seen.has(c[0]) || !Object.hasOwn(WORKYARD.rarity, c[1])) continue;
      seen.add(c[0]);
      crew.push(Number.isFinite(c[2]) ? [c[0], c[1], c[2]] : [c[0], c[1]]);
    }
    yards[k] = { workers: count(y.workers), level: lvl(y.level, WORKYARD.yardMax), at: Number.isFinite(y.at) ? y.at : now, held: count(y.held), crew };
  }
  return buryCrew({ castle: lvl(src.castle, WORKYARD.castleMax), stone: count(src.stone), wood: count(src.wood), wall: Math.min(WALL_WOOD, count(src.wall)), yards }, now);
}

export function buryCrew(r, now) {
  for (const y of Object.values(r.yards)) {
    const dead = y.crew.filter((c) => workerDies(c[2]) <= now).sort((a, b) => workerDies(a[2]) - workerDies(b[2]));
    for (const c of dead) {
      bank(y, Math.max(y.at, workerDies(c[2])));
      y.crew.splice(y.crew.indexOf(c), 1);
    }
  }
  return r;
}

export const capOf = (castle) => WORKYARD.capBase + lvl(castle, WORKYARD.castleMax);

export const headsOf = (y) => count(y?.workers) + (Array.isArray(y?.crew) ? y.crew.length : 0);

const powerOf = (y) => count(y?.workers) * 100 + (Array.isArray(y?.crew) ? y.crew : []).reduce((s, c) => s + (WORKYARD.rarity[c?.[1]] || 0), 0);

export const ratePerHour = (y) => (powerOf(y) * WORKYARD.rate * (100 + WORKYARD.levelBonus * (lvl(y?.level, WORKYARD.yardMax) - 1))) / 10000;

export const storeOf = (y) => Math.floor(ratePerHour(y) * WORKYARD.storeHours);

export function readyOf(y, now) {
  const made = Math.floor((ratePerHour(y) * Math.max(0, now - y.at)) / HOUR);
  return Math.max(count(y.held), Math.min(storeOf(y), count(y.held) + made));
}

function bank(y, now) {
  y.held = readyOf(y, now);
  y.at = now;
}

export function levelCost(target, level) {
  const list = target === 'castle' ? WORKYARD.castleCost : WORKYARD.yardCost[target];
  if (!list || !Number.isSafeInteger(level) || level < 1 || level > list.length) return null;
  return list[level - 1];
}

export const levelOf = (r, target) => (target === 'castle' ? r.castle : r.yards[target]?.level);

export function hireBlock(r, yard) {
  if (!Object.hasOwn(YARDS, yard)) return 'yardSite';
  return headsOf(r.yards[yard]) >= capOf(r.castle) ? 'yardCap' : '';
}

export const HIRE_UNTIL = Date.UTC(2026, 11, 26, 3);

export const YARDS_FROM = HIRE_UNTIL;

export const yardsOpen = (now) => now >= YARDS_FROM;

export function postBlock(r, yard, id, rarity) {
  if (!Object.hasOwn(YARDS, yard)) return 'yardSite';
  if (!staffId(id) || !Object.hasOwn(WORKYARD.rarity, rarity)) return 'yardWorker';
  if (Object.values(r.yards).some((y) => y.crew.some((c) => c[0] === id))) return 'yardBusy';
  return headsOf(r.yards[yard]) >= capOf(r.castle) ? 'yardCap' : '';
}

export function postWorker(r, yard, id, rarity, now, born = undefined) {
  const y = r.yards[yard];
  bank(y, now);
  y.crew.push(Number.isFinite(born) ? [id, rarity, born] : [id, rarity]);
  return { from: headsOf(y) - 1, to: headsOf(y) };
}

export function unpostBlock(r, yard, id) {
  if (!Object.hasOwn(YARDS, yard)) return 'yardSite';
  return r.yards[yard].crew.some((c) => c[0] === id) ? '' : 'yardWorker';
}

export function unpostWorker(r, yard, id, now) {
  const y = r.yards[yard];
  bank(y, now);
  const i = y.crew.findIndex((c) => c[0] === id);
  const [, rarity] = y.crew.splice(i, 1)[0];
  return { rarity, from: headsOf(y) + 1, to: headsOf(y) };
}

export function hireWorker(r, yard, now) {
  const y = r.yards[yard];
  bank(y, now);
  y.workers += 1;
  return { from: y.workers - 1, to: y.workers };
}

export function collectBlock(r, yard, now) {
  if (!Object.hasOwn(YARDS, yard)) return 'yardSite';
  return readyOf(r.yards[yard], now) < 1 ? 'yardEmpty' : '';
}

export function collectYard(r, yard, now) {
  const y = r.yards[yard];
  const n = readyOf(y, now);
  const res = YARDS[yard];
  r[res] += n;
  y.held = 0;
  y.at = now;
  return { res, n };
}

export function levelBlock(r, target) {
  if (!LEVEL_TARGETS.includes(target)) return 'yardSite';
  const cost = levelCost(target, levelOf(r, target));
  if (!cost) return 'yardMax';
  return r.stone < cost[0] || r.wood < cost[1] ? 'yardShort' : '';
}

export function raiseLevel(r, target, now) {
  const from = levelOf(r, target);
  const [stone, wood] = levelCost(target, from);
  r.stone -= stone;
  r.wood -= wood;
  if (target === 'castle') r.castle += 1;
  else {
    bank(r.yards[target], now);
    r.yards[target].level += 1;
  }
  return { target, from, to: from + 1, stone, wood };
}

export const wallLevel = (wood) => Math.floor(Math.min(WALL_WOOD, count(wood)) / WALL.levelWood);

export const wallDefense = (rec) => wallLevel(rec?.wall) * WALL.defense;

export function wallFighter(f, rec) {
  const d = wallDefense(rec);
  return d ? { ...f, def: f.def + d } : f;
}

export function wallBlock(r, n) {
  if (r.wall >= WALL_WOOD) return 'wallDone';
  if (!Number.isSafeInteger(n) || n < 1 || n > WALL_WOOD - r.wall) return 'wallOver';
  return r.wood < n ? 'wallShort' : '';
}

export function buildWall(r, n) {
  const from = r.wall;
  r.wood -= n;
  r.wall += n;
  return { from, to: r.wall, wood: n };
}
