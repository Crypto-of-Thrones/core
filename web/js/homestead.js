import { HOMESTEAD, HEROES, isMint200 } from './data.js';
import { rollRarity } from './summon.js';
import { deathOf, isOff, setPower } from './mercdeath.js';
import { workerDies } from './workyard.js';

export const CROPS = Object.keys(HOMESTEAD.crops);
export const TREES = Object.keys(HOMESTEAD.trees);
export const FISH = Object.keys(HOMESTEAD.fish);

export const BUILDINGS = Object.keys(HOMESTEAD.buildings);
export const GOODS = Object.keys(HOMESTEAD.recipes);
export const DISHES = GOODS.filter((k) => HOMESTEAD.recipes[k].energy > 0);

export const SITES = Object.freeze({ field: HOMESTEAD.fields * HOMESTEAD.slots, forest: HOMESTEAD.forest, lake: HOMESTEAD.lake });

export const CATCH_LOG = 12;

export const FISH_DRAW = 2;

export const workerDef = (rarity) => HOMESTEAD.workers[rarity] || null;

export const validItem = (site, item) => (site === 'field' ? Object.hasOwn(HOMESTEAD.crops, item)
  : site === 'forest' ? Object.hasOwn(HOMESTEAD.trees, item) : site === 'lake' && item === 'fish');

const baseMin = (site, item) => (site === 'field' ? HOMESTEAD.crops[item].minutes : site === 'forest' ? HOMESTEAD.trees[item].minutes : HOMESTEAD.fishing.minutes);

const baseHaul = (site, item) => (site === 'field' ? HOMESTEAD.crops[item].yield : site === 'forest' ? HOMESTEAD.trees[item].wood : HOMESTEAD.fishing.catch);

export const taskMs = (site, item, rarity) => Math.round((baseMin(site, item) * 60) / workerDef(rarity).speed) * 1000;

export const taskYield = (site, item, rarity) => Math.max(1, Math.round(baseHaul(site, item) * workerDef(rarity).yield));

const startBuildings = () => (HOMESTEAD.prebuilt ? Object.fromEntries(Object.keys(HOMESTEAD.buildings).map((k) => [k, { end: 0 }])) : {});

export const freshHomestead = () => ({
  workers: [], next: 1, tasks: [], tnext: 1, barn: { crops: {}, wood: 0, fish: {}, goods: {} }, catches: [], best: {}, seeded: false,
  buildings: startBuildings(), jobs: [], knext: 1, meals: { day: 0, fed: {} },
  auto: { owned: false, plots: {} },
  staff: [], snext: 1,
});

const DAY_MS = 864e5;
const ID = /^[A-Za-z0-9_:-]{1,64}$/;
const posInt = (x) => Number.isSafeInteger(x) && x > 0;
const count = (x) => { const n = Math.floor(Number(x)); return Number.isFinite(n) && n > 0 ? n : 0; };

function counts(o, keys) {
  const out = {};
  for (const k of keys) { const n = count(o?.[k]); if (n) out[k] = n; }
  return out;
}

function nextId(n, list, prefix) {
  let out = posInt(n) ? n : 1;
  for (const x of list) { const k = Number(String(x.id).slice(prefix.length)); if (x.id.startsWith(prefix) && Number.isSafeInteger(k) && k >= out) out = k + 1; }
  return out;
}

export function normalizeHomestead(r, now = undefined) {
  const out = freshHomestead();
  if (!r || typeof r !== 'object') return out;
  const staffIds = new Set();
  for (const w of Array.isArray(r.staff) ? r.staff : []) {
    if (!w || !isStaffId(w.id) || staffIds.has(w.id) || !workerDef(w.rarity)) continue;
    staffIds.add(w.id);
    out.staff.push({ id: w.id, rarity: w.rarity, ...(STAFF_POSTS.includes(w.post) ? { post: w.post } : {}), ...(Number.isFinite(w.born) ? { born: w.born } : {}) });
  }
  out.snext = nextId(r.snext, out.staff, 's');
  const seen = new Set();
  for (const w of Array.isArray(r.workers) ? r.workers : []) {
    if (!w || typeof w.id !== 'string' || !ID.test(w.id) || seen.has(w.id) || !workerDef(w.rarity)) continue;
    if (isStaffId(w.id)) {
      const s = out.staff.find((x) => x.id === w.id);
      if (!s || s.post) continue;
      seen.add(w.id);
      out.workers.push({ id: w.id, rarity: s.rarity });
      continue;
    }
    seen.add(w.id);
    out.workers.push(Object.hasOwn(HEROES, w.key) ? { id: w.id, rarity: w.rarity, key: w.key } : { id: w.id, rarity: w.rarity });
  }
  const rarity = Object.fromEntries(out.workers.map((w) => [w.id, w.rarity]));
  const busy = new Set();
  const used = new Set();
  const tids = new Set();
  for (const x of Array.isArray(r.tasks) ? r.tasks : []) {
    if (x && !rarity[x.worker] && typeof x.worker === 'string' && ID.test(x.worker) && workerDef(x.rarity)) rarity[x.worker] = x.rarity;
    if (!x || typeof x.id !== 'string' || !ID.test(x.id) || tids.has(x.id) || !rarity[x.worker] || (holdsWorker(x) && busy.has(x.worker))) continue;
    if (!Object.hasOwn(SITES, x.site) || !Number.isSafeInteger(x.slot) || x.slot < 0 || x.slot >= SITES[x.site] || used.has(`${x.site}:${x.slot}`)) continue;
    if (!validItem(x.site, x.item) || !Number.isFinite(x.start) || !Number.isFinite(x.end) || x.end < x.start || !posInt(x.n)) continue;
    tids.add(x.id);
    if (holdsWorker(x)) busy.add(x.worker);
    used.add(`${x.site}:${x.slot}`);
    out.tasks.push({ id: x.id, worker: x.worker, rarity: rarity[x.worker], site: x.site, slot: x.slot, item: x.item, start: x.start, end: x.end, n: x.n });
  }
  out.next = nextId(r.next, out.workers, 'w');
  out.tnext = nextId(r.tnext, out.tasks, 't');
  const b = r.barn && typeof r.barn === 'object' ? r.barn : {};
  out.barn = { crops: counts(b.crops, CROPS), wood: count(b.wood), fish: counts(b.fish, FISH), goods: counts(b.goods, GOODS) };
  if (!HOMESTEAD.prebuilt) for (const k of BUILDINGS) { const e = r.buildings?.[k]?.end; if (Number.isFinite(e)) out.buildings[k] = { end: e }; }
  const jids = new Set();
  const jbld = {};
  for (const j of Array.isArray(r.jobs) ? r.jobs : []) {
    const d = j && HOMESTEAD.recipes[j.recipe];
    if (!d || !Object.hasOwn(HOMESTEAD.recipes, j.recipe) || typeof j.id !== 'string' || !ID.test(j.id) || jids.has(j.id) || j.bld !== d.at || (jbld[j.bld] || 0) >= HOMESTEAD.queue.pass || !out.buildings[j.bld]) continue;
    if (!HOMESTEAD.batches.includes(j.n) || !Number.isFinite(j.start) || !Number.isFinite(j.end) || j.end < j.start) continue;
    jids.add(j.id);
    jbld[j.bld] = (jbld[j.bld] || 0) + 1;
    const took = counts(j.used, ['wood', ...CROPS, ...FISH, ...GOODS]);
    out.jobs.push({ id: j.id, bld: j.bld, recipe: j.recipe, n: j.n, start: j.start, end: j.end, ...(Object.keys(took).length ? { used: took } : {}) });
  }
  out.knext = nextId(r.knext, out.jobs, 'k');
  const m = r.meals && typeof r.meals === 'object' ? r.meals : {};
  out.meals = { day: Number.isSafeInteger(m.day) && m.day > 0 ? m.day : 0, fed: {} };
  for (const [k, v] of Object.entries(m.fed && typeof m.fed === 'object' ? m.fed : {})) if (ID.test(k) && count(v)) out.meals.fed[k] = count(v);
  const okFish = (f) => f && Object.hasOwn(HOMESTEAD.fish, f.sp) && Number.isFinite(f.cm) && f.cm > 0 && Number.isFinite(f.kg) && f.kg > 0;
  out.catches = (Array.isArray(r.catches) ? r.catches : []).filter(okFish).slice(0, CATCH_LOG).map((f) => ({ sp: f.sp, cm: f.cm, kg: f.kg, at: Number.isFinite(f.at) ? f.at : 0 }));
  for (const sp of FISH) if (okFish({ sp, ...r.best?.[sp] })) out.best[sp] = { cm: r.best[sp].cm, kg: r.best[sp].kg };
  out.seeded = r.seeded === true;
  out.auto.owned = r.auto?.owned === true;
  if (Number.isFinite(r.auto?.at)) out.auto.at = r.auto.at;
  if (Number.isFinite(r.auto?.until)) out.auto.until = r.auto.until;
  else if (out.auto.owned && Number.isFinite(out.auto.at)) out.auto.until = out.auto.at + HOMESTEAD.auto.days * DAY_MS;
  if (Number.isFinite(r.auto?.mercUntil)) out.auto.mercUntil = r.auto.mercUntil;
  for (const [k, item] of Object.entries(r.auto?.plots && typeof r.auto.plots === 'object' ? r.auto.plots : {})) {
    const m = /^(field|lake):(\d{1,2})$/.exec(k);
    if (m && Number(m[2]) < SITES[m[1]] && validItem(m[1], item)) out.auto.plots[k] = item;
    const b = /^([a-z]+):0$/.exec(k);
    if (b && BUILDINGS.includes(b[1]) && autoCookRecipe(b[1], item)) out.auto.plots[k] = item;
  }
  return now === undefined ? out : dropDeadStaff(out, now);
}

export const holdsWorker = (x) => x.site !== 'field';

export const taskOf = (r, id) => r.tasks.filter((x) => x.worker === id).sort((a, b) => a.end - b.end)[0] || null;

export const slotTask = (r, site, slot) => r.tasks.find((x) => x.site === site && x.slot === slot) || null;

export function idleWorkers(r, at = undefined) {
  const rank = Object.keys(HOMESTEAD.workers);
  return r.workers.filter((w) => !taskOf(r, w.id) && (at === undefined || worksAt(w.id, at, r)))
    .sort((a, b) => rank.indexOf(b.rarity) - rank.indexOf(a.rarity));
}


export const isStaffId = (id) => typeof id === 'string' && /^s[1-9][0-9]{0,8}$/.test(id);

export const STAFF_POSTS = Object.freeze(['quarry', 'lumber']);

export const staffLives = (r, id, at) => { const w = r?.staff?.find((x) => x.id === id); return !w || at < workerDies(w.born); };

export function dropDeadStaff(r, now) {
  const gone = new Set(r.staff.filter((w) => now >= workerDies(w.born) && !taskOf(r, w.id)).map((w) => w.id));
  if (gone.size) {
    r.staff = r.staff.filter((w) => !gone.has(w.id));
    r.workers = r.workers.filter((w) => !gone.has(w.id));
  }
  return r;
}

export const worksAt = (id, at, r = null) => (isStaffId(id) ? staffLives(r, id, at) : at < HOMESTEAD.staff.from || at < mercGraceUntil(r));

export const mercGraceUntil = (r) => Math.min(paidGraceUntil(r), HOMESTEAD.staff.mercsOut);

export function paidGraceUntil(r) {
  if (r?.auto?.owned !== true || !(r.auto.at < HOMESTEAD.staff.from)) return 0;
  return Number.isFinite(r.auto.mercUntil) ? r.auto.mercUntil : autoUntil(r);
}

export function mercsLeave(st, at) {
  const r = st?.homestead;
  if (!Array.isArray(r?.workers) || worksAt('', at, r) || r.workers.every((w) => isStaffId(w?.id))) return null;
  const end = Math.max(HOMESTEAD.staff.from, mercGraceUntil(r));
  const owed = Math.min(end, autoUntil(r));
  let any = false;
  const left = [];
  const workers = r.workers.filter((w) => {
    if (isStaffId(w?.id)) return true;
    const h = (st.heroes || []).find((x) => x?.id === w?.id);
    if (!h) return false;
    if (setPower(h, false, h.paused > 0 ? Math.max(end, Math.min(at, HOMESTEAD.staff.mercsOut)) : end)) {
      Object.assign(h, { status: 'idle', castle: false, hold: false });
      delete h.pin;
      any = true;
    }
    if ((r.tasks || []).some((x) => x.worker === h.id && x.end < owed && !!autoItem(r, x.site, x.slot))) return true;
    left.push([h.id, h.key, w.rarity, h.off]);
    return false;
  });
  if (workers.length === r.workers.length) return any ? left : null;
  st.homestead = { ...r, workers };
  return left;
}

export const staffOpen = (now, dev = false) => dev || now >= HOMESTEAD.staff.from;

export const staffOf = (r, id) => r.staff.find((w) => w.id === id) || null;

export const staffWhere = (r, w) => (w.post ? w.post : r.workers.some((x) => x.id === w.id) ? 'farm' : 'idle');

export function staffSummonBlock(r, n, now, dev = false) {
  if (!HOMESTEAD.summon.batches.includes(n)) return 'batch';
  if (!staffOpen(now, dev)) return 'soon';
  return r.staff.length + n > HOMESTEAD.staff.cap ? 'cap' : '';
}

export function addStaff(r, rarity, born = undefined) {
  const w = { id: `s${r.snext++}`, rarity, ...(Number.isFinite(born) ? { born } : {}) };
  r.staff.push(w);
  return w;
}

export function tradeHeroBlock(st, h, now) {
  if (!h || !HEROES[h.key]) return 'hero';
  if (HEROES[h.key].rarity !== HOMESTEAD.trade.rarity) return 'rarity';
  if (h.trial) return 'trial';
  if (h.free === true) return 'free';
  if (isMint200(h)) return 'mint200';
  if (h.school || st?.school?.rented?.some((x) => x.heroId === h.id)) return 'school';
  if (Number.isFinite(h.off)) return 'off';
  if (deathOf(h, now)) return 'dead';
  if (h.joust) return 'joust';
  if (h.status === 'work') return 'work';
  if (h.status === 'rest' && h.castle) return 'castle';
  if (onFarm(st, h.id)) return 'farm';
  return '';
}

export function tradeBlock(r, n, now, dev = false) {
  if (!Number.isSafeInteger(n) || n < 1 || n > HOMESTEAD.trade.max) return 'batch';
  if (!staffOpen(now, dev)) return 'soon';
  return r.staff.length + n * HOMESTEAD.trade.per > HOMESTEAD.staff.cap ? 'cap' : '';
}

const lockEnd = (st, h) => st?.ark?.locks?.hero?.[h.id] || 0;
const LOCK_FOREVER = Date.UTC(9999, 11, 31);

export function tradeableHeroes(st, heroes, now) {
  const farmed = (h) => (Number.isFinite(h.farmed) ? h.farmed : 0);
  return (Array.isArray(heroes) ? heroes : []).filter((h) => !tradeHeroBlock(st, h, now) && lockEnd(st, h) <= now)
    .sort((a, b) => ((a.level || 1) - (b.level || 1)) || (farmed(b) - farmed(a)));
}

export function tradeWhy(st, h, now) {
  const why = tradeHeroBlock(st, h, now), until = lockEnd(st, h);
  if (until <= now || !['', 'off', 'joust', 'work', 'castle', 'farm'].includes(why)) return { why };
  return until < LOCK_FOREVER ? { why: 'locked', until } : { why: 'never' };
}

export function staffFarmBlock(r, id) {
  const w = staffOf(r, id);
  if (!w) return 'worker';
  if (staffWhere(r, w) !== 'idle') return 'busy';
  return r.workers.length >= HOMESTEAD.crew.cap ? 'cap' : '';
}

export function staffToFarm(r, id) {
  const w = { id, rarity: staffOf(r, id).rarity };
  r.workers.push(w);
  return w;
}

export function staffPostBlock(r, id, post) {
  const w = staffOf(r, id);
  if (!w) return 'worker';
  if (!STAFF_POSTS.includes(post)) return 'site';
  return staffWhere(r, w) !== 'idle' ? 'busy' : '';
}

export const staffUnpostBlock = (r, id) => { const w = staffOf(r, id); return !w ? 'worker' : w.post ? '' : 'idle'; };

export function setStaffPost(r, id, post) {
  const w = staffOf(r, id);
  const from = w.post || null;
  if (post) w.post = post;
  else delete w.post;
  return { id, rarity: w.rarity, from, to: post || null };
}

export const passPlot = (site, slot) => site === 'field' && HOMESTEAD.passFields.includes(Math.floor(slot / HOMESTEAD.slots));

export function assignBlock(r, workerId, site, slot, item, pass = false, now = undefined) {
  if (!r.workers.some((w) => w.id === workerId)) return 'worker';
  if (taskOf(r, workerId)) return 'busy';
  if (now !== undefined && !worksAt(workerId, now, r)) return isStaffId(workerId) ? 'worker' : 'merc';
  if (!Object.hasOwn(SITES, site)) return 'site';
  if (site === 'forest' && !HOMESTEAD.forestOpen) return 'site';
  if (!Number.isSafeInteger(slot) || slot < 0 || slot >= SITES[site]) return 'slot';
  if (!pass && passPlot(site, slot)) return 'pass';
  if (slotTask(r, site, slot)) return 'taken';
  if (!validItem(site, item)) return 'item';
  if (site === 'field' && HOMESTEAD.crops[item].retired) return 'item';
  return '';
}

export function startTask(r, workerId, site, slot, item, now) {
  const rarity = r.workers.find((w) => w.id === workerId).rarity;
  const x = { id: `t${r.tnext++}`, worker: workerId, rarity, site, slot, item, start: now, end: now + taskMs(site, item, rarity), n: taskYield(site, item, rarity) };
  r.tasks.push(x);
  return x;
}

export function collectBlock(r, taskId, now) {
  const x = r.tasks.find((y) => y.id === taskId);
  if (!x) return 'task';
  return now < x.end ? 'early' : '';
}

export function closeTask(r, taskId) {
  const i = r.tasks.findIndex((y) => y.id === taskId);
  if (i < 0) return undefined;
  return r.tasks.splice(i, 1)[0];
}

export function harvestTask(r, taskId) {
  const x = closeTask(r, taskId);
  if (!x) return null;
  if (x.site === 'field') r.barn.crops[x.item] = (r.barn.crops[x.item] || 0) + x.n;
  else r.barn.wood += x.n;
  return { task: x.id, site: x.site, item: x.item, n: x.n };
}

export function fishSpecies(u) {
  const total = FISH.reduce((s, k) => s + HOMESTEAD.fish[k].weight, 0);
  let n = u * total;
  for (const k of FISH) if ((n -= HOMESTEAD.fish[k].weight) < 0) return k;
  return FISH[FISH.length - 1];
}

export function fishOf(u0, u1) {
  const sp = fishSpecies(u0);
  const d = HOMESTEAD.fish[sp];
  const cm = Math.round((d.cm[0] + (d.cm[1] - d.cm[0]) * u1 * u1) * 10) / 10;
  const kg = Math.round(Math.max(d.kg[0], d.kg[1] * (cm / d.cm[1]) ** 3) * 100) / 100;
  return { sp, cm, kg };
}

export function rollCatch(n, rng = Math.random) {
  return Array.from({ length: n }, () => { const u0 = rng(); return fishOf(u0, rng()); });
}

export function fishValue(f) {
  const d = HOMESTEAD.fish[f.sp];
  return Math.round(d.value * (1 + (f.cm - d.cm[0]) / (d.cm[1] - d.cm[0])));
}

export function stowFish(r, fish, now) {
  for (const f of fish) {
    r.barn.fish[f.sp] = (r.barn.fish[f.sp] || 0) + 1;
    r.catches.unshift({ sp: f.sp, cm: f.cm, kg: f.kg, at: now });
    const b = r.best[f.sp];
    if (!b || f.cm > b.cm) r.best[f.sp] = { cm: f.cm, kg: f.kg };
  }
  r.catches.length = Math.min(r.catches.length, CATCH_LOG);
}

export function landFish(r, taskId, fish, now) {
  const x = closeTask(r, taskId);
  if (!x) return null;
  stowFish(r, fish, now);
  return { task: x.id, n: x.n, fish };
}

export const rollWorkers = (n, rng = Math.random) => Array.from({ length: n }, () => rollRarity(rng));

export function summonBlock(r, n) {
  if (!HOMESTEAD.summon.batches.includes(n)) return 'batch';
  return r.workers.length + n > HOMESTEAD.summon.cap ? 'cap' : '';
}

export function addWorker(r, rarity) {
  const w = { id: `w${r.next++}`, rarity };
  r.workers.push(w);
  return w;
}

export function seedWorkers(r) {
  if (r.seeded) return [];
  r.seeded = true;
  return Array.from({ length: HOMESTEAD.summon.start }, () => addWorker(r, 'common'));
}


const crewRarity = (h) => (h && Object.hasOwn(HEROES, h.key) && workerDef(HEROES[h.key].rarity) ? HEROES[h.key].rarity : null);

export function crewBlock(r, h, now = undefined) {
  if (now !== undefined && !worksAt('', now, r)) return 'closed';
  if (!crewRarity(h) || h.trial || isMint200(h)) return 'hero';
  if (r.workers.some((w) => w.id === h.id)) return 'crew';
  return r.workers.length >= HOMESTEAD.crew.cap ? 'cap' : '';
}

export function hireHero(r, h) {
  const w = { id: h.id, rarity: crewRarity(h), key: h.key };
  r.workers.push(w);
  return w;
}

export function dismissBlock(r, id) {
  if (!r.workers.some((w) => w.id === id)) return 'worker';
  return taskOf(r, id) ? 'busy' : '';
}

export function dismissHero(r, id) {
  const i = r.workers.findIndex((w) => w.id === id);
  if (i < 0) return undefined;
  return r.workers.splice(i, 1)[0];
}

export function syncCrew(r, heroes) {
  const by = new Map((Array.isArray(heroes) ? heroes : []).filter((h) => crewRarity(h) && !h.trial).map((h) => [h.id, h]));
  r.workers = r.workers.filter((w) => isStaffId(w.id) || by.has(w.id))
    .map((w) => (isStaffId(w.id) ? w : { id: w.id, rarity: crewRarity(by.get(w.id)), key: by.get(w.id).key }));
  return r;
}

export const onFarm = (st, id) => Array.isArray(st?.homestead?.workers) && st.homestead.workers.some((w) => w?.id === id);

export const ownedHeroes = (st) => [
  ...(Array.isArray(st?.heroes) ? st.heroes : []),
  ...(Array.isArray(st?.dungeon?.runs) ? st.dungeon.runs : []).flatMap((x) => (Array.isArray(x?.party) ? x.party : [])),
  ...(Array.isArray(st?.expedition?.voyages) ? st.expedition.voyages : []).flatMap((x) => (Array.isArray(x?.party) ? x.party : [])),
];

export function barnValue(r) {
  let v = 0;
  for (const [k, n] of Object.entries(r.barn.crops)) v += n * HOMESTEAD.crops[k].value;
  for (const [k, n] of Object.entries(r.barn.fish)) v += n * HOMESTEAD.fish[k].value;
  return v;
}


export const builtAt = (r, key, now) => Number.isFinite(r.buildings[key]?.end) && now >= r.buildings[key].end;

export function buildBlock(r, key, now) {
  const d = Object.hasOwn(HOMESTEAD.buildings, key) ? HOMESTEAD.buildings[key] : null;
  if (!d) return 'building';
  if (r.buildings[key]) return 'built';
  if (d.needs && !builtAt(r, d.needs, now)) return 'needs';
  return r.barn.wood < d.wood ? 'wood' : '';
}

export function finishBuildings(r, now) {
  const done = BUILDINGS.filter((k) => !builtAt(r, k, now));
  for (const k of done) r.buildings[k] = { end: now };
  return done;
}

export function startBuild(r, key, now) {
  const d = HOMESTEAD.buildings[key];
  r.barn.wood -= d.wood;
  r.buildings[key] = { end: now + d.minutes * 60000 };
  return { bld: key, wood: d.wood, end: r.buildings[key].end };
}

const GENERIC_FISH = FISH.filter((sp) => !Object.values(HOMESTEAD.recipes).some((rc) => Object.hasOwn(rc.in, sp)))
  .sort((a, b) => HOMESTEAD.fish[a].value - HOMESTEAD.fish[b].value);

const sourcesOf = (key) => (key === 'grain' ? HOMESTEAD.grain : key === 'fish' ? GENERIC_FISH : [key]);

const shelf = (r, k) => (k === 'wood' ? null : Object.hasOwn(HOMESTEAD.crops, k) ? r.barn.crops : Object.hasOwn(HOMESTEAD.fish, k) ? r.barn.fish : r.barn.goods);

export function stockOf(r, key) {
  if (key === 'wood') return r.barn.wood;
  return sourcesOf(key).reduce((s, k) => s + (shelf(r, k)[k] || 0), 0);
}

function takeStock(r, key, n) {
  const used = {};
  if (key === 'wood') { r.barn.wood -= n; return { wood: n }; }
  for (const k of sourcesOf(key)) {
    const o = shelf(r, k);
    const x = Math.min(n, o[k] || 0);
    if (!x) continue;
    o[k] -= x;
    if (!o[k]) delete o[k];
    used[k] = x;
    n -= x;
    if (!n) break;
  }
  return used;
}

export const queueCap = (pass) => (pass ? HOMESTEAD.queue.pass : HOMESTEAD.queue.free);

export const jobsAt = (r, bld) => r.jobs.filter((j) => j.bld === bld).sort((a, b) => a.start - b.start);

export const jobAt = (r, bld) => jobsAt(r, bld)[0] || null;

export function cookBlock(r, recipe, n, now, cap = HOMESTEAD.queue.free) {
  const d = Object.hasOwn(HOMESTEAD.recipes, recipe) ? HOMESTEAD.recipes[recipe] : null;
  if (!d) return 'recipe';
  if (!HOMESTEAD.batches.includes(n)) return 'batch';
  if (n > HOMESTEAD.batchesFree && cap < HOMESTEAD.queue.pass) return 'pass';
  if (!builtAt(r, d.at, now)) return 'building';
  if (jobsAt(r, d.at).length >= cap) return cap < HOMESTEAD.queue.pass ? 'busy' : 'queue';
  return Object.entries(d.in).every(([k, q]) => stockOf(r, k) >= q * n) ? '' : 'stock';
}

export function startCook(r, recipe, n, now) {
  const d = HOMESTEAD.recipes[recipe];
  const used = {};
  for (const [k, q] of Object.entries(d.in)) for (const [x, u] of Object.entries(takeStock(r, k, q * n))) used[x] = (used[x] || 0) + u;
  const start = Math.max(now, ...jobsAt(r, d.at).map((j) => j.end));
  const job = { id: `k${r.knext++}`, bld: d.at, recipe, n, start, end: start + d.minutes * n * 60000, used };
  r.jobs.push(job);
  return { job, used };
}

export function cancelBlock(r, jobId, now) {
  const j = r.jobs.find((x) => x.id === jobId);
  if (!j?.used) return 'job';
  if (HOMESTEAD.recipes[j.recipe].paid) return 'paid';
  return now >= j.end ? 'ready' : '';
}

export function cancelJob(r, jobId, now) {
  const i = r.jobs.findIndex((x) => x.id === jobId);
  if (i < 0) return null;
  const j = r.jobs.splice(i, 1)[0];
  for (const [k, u] of Object.entries(j.used)) {
    if (k === 'wood') r.barn.wood += u;
    else shelf(r, k)[k] = (shelf(r, k)[k] || 0) + u;
  }
  let free = now;
  for (const x of jobsAt(r, j.bld)) {
    if (x.start > now) { x.end += free - x.start; x.start = free; }
    free = Math.max(now, x.end);
  }
  const autoOff = autoOwned(r, now) && autoItem(r, j.bld, 0) === j.recipe;
  if (autoOff) setAutoPlot(r, j.bld, 0, null);
  return { job: j.id, recipe: j.recipe, n: j.n, back: j.used, ...(autoOff ? { autoOff } : {}) };
}

export function serveBlock(r, jobId, now) {
  const j = r.jobs.find((x) => x.id === jobId);
  if (!j) return 'job';
  return now < j.end ? 'early' : '';
}

export function serveJob(r, jobId) {
  const i = r.jobs.findIndex((x) => x.id === jobId);
  if (i < 0) return null;
  const j = r.jobs.splice(i, 1)[0];
  const n = j.n * HOMESTEAD.recipes[j.recipe].out;
  r.barn.goods[j.recipe] = (r.barn.goods[j.recipe] || 0) + n;
  return { job: j.id, recipe: j.recipe, n };
}

export const mealDay = (now) => Math.floor(now / 86400000) + 1;

export const hungerOn = (systemOn) => !!(HOMESTEAD.food.required && systemOn);

export const fedToday = (r, heroId, now) => (r.meals.day === mealDay(now) ? r.meals.fed[heroId] || 0 : 0);

export const hungerBarMs = () => HOMESTEAD.food.barHours * 3600000;

export const nextFoodReset = (now) => mealDay(now) * 86400000;

export const fedEnd = (h, now) => {
  const grace = Number(now) >= (Number(HOMESTEAD.food.graceFrom) || 0) ? Number(HOMESTEAD.food.graceUntil) || 0 : 0;
  return Math.max(Number(h?.fedUntil) || 0, grace);
};

export const hungerMsLeft = (h, now) => Math.max(0, fedEnd(h, now) - now);

export const hungerLeft = (h, now) => Math.min(1, hungerMsLeft(h, now) / hungerBarMs());

export const restFedSec = (h, hunger, now, dt) => (!hunger || h.trial ? dt : Math.max(0, Math.min(dt, hungerMsLeft(h, now) / 1000)));

export const restFed = (h, hunger, now) => restFedSec(h, hunger, now, 1) > 0;

export const starvingAt = (h, hunger, now) => !restFed(h, hunger, now);

export const HUNGER_SLOW_FROM = Date.UTC(2026, 11, 9, 14);
export const HUNGRY_REST = 0.5;
export const hungerSlowAt = (now) => Number(now) >= HUNGER_SLOW_FROM;
export const restGainSec = (h, hunger, now, dt, slow = false) => {
  const fed = restFedSec(h, hunger, now, dt);
  return slow ? fed + (dt - fed) * HUNGRY_REST : fed;
};
export const huntBlockedAt = (h, hunger, now) => !hungerSlowAt(now) && starvingAt(h, hunger, now);

export const SQUIRE_FEED_FROM = Date.UTC(2026, 11, 10, 12);
export const squireFeedAt = (from) => Number(from) >= SQUIRE_FEED_FROM;
export const SQUIRE_DISHES = DISHES.slice().sort((a, b) => HOMESTEAD.recipes[a].energy - HOMESTEAD.recipes[b].energy);
export const squirePantry = (r) => SQUIRE_DISHES.reduce((n, k) => n + Math.max(0, Math.floor(Number(r?.barn?.goods?.[k]) || 0)), 0);
export function feedAction(h, goods, now, { hunger = false, onFarm = false } = {}) {
  if (!hunger || !h || h.trial || onFarm || !['work', 'rest', 'idle'].includes(h.status) || hungerLeft(h, now) > 0) return '';
  if (!SQUIRE_DISHES.some((k) => goods?.[k] > 0)) return 'none';
  return h.status === 'work' ? 'rest' : 'eat';
}
export function squireServe(r, n) {
  const used = {};
  for (let i = 0; i < n; i++) {
    const dish = SQUIRE_DISHES.find((k) => r.barn.goods[k] > 0);
    if (!dish) break;
    if (!--r.barn.goods[dish]) delete r.barn.goods[dish];
    used[dish] = (used[dish] || 0) + 1;
  }
  return used;
}

export function eatBlock(r, h, max, dish, now, cap, hunger = false) {
  if (!DISHES.includes(dish)) return 'dish';
  if (!(r.barn.goods[dish] > 0)) return 'none';
  if (h.trial) return 'trial';
  if (hunger) return !['rest', 'idle'].includes(h.status) ? 'status' : hungerMsLeft(h, now) > 0 ? 'ate' : '';
  if (h.status !== 'rest') return 'status';
  if (!(h.energy < max)) return 'full';
  return fedToday(r, h.id, now) >= cap ? 'cap' : '';
}

export const mealEnergy = (r, heroId, dish, now, cap, hunger = false) => (hunger ? 0 : Math.max(0, Math.min(HOMESTEAD.recipes[dish].energy, cap - fedToday(r, heroId, now))));

export function eatDish(r, h, max, dish, now, cap, hunger = false) {
  if (!--r.barn.goods[dish]) delete r.barn.goods[dish];
  if (hunger) {
    h.fedUntil = nextFoodReset(now);
    delete h.ate;
    return { hero: h.id, dish, energy: 0, after: h.energy, ate: true, fedUntil: h.fedUntil };
  }
  const pts = mealEnergy(r, h.id, dish, now, cap);
  const day = mealDay(now);
  if (r.meals.day !== day) r.meals = { day, fed: {} };
  r.meals.fed[h.id] = (r.meals.fed[h.id] || 0) + pts;
  h.energy = Math.min(max, h.energy + pts);
  if (h.energy >= max && !h.hold) { h.status = 'idle'; h.castle = false; }
  return { hero: h.id, dish, energy: pts, after: h.energy };
}


export const autoOwned = (r, now = Date.now()) => r?.auto?.owned === true && !(now >= r.auto.until);

export const autoUntil = (r) => (r?.auto?.owned !== true ? 0 : Number.isFinite(r.auto.until) ? r.auto.until : Infinity);

export function buyAutoDays(r, now) {
  const live = autoOwned(r, now) && Number.isFinite(r.auto.until);
  if (live && now >= HOMESTEAD.staff.from && r.auto.at < HOMESTEAD.staff.from && !Number.isFinite(r.auto.mercUntil)) r.auto.mercUntil = r.auto.until;
  if (!autoOwned(r, now)) r.auto.at = now;
  r.auto.owned = true;
  r.auto.until = (live ? r.auto.until : now) + HOMESTEAD.auto.days * DAY_MS;
  return r.auto.until;
}

export const autoKey = (site, slot) => `${site}:${slot}`;

export const autoItem = (r, site, slot) => r?.auto?.plots?.[autoKey(site, slot)] || null;

export function autoSetBlock(r, site, slot, item, pass = false, now = Date.now()) {
  if (!autoOwned(r, now) && !(item === null && r?.auto?.owned === true)) return 'auto';
  if (BUILDINGS.includes(site)) return slot !== 0 ? 'slot' : item === null || autoCookRecipe(site, item) ? '' : 'item';
  if (site !== 'field' && site !== 'lake') return 'site';
  if (!Number.isSafeInteger(slot) || slot < 0 || slot >= SITES[site]) return 'slot';
  if (item === null) return '';
  if (!pass && passPlot(site, slot)) return 'pass';
  if (!validItem(site, item)) return 'item';
  if (site === 'field' && HOMESTEAD.crops[item].retired) return 'item';
  return '';
}

export function setAutoPlot(r, site, slot, item) {
  if (item === null) delete r.auto.plots[autoKey(site, slot)];
  else r.auto.plots[autoKey(site, slot)] = item;
  return { site, slot, item };
}

export const autoCookRecipe = (bld, recipe) => typeof recipe === 'string' && Object.hasOwn(HOMESTEAD.recipes, recipe) && HOMESTEAD.recipes[recipe].at === bld;


const autoPlots = (r, site) => Object.entries(r.auto.plots)
  .filter(([k]) => k.startsWith(`${site}:`)).map(([k, item]) => ({ slot: Number(k.slice(site.length + 1)), item })).sort((a, b) => a.slot - b.slot);

function autoWorker(r, prev, at, now) {
  if (prev && r.workers.some((w) => w.id === prev) && !taskOf(r, prev) && worksAt(prev, at, r)) return { worker: prev, at };
  const w = idleWorkers(r, now)[0];
  return w ? { worker: w.id, at: now } : null;
}

export function autoSettle(r, at0, { pass = false } = {}) {
  const out = { served: [], harvests: [], planted: [], cooked: [], held: [] };
  if (r?.auto?.owned !== true) return out;
  const now = Math.min(at0, autoUntil(r));
  const live = at0 < autoUntil(r);
  for (const j of r.jobs.filter((x) => now >= x.end).sort((a, b) => a.end - b.end)) out.served.push(serveJob(r, j.id));
  let runs = 0;
  for (const { slot, item } of autoPlots(r, 'field')) {
    for (;;) {
      const x = slotTask(r, 'field', slot);
      if (x && now < x.end) break;
      let prev = null;
      let at = now;
      if (x) {
        if (runs >= HOMESTEAD.auto.maxRuns) break;
        runs++;
        out.harvests.push({ ...harvestTask(r, x.id), worker: x.worker, slot, end: x.end });
        prev = x.worker;
        at = Math.max(x.end, r.auto.at || 0);
      }
      if (!pass && passPlot('field', slot)) break;
      if (HOMESTEAD.crops[item]?.retired) break;
      const w = autoWorker(r, prev, at, now);
      if (!w || w.at >= autoUntil(r)) break;
      const t = startTask(r, w.worker, 'field', slot, item, w.at);
      out.planted.push({ task: t.id, worker: w.worker, site: 'field', slot, item, start: t.start, end: t.end, n: t.n });
    }
  }
  for (const { slot } of autoPlots(r, 'lake')) {
    if (!live) break;
    if (slotTask(r, 'lake', slot)) continue;
    const w = autoWorker(r, null, now, now);
    if (!w) break;
    const t = startTask(r, w.worker, 'lake', slot, 'fish', now);
    out.planted.push({ task: t.id, worker: w.worker, site: 'lake', slot, item: 'fish', start: t.start, end: t.end, n: t.n });
  }
  const cap = queueCap(pass);
  const sizes = [...HOMESTEAD.batches].sort((a, b) => b - a);
  for (const bld of BUILDINGS) {
    const recipe = r.auto.plots[autoKey(bld, 0)];
    if (!recipe || !live) continue;
    while (jobsAt(r, bld).length < cap) {
      const n = sizes.find((b) => !cookBlock(r, recipe, b, now, cap));
      if (!n) break;
      const { job } = startCook(r, recipe, n, now);
      out.cooked.push({ job: job.id, recipe, n, start: job.start, end: job.end });
    }
  }
  return out;
}

export function autoFishTrips(r, at0) {
  const out = { trips: [], planted: [], n: 0 };
  if (r?.auto?.owned !== true) return out;
  const now = Math.min(at0, autoUntil(r));
  for (const { slot } of autoPlots(r, 'lake')) {
    for (;;) {
      const x = slotTask(r, 'lake', slot);
      if (!x || now < x.end || out.n + x.n > HOMESTEAD.auto.maxFish) break;
      closeTask(r, x.id);
      out.trips.push({ task: x.id, worker: x.worker, slot, n: x.n, end: x.end });
      out.n += x.n;
      const w = autoWorker(r, x.worker, Math.max(x.end, r.auto.at || 0), now);
      if (!w || w.at >= autoUntil(r)) break;
      const t = startTask(r, w.worker, 'lake', slot, 'fish', w.at);
      out.planted.push({ task: t.id, worker: w.worker, site: 'lake', slot, item: 'fish', start: t.start, end: t.end, n: t.n });
    }
  }
  return out;
}

export const autoDue = (r, now, opts) => {
  if (r?.auto?.owned !== true) return false;
  const o = autoSettle(structuredClone(r), now, opts);
  return o.served.length + o.harvests.length + o.planted.length + o.cooked.length > 0;
};

export const autoFishDue = (r, now) => r?.auto?.owned === true && autoPlots(r, 'lake').some(({ slot }) => { const x = slotTask(r, 'lake', slot); return !!x && Math.min(now, autoUntil(r)) >= x.end; });
