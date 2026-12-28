import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HEROES, PVP, CASTLES, FARM, FARM_ROI, heroOpen } from '../web/js/data.js';
import { maxEnergyOf } from '../web/js/hunt.js';
import { maxShieldOf, MINT_TIER, FARM_DAYS_FROM, FARM_DAYS_NEXT, farmDaysAt } from '../web/js/data.js';
import { spreadOf, LIVE_FLOOR, HUNT_MULT } from '../web/js/huntsim.js';
import { auditEntryHash, GENESIS } from '../web/js/net.js';
import { deriveOutcome } from '../web/js/drand.js';
import { REALM_LIVE } from '../web/js/realmlive.js';
import { ENGINE_V, LEGACY_CASTLE_BONUS, LEGACY_FARM_DAYS, farmDaysOf, legInput, runLeg, replayHour, checkHour, carryLeg, fightBonus, heroSnap, HERO_FIELDS, liveEarned, liveWar, checkLive, farmDaysKnown, RECORDED_CASTLE_BONUS, RECORDED_FARM_DAYS, huntCutOf, LIVE_FLOOR_UNTIL, FORGIVE_REVEAL_UNTIL, HUNGER_HUNT_FROM, MINT_NO_E_FROM, MINT_NO_E_UNTIL, MINT_NO_E_AGAIN_FROM, CASTLE2_FROM, HOLD_FARM, holdStartOf, holdFarmAt } from '../web/js/huntengine.js';
import { HUNGER_SLOW_FROM, SQUIRE_FEED_FROM, SQUIRE_DISHES, squirePantry, squireServe } from '../web/js/homestead.js';
import { replayInput } from './replay-hunt.mjs';

const { HOMESTEAD } = await import('../web/js/data.js');
HOMESTEAD.food.graceUntil = 0;

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let n = 0;
const test = async (name, fn) => { await fn(); n++; console.log('ok', name); };

const HOUR = 3600e3;
const T0 = 1_762_000_000_000 - (1_762_000_000_000 % HOUR);
const keys = Object.keys(HEROES).filter(heroOpen);
function roster(fed = false) {
  if (fed) return roster().map((h) => ({ ...h, fedUntil: T0 + 2 * HOUR }));
  return Array.from({ length: 12 }, (_, i) => {
    const h = { id: `g${i}`, key: keys[(i * 5) % keys.length], level: 1 + (i % 6), battery: i % 4 === 0, hold: i === 7, castle: i === 3 };
    h.energy = Math.round(maxEnergyOf(h) * ((1 + (i % 4)) / 4));
    h.shield = Math.round(maxShieldOf(h) * (0.4 + (i % 3) / 5));
    h.status = i % 3 === 2 ? 'rest' : i === 9 ? 'idle' : 'work';
    if (i === 10) h.trial = true;
    if (i === 11) h.since = T0 + 20 * 60e3;
    return { ...h, name: `not read ${i}`, gear: { x: i } };
  });
}
const RULES = { castle: 2, autoSend: true, keep: true, hunger: true, squire: true, oilUntil: T0 + 15 * 60e3, lots: [{ id: 's1', pool: 'farm', amount: 50_000, at: T0 - HOUR }, { id: 's2', pool: 'vault', amount: 9, at: 0 }] };

function refsOf(engine, replay, mult, extra = {}) {
  const earned = Math.max(0, Math.floor(replay.gross * mult * 1000));
  const war = Math.round(earned * PVP.share);
  const first = engine.legs[0];
  return { from: first.from, to: engine.legs.at(-1).to, sec: (engine.legs.at(-1).to - first.from) / 1000, gross: replay.gross, earned, chest: earned - war, war, mult, kills: Math.round(replay.kills), fieldSec: Math.round(replay.fieldSec), waves: 0, drops: [], ...extra, engine };
}

const GOLDEN = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/fixtures/replay-hunt-golden.json'), 'utf8'));

function hours(legacy = false) {
  const h = hoursNow(legacy);
  if (legacy) for (const e of Object.values(h)) for (const leg of e.legs) { delete leg.castleBonus; delete leg.farmDays; delete leg.squireRest; }
  return h;
}
function hoursNow(oldSquire = false) {
  const leg = (...a) => { const x = legInput(...a); delete x.hungerHunt; delete x.castleRarity; delete x.shieldFarm; if (oldSquire) delete x.squireRest; return x; };
  const one = { v: ENGINE_V, legs: [leg(roster(), T0, T0 + HOUR, { live: true, ...RULES })] };
  const live = roster();
  const legA = leg(live, T0, T0 + 25 * 60e3, { live: true, ...RULES });
  runLeg(legA, live);
  live[1].status = 'idle';
  live[2].status = 'work';
  live.push({ id: 'g12', key: keys[3], level: 4, energy: 80, shield: 60, status: 'work', since: T0 + 25 * 60e3 });
  const legB = leg(live, T0 + 25 * 60e3, T0 + HOUR, { live: true, ...RULES, squire: false });
  const two = { v: ENGINE_V, legs: [legA, legB] };
  const away = { v: ENGINE_V, legs: [leg(roster(), T0 - 6 * HOUR, T0, { live: false, ...RULES })] };
  return { one, two, away };
}
const FIGHT = [{ day: 1, round: 2, start: T0 + 30 * 60e3, end: T0 + 45 * 60e3 }];

await test('golden hours replay to the frozen numbers', () => {
  const h = hours();
  const got = {
    one: replayHour(h.one),
    two: replayHour(h.two, fightBonus(FIGHT, {}, false).fight),
    away: replayHour(h.away),
  };
  for (const k of Object.keys(GOLDEN.hours)) assert.deepEqual(got[k], GOLDEN.hours[k], `golden hour ${k}`);
});

await test('CRY-766 hungerHunt: a hungry mercenary does not hunt; a fed one hunts as before', () => {
  const rec = legInput(roster(), T0, T0 + HOUR, { live: true, ...RULES });
  assert.equal(rec.hungerHunt, true, 'recorded with the food rule on');
  assert.equal(legInput(roster(), T0, T0 + HOUR, { live: true, ...RULES, hunger: false }).hungerHunt, undefined, 'and only then');
  const old = { ...rec };
  delete old.hungerHunt;
  const starved = replayHour({ v: ENGINE_V, legs: [rec] });
  assert.equal(starved.gross, 0, 'nobody ate: only the Recruit (no Farm food) hunts');
  assert.ok(starved.trial > 0);
  assert.ok(replayHour({ v: ENGINE_V, legs: [old] }).gross > 0, 'the same leg before the rule pays');
  const fed = (x) => ({ ...x, heroes: x.heroes.map((h) => ({ ...h, fedUntil: T0 + 2 * HOUR })) });
  assert.deepEqual(replayHour({ v: ENGINE_V, legs: [fed(rec)] }), replayHour({ v: ENGINE_V, legs: [fed(old)] }));
});

await test('hours recorded before squireRest replay on the earlier Squire rule', () => {
  const h = hoursNow(true);
  const got = {
    one: replayHour(h.one),
    two: replayHour(h.two, fightBonus(FIGHT, {}, false).fight),
    away: replayHour(h.away),
  };
  for (const k of Object.keys(GOLDEN.preSquireRestHours)) assert.deepEqual(got[k], GOLDEN.preSquireRestHours[k], `pre-squireRest golden hour ${k}`);
  assert.equal(hoursNow().one.legs[0].squireRest, true);
});

await test('CRY-866 castleRarity: recorded on every new leg, replays the same way twice, older legs keep the golden pay', () => {
  const fed = (x) => ({ ...x, heroes: x.heroes.map((h) => ({ ...h, fedUntil: T0 + 2 * HOUR })) });
  const rec = fed(legInput(roster(), T0 - 6 * HOUR, T0, { live: false, ...RULES }));
  assert.equal(rec.castleRarity, true, 'recorded');
  const a = replayHour({ v: ENGINE_V, legs: [rec] });
  assert.ok(a.gross > 0);
  assert.deepEqual(replayHour({ v: ENGINE_V, legs: [JSON.parse(JSON.stringify(rec))] }), a, 'deterministic replay');
});

await test('CRY-1099 mintNoE: from MINT_NO_E_FROM a Mint 2,000 tier mercenary farms without E, the old tier keeps it', () => {
  const T1 = MINT_NO_E_FROM;
  const fed = (x) => ({ ...x, heroes: x.heroes.map((h) => ({ ...h, fedUntil: T1 + 2 * HOUR })) });
  const fed2 = (x, t) => ({ ...x, heroes: x.heroes.map((h) => ({ ...h, fedUntil: t + 2 * HOUR })) });
  const opts = { live: false, ...RULES, oilUntil: 0, lots: [], realm: { emission: 0.5, index: 1 } };
  const rec = fed(legInput(roster(), T1, T1 + HOUR, opts));
  assert.equal(rec.mintNoE, true, 'recorded from the cut');
  assert.equal(legInput(roster(), T1 - HOUR, T1, opts).mintNoE, undefined, 'never before it');
  const mint = (r) => ({ ...r, heroes: r.heroes.map((h) => ({ ...h, mint: 2 })) });
  const old = (r) => { const x = { ...r }; delete x.mintNoE; return x; };
  const gross = (r) => replayHour({ v: ENGINE_V, legs: [r] }).gross;
  assert.ok(gross(rec) > 0);
  assert.equal(gross(rec), gross(old(rec)), 'the old tier keeps E');
  const ratio = gross(mint(rec)) / gross(old(mint(rec)));
  assert.ok(Math.abs(ratio - 2) < 0.02, `the Mint 2,000 tier pays 1 / E more (ratio ${ratio})`);
  const hourOf = (l) => ({ from: l.from, to: l.to, engine: { v: ENGINE_V, legs: [l] } });
  assert.equal(checkHour(hourOf({ ...rec, from: T1 - HOUR, to: T1 }), PVP.share).why, 'mintNoE', 'refused on an older leg');
  assert.notEqual(checkHour(hourOf(rec), PVP.share).why, 'mintNoE');
  const U = MINT_NO_E_UNTIL;
  assert.ok(U < MINT_TIER.convertAt);
  assert.equal(legInput(roster(), U - HOUR, U, opts).mintNoE, true, 'still recorded just before the early end');
  assert.equal(legInput(roster(), U, U + HOUR, opts).mintNoE, undefined, 'never from the early end on');
  assert.equal(checkHour(hourOf({ ...rec, from: U, to: U + HOUR }), PVP.share).why, 'mintNoE', 'refused from the early end on');
  const A = MINT_NO_E_AGAIN_FROM;
  assert.ok(U < A && A < MINT_TIER.convertAt);
  assert.equal(legInput(roster(), A - HOUR, A, opts).mintNoE, undefined, 'never between the early end and the new window');
  assert.equal(checkHour(hourOf({ ...rec, from: A - HOUR, to: A }), PVP.share).why, 'mintNoE', 'refused between the windows');
  const recA = fed2(legInput(roster(), A, A + HOUR, opts), A);
  assert.equal(recA.mintNoE, true, 'recorded again from the new window');
  assert.notEqual(checkHour(hourOf(recA), PVP.share).why, 'mintNoE');
  assert.equal(gross(recA), gross(old(recA)), 'the old tier keeps E in the new window');
  const ratioA = gross(mint(recA)) / gross(old(mint(recA)));
  assert.ok(Math.abs(ratioA - 2) < 0.02, `the Mint 2,000 tier pays 1 / E more in the new window (ratio ${ratioA})`);
  const C = MINT_TIER.convertAt;
  assert.equal(legInput(roster(), C - HOUR, C, opts).mintNoE, true, 'CRY-1270: recorded just before the conversion');
  const recC = fed2(legInput(roster(), C, C + HOUR, opts), C);
  assert.equal(recC.mintNoE, true, 'recorded from the conversion on');
  assert.ok(recC.heroes.every((h) => (h.trial ? h.mint === undefined : h.mint === 2)), 'every paid mercenary is the Mint 2,000 tier from the conversion, the Recruit never');
  assert.notEqual(checkHour(hourOf(recC), PVP.share).why, 'mintNoE', 'accepted from the conversion on');
  const ratioC = gross(recC) / gross(old(recC));
  assert.ok(Math.abs(ratioC - 2) < 0.02, `every mercenary pays 1 / E more after the conversion (ratio ${ratioC})`);
  const Y = C + 365 * 24 * HOUR;
  assert.equal(legInput(roster(), Y, Y + HOUR, opts).mintNoE, true, 'still recorded a year later (no end)');
});

await test('CRY-912 item 7 holdFarm: 7 days without a withdrawal farms 10% more, from HOLD_FARM.from only', () => {
  const T1 = MINT_NO_E_UNTIL + 2 * 864e5;
  const D = HOLD_FARM.days * 864e5;
  assert.deepEqual([HOLD_FARM.pct, HOLD_FARM.days], [10, 7], 'partner, 2026-12-09: 7 days + 10%');
  const opts = (holdFrom) => ({ live: false, ...RULES, oilUntil: 0, lots: [], realm: { emission: 0.5, index: 1 }, holdFrom });
  const fed = (x) => ({ ...x, heroes: x.heroes.map((h) => ({ ...h, fedUntil: T1 + 2 * HOUR })) });
  const rec = fed(legInput(roster(), T1, T1 + HOUR, opts(T1 - D)));
  assert.equal(rec.holdFarm, 10, 'recorded at exactly 7 days');
  assert.equal(legInput(roster(), T1, T1 + HOUR, opts(T1 - D + 1)).holdFarm, undefined, 'not 1 ms short of 7 days');
  assert.equal(legInput(roster(), HOLD_FARM.from - HOUR, HOLD_FARM.from, opts(0)).holdFarm, undefined, 'never before HOLD_FARM.from');
  assert.equal('holdFarm' in legInput([], T1, T1 + HOUR, opts(T1 - D)), false, 'never on a leg with no mercenary');
  assert.equal(legInput(roster().slice(0, 1), T1, T1 + HOUR, opts(T1 - D)).holdFarm, 10);
  const old = (r) => { const x = { ...r }; delete x.holdFarm; return x; };
  const gross = (r) => replayHour({ v: ENGINE_V, legs: [r] }).gross;
  const ratio = gross(rec) / gross(old(rec));
  assert.ok(gross(old(rec)) > 0 && Math.abs(ratio - 1.1) < 0.005, `pays 10% more (ratio ${ratio})`);
  const hourOf = (l) => ({ from: l.from, to: l.to, engine: { v: ENGINE_V, legs: [l] } });
  assert.notEqual(checkHour(hourOf(rec), PVP.share).why, 'holdFarm');
  assert.equal(checkHour(hourOf({ ...rec, holdFarm: 50 }), PVP.share).why, 'holdFarm', 'any other % refused');
  const early = HOLD_FARM.from - HOUR;
  assert.equal(checkHour(hourOf({ ...rec, from: early, to: early + HOUR }), PVP.share).why, 'holdFarm', 'refused before the start');
  const W = [{ t: T1 - 2 * 864e5, status: 'refunded' }, { t: T1 - 3 * 864e5, status: 'rejected' }, { t: T1 - 9 * 864e5, status: 'paid' }];
  assert.equal(holdStartOf(W, []), T1 - 9 * 864e5);
  assert.equal(holdStartOf([{ t: T1 - 864e5, status: 'pending' }, ...W], []), T1 - 864e5, 'a pending request counts');
  assert.equal(holdStartOf([], [{ since: T1 - 20 * 864e5 }, { since: T1 }]), T1 - 20 * 864e5, 'never withdrew: the earliest hero');
  assert.equal(holdStartOf(undefined, [{}]), HOLD_FARM.from, 'no dated row: counts from the bonus start');
  assert.equal(holdFarmAt(HOLD_FARM.from + D, holdStartOf(undefined, [])), true);
  assert.equal(holdFarmAt(HOLD_FARM.from + D - 1, holdStartOf(undefined, [])), false);
});

await test('CRY-1203 hungerSlow: from HUNGER_SLOW_FROM a hungry mercenary hunts and rests slower, older legs keep the old rule', () => {
  const T1 = HUNGER_SLOW_FROM;
  const opts = { live: false, ...RULES, hunger: true, oilUntil: 0, lots: [] };
  const rec = legInput(roster(), T1, T1 + HOUR, opts);
  assert.equal(rec.hungerSlow, true, 'recorded from the cut with the food rule on');
  assert.equal(rec.hungerHunt, true, 'hungerHunt is still recorded');
  assert.equal(legInput(roster(), T1 - HOUR, T1, opts).hungerSlow, undefined, 'never before it');
  assert.equal(legInput(roster(), T1, T1 + HOUR, { ...opts, hunger: false }).hungerSlow, undefined, 'never without the food rule');
  const old = { ...rec };
  delete old.hungerSlow;
  const gross = (r) => replayHour({ v: ENGINE_V, legs: [r] }).gross;
  assert.ok(gross(rec) > 0, 'hungry mercenaries hunt under hungerSlow');
  assert.equal(gross(old), 0, 'without it a hungry mercenary does not hunt (CRY-766)');
  assert.deepEqual(replayHour({ v: ENGINE_V, legs: [JSON.parse(JSON.stringify(rec))] }), replayHour({ v: ENGINE_V, legs: [rec] }), 'deterministic replay');
  const hourOf = (l) => ({ from: l.from, to: l.to, engine: { v: ENGINE_V, legs: [l] } });
  assert.equal(checkHour(hourOf({ ...rec, from: T1 - HOUR, to: T1 }), PVP.share).why, 'hungerSlow', 'refused on an older leg');
  assert.equal(checkHour(hourOf({ ...rec, hunger: false }), PVP.share).why, 'hungerSlow', 'refused without the food rule');
  assert.notEqual(checkHour(hourOf(rec), PVP.share).why, 'hungerSlow');
});

await test('CRY-1238 squireFeed: on a span away the Squire feeds hungry resting mercenaries from the pantry, replays alike', () => {
  const T1 = SQUIRE_FEED_FROM + 2 * HOUR;
  const opts = { live: false, ...RULES, hunger: true, oilUntil: 0, lots: [] };
  const rec = legInput(roster(), T1, T1 + HOUR, { ...opts, pantry: 2 });
  assert.equal(rec.squireFeed, 2, 'recorded on a span away with a Squire and the food rule');
  assert.equal(legInput(roster(), T1, T1 + HOUR, { ...opts, pantry: 0 }).squireFeed, undefined, 'never with an empty pantry');
  assert.equal(legInput(roster(), T1, T1 + HOUR, { ...opts, pantry: 2, live: true }).squireFeed, undefined, 'never on a live leg');
  assert.equal(legInput(roster(), T1, T1 + HOUR, { ...opts, pantry: 2, squire: false }).squireFeed, undefined, 'never without a Squire');
  assert.equal(legInput(roster(), SQUIRE_FEED_FROM - HOUR, SQUIRE_FEED_FROM, { ...opts, pantry: 2 }).squireFeed, undefined, 'never before the cut');
  const run = runLeg(rec);
  assert.equal(run.meals.length, 2, 'two meals out of a pantry of two');
  assert.ok(run.meals.every(([, at]) => at === T1), 'served at the first step');
  const big = runLeg(legInput(roster(), T1, T1 + HOUR, { ...opts, pantry: 99 }));
  const fedIds = new Set(big.meals.filter(([, at]) => at === T1).map(([id]) => id));
  for (const h of roster()) if (fedIds.has(h.id)) assert.ok(['rest', 'idle'].includes(h.status) && !h.trial, 'only resting or benched paid mercenaries eat at the start');
  assert.equal(big.meals.length, new Set(big.meals.map(([id]) => id)).size, 'one meal per mercenary in a day');
  const old = { ...rec };
  delete old.squireFeed;
  const gross = (r) => replayHour({ v: ENGINE_V, legs: [r] }).gross;
  assert.ok(gross(rec) >= gross(old), 'fed mercenaries rest faster, so they never farm less');
  assert.deepEqual(replayHour({ v: ENGINE_V, legs: [JSON.parse(JSON.stringify(rec))] }), replayHour({ v: ENGINE_V, legs: [rec] }), 'deterministic replay');
  const hourOf = (l) => ({ from: l.from, to: l.to, engine: { v: ENGINE_V, legs: [l] } });
  assert.notEqual(checkHour(hourOf(rec), PVP.share).why, 'squireFeed');
  assert.equal(checkHour(hourOf({ ...rec, live: true }), PVP.share).why, 'squireFeed', 'refused on a live leg');
  assert.equal(checkHour(hourOf({ ...rec, squire: false }), PVP.share).why, 'squireFeed', 'refused without the Squire');
  assert.equal(checkHour(hourOf({ ...rec, squireFeed: 1.5 }), PVP.share).why, 'squireFeed', 'refused when not a whole count');
  assert.equal(checkHour(hourOf({ ...rec, from: SQUIRE_FEED_FROM - HOUR, to: SQUIRE_FEED_FROM }), PVP.share).why, 'squireFeed', 'refused on an older leg');
  const D = Math.ceil(T1 / 864e5) * 864e5;
  const fed = roster().map((h) => ({ ...h, fedUntil: D }));
  const cross = runLeg(legInput(fed, D - HOUR, D + HOUR, { ...opts, pantry: 99 }));
  assert.ok(cross.meals.length > 0 && cross.meals.every(([, at]) => at >= D), 'meals only once the bar ran out at 00:00 UTC');
});

await test('CRY-1238 squireServe: the cheapest dishes leave the barn first, never below zero', () => {
  const r = { barn: { goods: Object.fromEntries(SQUIRE_DISHES.map((k) => [k, 1])) } };
  assert.equal(squirePantry(r), SQUIRE_DISHES.length);
  const used = squireServe(r, SQUIRE_DISHES.length + 3);
  assert.deepEqual(Object.keys(used), SQUIRE_DISHES, 'every dish once, cheapest first');
  assert.equal(squirePantry(r), 0);
  assert.equal(squirePantry(null), 0);
});

await test('CRY-1041 castleFarm: recorded only with a Squire on the farm per day focus, replays the same way twice', () => {
  const fed = (x) => ({ ...x, heroes: x.heroes.map((h) => ({ ...h, fedUntil: T0 + 2 * HOUR })) });
  const rec = fed(legInput(roster(), T0 - 6 * HOUR, T0, { live: false, ...RULES, squireFarm: true }));
  assert.equal(rec.castleFarm, true, 'recorded with the farm focus');
  assert.equal(legInput(roster(), T0 - 6 * HOUR, T0, { live: false, ...RULES }).castleFarm, undefined, 'not on the rarity focus');
  assert.equal(legInput(roster(), T0 - 6 * HOUR, T0, { live: false, ...RULES, squire: false, squireFarm: true }).castleFarm, undefined, 'not without a Squire');
  const a = replayHour({ v: ENGINE_V, legs: [rec] });
  assert.ok(a.gross > 0);
  assert.deepEqual(replayHour({ v: ENGINE_V, legs: [JSON.parse(JSON.stringify(rec))] }), a, 'deterministic replay');
});

await test('CRY-1295 castle2: a second castle in service recorded from CASTLE2_FROM, the higher bonus pays alone, replays alike', () => {
  const T1 = CASTLE2_FROM;
  const fed = (x) => ({ ...x, heroes: x.heroes.map((h) => ({ ...h, fedUntil: T1 + 2 * HOUR })) });
  const opts = { live: false, ...RULES, oilUntil: 0, lots: [], castle2: 4 };
  const rec = fed(legInput(roster(), T1, T1 + HOUR, opts));
  assert.deepEqual([rec.castle, rec.castleBonus, rec.castle2, rec.castle2Bonus], [2, CASTLES[2].bonus, 4, CASTLES[4].bonus]);
  for (const [from, o] of [[T1 - HOUR, opts], [T1, { ...opts, castle2: -1 }], [T1, { ...opts, castle: -1 }]]) {
    assert.equal('castle2' in legInput(roster(), from, from + HOUR, o), false, 'left out: an older leg, no second, no first');
  }
  const pay = (r) => replayHour({ v: ENGINE_V, legs: [r] }).gross;
  const field = { ...rec, squire: false, squireFarm: undefined, castleFarm: undefined, heroes: rec.heroes.filter((h) => h.status === 'work') };
  const one = { ...field };
  delete one.castle2;
  delete one.castle2Bonus;
  const want = (100 + CASTLES[4].bonus) / (100 + CASTLES[2].bonus);
  assert.ok(Math.abs(pay(field) / pay(one) - want) < 1e-9, `${pay(field) / pay(one)} vs ${want}`);
  const best = { ...one, castle: 4, castleBonus: CASTLES[4].bonus };
  assert.equal(pay({ ...best, castle2: 2, castle2Bonus: CASTLES[2].bonus }), pay(best), 'a lower second castle adds no farm');
  assert.equal(pay(JSON.parse(JSON.stringify(rec))), pay(rec), 'deterministic replay');
  const why = (l) => checkHour({ from: l.from, to: l.to, engine: { v: ENGINE_V, legs: [l] } }, PVP.share).why;
  assert.notEqual(why(rec), 'castle2');
  assert.equal(why({ ...rec, from: T1 - HOUR, to: T1 }), 'castle2', 'refused on an older leg');
  for (const bad of [{ castle2Bonus: 151 }, { castle2Bonus: undefined }, { castle2: 6 }, { castle2: undefined }, { castle: -1 }]) assert.equal(why({ ...rec, ...bad }), 'castle2', JSON.stringify(bad));
});

await test('CRY-970 shieldFarm: a shield under half farms less on new legs, older legs keep the whole farm', () => {
  const fed = (x) => ({ ...x, heroes: x.heroes.map((h) => ({ ...h, fedUntil: T0 + 2 * HOUR })) });
  const rec = fed(legInput(roster(), T0 - 6 * HOUR, T0, { live: false, ...RULES }));
  assert.equal(rec.shieldFarm, true, 'recorded');
  const full = (r) => ({ ...r, heroes: r.heroes.map((h) => ({ ...h, shield: maxShieldOf(h) })) });
  const worn = (r) => ({ ...r, heroes: r.heroes.map((h) => ({ ...h, shield: maxShieldOf(h) * 0.25 })) });
  const old = (r) => { const x = { ...r }; delete x.shieldFarm; return x; };
  const pay = (r) => replayHour({ v: ENGINE_V, legs: [r] }).gross;
  assert.equal(pay(full(rec)), pay(old(full(rec))), 'a full shield farms whole');
  assert.ok(pay(worn(rec)) < pay(old(worn(rec))) * 0.8, 'a 25% shield farms less');
  assert.ok(pay(worn(rec)) > pay(old(worn(rec))) * 0.6, 'but not under 60% here (Recruits farm whole)');
  assert.deepEqual(replayHour({ v: ENGINE_V, legs: [JSON.parse(JSON.stringify(worn(rec)))] }), replayHour({ v: ENGINE_V, legs: [worn(rec)] }), 'deterministic replay');
});

await test('hours recorded before castleBonus replay on the castle table they were paid with', async () => {
  const h = hours(true);
  const got = {
    one: replayHour(h.one),
    two: replayHour(h.two, fightBonus(FIGHT, {}, false).fight),
    away: replayHour(h.away),
  };
  for (const k of Object.keys(GOLDEN.legacyHours)) assert.deepEqual(got[k], GOLDEN.legacyHours[k], `legacy golden hour ${k}`);
  assert.equal((await replayInput(refsOf(h.one, got.one, HUNT_MULT, { fixed: true }))).inputHash, GOLDEN.inputHash.legacy);
  assert.equal(checkHour(refsOf(h.one, got.one, HUNT_MULT, { fixed: true }), PVP.share).ok, true);
  const now = hours();
  assert.equal(now.one.legs[0].castleBonus, CASTLES[RULES.castle].bonus);
  assert.notEqual(LEGACY_CASTLE_BONUS[RULES.castle], CASTLES[RULES.castle].bonus, 'the golden castle changed its bonus');
  const good = refsOf(now.one, replayHour(now.one), HUNT_MULT, { fixed: true });
  assert.equal(checkHour(good, PVP.share).ok, true);
  const bent = structuredClone(good);
  bent.engine.legs[0].castleBonus += 10;
  assert.equal(checkHour(bent, PVP.share).why, 'castle');
  bent.engine.legs[0].castleBonus = -1;
  assert.equal(checkHour(bent, PVP.share).ok, false);
});

await test('hours recorded before farmDays replay on the farm days they were paid with', () => {
  assert.deepEqual(farmDaysOf({}), LEGACY_FARM_DAYS);
  assert.notDeepEqual(LEGACY_FARM_DAYS, FARM.days, 'the farm days changed since the legacy table');
  const now = hours();
  assert.deepEqual(now.one.legs[0].farmDays, FARM.days);
  const good = refsOf(now.one, replayHour(now.one), HUNT_MULT, { fixed: true });
  assert.equal(checkHour(good, PVP.share).ok, true);
  const bent = structuredClone(good);
  bent.engine.legs[0].farmDays.legendary *= 2;
  assert.equal(checkHour(bent, PVP.share).why, 'farmDays');
  bent.engine.legs[0].farmDays.legendary = 0;
  assert.equal(checkHour(bent, PVP.share).ok, false);
  bent.engine.legs[0].farmDays.legendary = FARM.days.legendary;
  delete bent.engine.legs[0].farmDays.mythic;
  assert.equal(checkHour(bent, PVP.share).ok, false);
  assert.equal(FARM.days.legendary, now.one.legs[0].farmDays.legendary);
});

await test('runLeg on the live roster equals the replay of its snapshot, extra fields and all', () => {
  const live = roster(true);
  const input = legInput(live, T0, T0 + HOUR, { live: true, ...RULES });
  const onLive = runLeg(input, live);
  const replay = runLeg(input);
  assert.deepEqual(replay, onLive);
  assert.ok(onLive.earned > 0 && onLive.trial > 0, 'the roster earns, the Recruit too');
  assert.deepEqual(input.heroes, roster(true).map(heroSnap));
  assert.ok(Object.keys(input.heroes[0]).every((k) => HERO_FIELDS.includes(k)));
});

await test('the replay sets the realm factors of the leg and restores them', () => {
  const input = legInput(roster(true), T0, T0 + HOUR, { live: true, ...RULES });
  const base = runLeg(input).earned;
  const half = runLeg({ ...input, realm: { emission: 0.5, index: 1 } }).earned;
  assert.ok(Math.abs(half - base / 2) < 1e-6 * base, 'half the emission pays half');
  assert.deepEqual([REALM_LIVE.emission, REALM_LIVE.index], [1, 1]);
});

await test('carryLeg adds legs in the server order, and a split hour pays the stretch on each roster', () => {
  const h = hours();
  const a = runLeg(h.two.legs[0]);
  const b = runLeg(h.two.legs[1]);
  const acc = carryLeg(carryLeg(null, a), b);
  assert.equal(acc.earned, a.earned + b.earned);
  assert.equal(replayHour(h.two).gross, acc.earned);
});

await test('checkHour accepts an honest hour and names what a tampered one changed', () => {
  const h = hours();
  const mult = spreadOf(0.73);
  const good = refsOf(h.one, replayHour(h.one), mult);
  assert.deepEqual(checkHour(good, PVP.share).ok, true);
  const higher = structuredClone(good);
  higher.engine.legs[0].heroes[0].level += 1;
  assert.equal(checkHour(higher, PVP.share).why, 'gross');
  const fat = { ...good, earned: good.earned + 1, chest: good.chest + 1 };
  assert.equal(checkHour(fat, PVP.share).why, 'earned');
  const war = { ...good, war: good.war - 1, chest: good.chest + 1 };
  assert.equal(checkHour(war, PVP.share).why, 'war');
  assert.equal(checkHour({ ...good, engine: { v: 99, legs: [] } }, PVP.share).ok, false);
  const fight = fightBonus(FIGHT, {}, false).fight;
  const withFight = refsOf(h.two, replayHour(h.two, fight), mult, { fight });
  assert.equal(checkHour(withFight, PVP.share).ok, true);
  assert.equal(checkHour({ ...withFight, fight: [] }, PVP.share).why, 'gross');
  const twice = [...fight, ...fight];
  assert.equal(checkHour(refsOf(h.two, replayHour(h.two, twice), mult, { fight: twice }), PVP.share).why, 'fight');
});

await test('a leg replays only on a castle bonus and FARM.days table the game paid with', () => {
  const h = hours();
  const mult = spreadOf(0.73);
  assert.ok(farmDaysKnown(FARM.days));
  CASTLES.forEach((c, i) => assert.ok(c.bonus === RECORDED_CASTLE_BONUS[i], `tier ${i}: add the new CASTLES table beside RECORDED_CASTLE_BONUS`));
  for (const days of RECORDED_FARM_DAYS) assert.ok(farmDaysKnown(days));
  const tampered = (fn) => { const e = structuredClone(h.two); fn(e.legs[0]); return checkHour(refsOf(e, replayHour(e), mult), PVP.share).why; };
  assert.equal(tampered((l) => { l.farmDays = { ...l.farmDays, common: 1 }; }), 'farmDays');
  assert.equal(tampered((l) => { l.castle = 1; l.castleBonus = 999; }), 'castle');
  assert.equal(tampered((l) => { l.castle = 1; l.castleBonus = RECORDED_CASTLE_BONUS[1]; }), undefined);
});

await test('CRY-1557: a leg from FARM_DAYS_FROM on is paid with FARM_DAYS_NEXT, and no earlier leg may claim it', () => {
  assert.ok(farmDaysKnown(FARM_DAYS_NEXT));
  assert.deepEqual(farmDaysAt(FARM_DAYS_FROM - 1), FARM.days);
  assert.deepEqual(farmDaysAt(FARM_DAYS_FROM), FARM_DAYS_NEXT);
  const realm = { emission: 1, index: 1, farmDays: { ...FARM.days } };
  const before = legInput(roster(), FARM_DAYS_FROM - HOUR, FARM_DAYS_FROM, { live: true, ...RULES, realm });
  const after = legInput(roster(), FARM_DAYS_FROM, FARM_DAYS_FROM + HOUR, { live: true, ...RULES, realm });
  assert.deepEqual(before.farmDays, FARM.days);
  assert.deepEqual(after.farmDays, FARM_DAYS_NEXT);
  for (const r of Object.keys(FARM.days)) assert.ok(r === 'common' ? FARM_DAYS_NEXT[r] === FARM.days[r] : FARM_DAYS_NEXT[r] < FARM.days[r], r);
  const mult = spreadOf(0.73);
  const why = (leg) => { const e = { v: ENGINE_V, legs: [leg] }; return checkHour(refsOf(e, replayHour(e), mult), PVP.share).why; };
  assert.equal(why(structuredClone(before)), undefined);
  assert.equal(why({ ...structuredClone(before), farmDays: { ...FARM_DAYS_NEXT } }), 'farmDays', 'an hour before the instant cannot claim the faster table');
  assert.equal(why(structuredClone(after)), undefined);
});

await test('the return cut stays 0 <= roiVault <= roiCut <= earned', () => {
  const h = hours();
  const good = refsOf(h.one, replayHour(h.one), HUNT_MULT, { fixed: true });
  const cut = huntCutOf(good.earned - good.war, 10);
  const vault = huntCutOf(cut, FARM_ROI.vaultPct);
  assert.ok(cut > 0 && vault > 0);
  const withCut = { ...good, chest: good.chest - cut, roiCut: cut, roiPct: 10, roiVault: vault };
  assert.equal(checkHour(withCut, PVP.share).ok, true);
  const tiny = { ...good, chest: good.chest - 10, roiCut: 10, roiPct: 10, roiVault: 10 };
  const capped = { ...withCut, roiPct: FARM_ROI.capPct + 1, roiCut: huntCutOf(good.earned - good.war, FARM_ROI.capPct + 1), chest: good.chest - huntCutOf(good.earned - good.war, FARM_ROI.capPct + 1) };
  const noPct = { ...withCut, roiPct: undefined };
  const offVault = { ...withCut, roiVault: vault - 10 };
  const pctOnly = { ...good, roiPct: 10 };
  for (const [name, r] of [['tiny', tiny], ['capped', capped], ['noPct', noPct], ['offVault', offVault], ['pctOnly', pctOnly]]) assert.equal(checkHour(r, PVP.share).why, 'roi', name);
  const negCut = { ...good, chest: good.chest + 500, roiCut: -500 };
  const bigVault = { ...withCut, roiVault: cut + 1 };
  const negVault = { ...withCut, roiVault: -1 };
  const overCut = { ...good, chest: -1000, roiCut: good.chest + 1000 + good.war, war: 0 };
  for (const [name, r] of [['negCut', negCut], ['bigVault', bigVault], ['negVault', negVault], ['overCut', overCut]]) assert.equal(checkHour(r, PVP.share).why, 'roi', name);
  const [c1] = liveCredits(good.gross, HUNT_MULT);
  assert.equal(checkLive({ ...c1, chest: c1.chest - 10, roiCut: 10, roiPct: 10, roiVault: 4 }, PVP.share), true);
  assert.equal(checkLive({ ...c1, chest: c1.chest + 10, roiCut: -10 }, PVP.share), false);
  assert.equal(checkLive({ ...c1, chest: c1.chest - 10, roiCut: 10, roiVault: 11 }, PVP.share), false);
});

await test('the engine input is the server\'s shape (legs in order inside the hour, realm factors in (0, 1])', () => {
  const h = hours();
  const mult = spreadOf(0.73);
  const two = refsOf(h.two, replayHour(h.two), mult);
  assert.equal(checkHour(two, PVP.share).ok, true);
  const tamper = (fn) => { const r = structuredClone(two); fn(r); return checkHour(r, PVP.share).why; };
  assert.equal(tamper((r) => r.engine.legs.reverse()), 'legs');
  assert.equal(tamper((r) => { r.engine.legs[1].from -= 60e3; }), 'legs');
  assert.equal(tamper((r) => { r.from += 1; }), 'legs');
  assert.equal(tamper((r) => { r.to -= 1; }), 'legs');
  for (const [k, v] of [['emission', 1.5], ['emission', 0], ['index', 2], ['index', -1], ['index', 'x']]) {
    assert.equal(tamper((r) => { r.engine.legs[0].realm[k] = v; }), 'realm', `${k} ${v}`);
  }
  const low = structuredClone(h.one);
  low.legs[0].realm = { emission: 0.5, index: 1 };
  assert.equal(checkHour(refsOf(low, replayHour(low), mult), PVP.share).ok, true);
});

function liveCredits(gross, floor) {
  const g1 = gross / 3;
  const g2 = (gross * 2) / 3;
  const c1 = { prev: 0, gross: g1, floor, at: T0 + HOUR / 3, earned: liveEarned(g1, floor), war: liveWar(liveEarned(g1, floor), PVP.share) };
  const c2 = { prev: g1, gross: g2, floor, at: T0 + (2 * HOUR) / 3, earned:liveEarned(g2, floor) - liveEarned(g1, floor), war: liveWar(liveEarned(g2, floor), PVP.share) - liveWar(liveEarned(g1, floor), PVP.share) };
  for (const c of [c1, c2]) c.chest = c.earned - c.war;
  return [c1, c2];
}

function restOf(good, cs, liveFloor) {
  const live = { gross: cs.at(-1).gross, earned: cs.reduce((t, c) => t + c.earned, 0), war: cs.reduce((t, c) => t + c.war, 0), ...(liveFloor === undefined ? {} : { floor: liveFloor }) };
  const hourWar = Math.round(good.earned * PVP.share);
  return { ...good, live, war: hourWar - live.war, chest: good.earned - live.earned - (hourWar - live.war) };
}

await test('an hour credited live at full value checks, its credits check on their own, and the turn adds no bonus', () => {
  const h = hours();
  const good = refsOf(h.one, replayHour(h.one), HUNT_MULT, { fixed: true });
  assert.equal(checkHour(good, PVP.share).ok, true);
  assert.equal(checkHour({ ...good, mult: spreadOf(0.73), earned: Math.floor(good.gross * spreadOf(0.73) * 1000) }, PVP.share).why, 'mult');
  const [c1, c2] = liveCredits(good.gross, HUNT_MULT);
  for (const c of [c1, c2]) assert.equal(checkLive(c, PVP.share), true);
  assert.equal(c1.earned + c2.earned, Math.floor(c2.gross * 1000));
  assert.equal(checkLive({ ...c2, chest: c2.chest + 1 }, PVP.share), false);
  assert.equal(checkLive({ ...c2, floor: 1.1 }, PVP.share), false);
  const rest = restOf(good, [c1, c2], HUNT_MULT);
  assert.ok(rest.chest >= 0 && rest.war >= 0);
  assert.equal(rest.chest + c1.chest + c2.chest, good.chest);
  assert.ok(Math.abs(rest.chest + rest.war - (good.earned - Math.floor(c2.gross * 1000))) <= 1);
  assert.equal(checkHour(rest, PVP.share).ok, true);
  assert.equal(checkHour({ ...rest, live: { ...rest.live, earned: rest.live.earned + 1 } }, PVP.share).why, 'live');
  assert.equal(checkHour({ ...rest, live: { ...rest.live, gross: good.gross + 1 } }, PVP.share).why, 'live');
  assert.equal(checkHour({ ...rest, live: { ...rest.live, floor: 1.1 } }, PVP.share).why, 'live');
  assert.equal(checkHour({ ...rest, chest: rest.chest + 1 }, PVP.share).why, 'split');
  assert.equal(liveEarned(good.gross), good.earned);
});

await test('the live credits and reveals of builds 440 and 441 (drawn spread, live floor 0.9) still check', () => {
  const h = hours();
  const good = refsOf(h.one, replayHour(h.one), spreadOf(0.31));
  const [c1, c2] = liveCredits(good.gross, LIVE_FLOOR);
  for (const c of [c1, c2]) assert.equal(checkLive(c, PVP.share), true);
  const rest = restOf(good, [c1, c2]);
  assert.equal(checkHour(rest, PVP.share).ok, true);
  assert.equal(checkHour({ ...rest, live: { ...rest.live, floor: HUNT_MULT } }, PVP.share).why, 'live');
  assert.ok(liveEarned(good.gross, LIVE_FLOOR) <= Math.floor(good.gross * spreadOf(0) * 1000));
  const late = LIVE_FLOOR_UNTIL + HOUR;
  assert.equal(checkLive({ ...c1, at: LIVE_FLOOR_UNTIL }, PVP.share), true);
  assert.equal(checkLive({ ...c1, at: late }, PVP.share), false);
  assert.equal(checkLive({ ...c1, at: undefined }, PVP.share), false);
  assert.equal(checkHour({ ...rest, to: LIVE_FLOOR_UNTIL }, PVP.share).ok, true);
  assert.equal(checkHour({ ...rest, to: late }, PVP.share).why, 'live');
});

await test('VERIFIER-BATCH-D (D-H3): the CLI holds a forgiven part to its entry\'s time, and D-H1 to hungerHunt', async () => {
  const h = hours();
  const good = refsOf(h.one, replayHour(h.one), HUNT_MULT, { fixed: true });
  const liveE = good.earned + 1;
  const live = { gross: (liveE + 0.5) / 1000, earned: liveE, war: liveWar(liveE, PVP.share), floor: HUNT_MULT };
  const warRaw = Math.round(good.earned * PVP.share) - live.war;
  const war = Math.max(0, warRaw);
  const chestRaw = good.earned - liveE - war;
  const refs = { ...good, live, war, chest: Math.max(0, chestRaw), forgiven: { chest: Math.max(0, chestRaw) - chestRaw, war: war - warRaw } };
  assert.equal(checkHour(refs, PVP.share).ok, true);
  const entryAt = async (ts) => {
    const text = JSON.stringify({ v: 2, actionId: 'forgiven-hour', stage: 'reveal', refs });
    const e = { seq: 1, ts, kind: 'hunt', data: text, prev: GENESIS };
    e.hash = await auditEntryHash(e.prev, e.seq, e.ts, e.kind, text);
    return e;
  };
  assert.equal((await replayInput(refs)).checks.forgiven, 'unchecked');
  assert.equal((await replayInput(await entryAt(FORGIVE_REVEAL_UNTIL - 1))).checks.forgiven, 'ok');
  const lateEntry = await replayInput(await entryAt(FORGIVE_REVEAL_UNTIL));
  assert.deepEqual([lateEntry.checks.forgiven, lateEntry.failed], ['bad', true]);
  const leg = { ...h.one.legs[0], from: HUNGER_HUNT_FROM, to: HUNGER_HUNT_FROM + HOUR, hunger: true };
  const hourOf = (l) => ({ ...good, from: l.from, to: l.to, engine: { v: ENGINE_V, legs: [l] } });
  assert.equal(checkHour(hourOf(leg), PVP.share).why, 'hunger');
  assert.notEqual(checkHour(hourOf({ ...leg, hungerHunt: true }), PVP.share).why, 'hunger');
  assert.notEqual(checkHour(hourOf({ ...leg, from: HUNGER_HUNT_FROM - HOUR, to: HUNGER_HUNT_FROM }), PVP.share).why, 'hunger');
});

await test('replay-hunt CLI checks a whole ledger entry: hash, spread and engine', async () => {
  const h = hours();
  const randomness = 'ab'.repeat(32);
  const actionId = 'golden-hour-1';
  const [u0] = await deriveOutcome(randomness, actionId, 'hunt', 1);
  const data = { v: 2, actionId, stage: 'reveal', draw: { round: 123, chain: 'test', randomness }, refs: refsOf(h.one, replayHour(h.one), spreadOf(u0)) };
  const text = JSON.stringify(data);
  const entry = { seq: 1, ts: T0 + HOUR + 5000, kind: 'hunt', data: text, prev: GENESIS };
  entry.hash = await auditEntryHash(entry.prev, entry.seq, entry.ts, entry.kind, text);
  const ok = await replayInput(entry);
  assert.deepEqual([ok.ok, ok.failed], [false, false], JSON.stringify(ok.checks));
  assert.deepEqual(ok.checks, { entry: 'ok', spread: 'ok', engine: 'ok', beacon: 'unchecked' });
  assert.equal(ok.inputHash, GOLDEN.inputHash.one);
  assert.equal((await replayInput(data.refs)).checks.engine, 'ok');
  assert.equal((await replayInput({ ...entry, hash: '0'.repeat(64) })).ok, false);
  const bent = { ...data, refs: { ...data.refs, mult: spreadOf(0.99) } };
  assert.equal((await replayInput(bent)).checks.spread, 'bad');
  const fixedRefs = refsOf(h.one, replayHour(h.one), HUNT_MULT, { fixed: true });
  const fixed = await replayInput({ ...data, refs: fixedRefs });
  assert.equal(fixed.ok, true, JSON.stringify(fixed.checks));
  assert.equal(fixed.checks.spread, 'ok');
  assert.equal((await replayInput({ ...data, refs: { ...fixedRefs, mult: spreadOf(u0) } })).checks.spread, 'bad');
  const old = await replayInput({ ...data.refs, engine: undefined });
  assert.equal(old.ok, false);
  assert.match(old.why, /no engine input/);
});

await test('the engine module to publish has no secrets and stays inside web/js', () => {
  const seen = new Set();
  const queue = ['huntengine.js'];
  while (queue.length) {
    const f = queue.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    const src = fs.readFileSync(path.join(ROOT, 'web/js', f), 'utf8');
    for (const m of src.matchAll(/^\s*(?:import|export)[^;]*?from\s+['"](\.[^'"]+)['"]/gm)) {
      const p = path.normalize(path.join(path.dirname(f), m[1]));
      assert.ok(!p.startsWith('..'), `${f} imports outside web/js: ${m[1]}`);
      queue.push(p);
    }
    assert.doesNotMatch(src, /BEGIN [A-Z ]*PRIVATE KEY|\bsk_(live|test)_|DRAND_TEST_SK\s*=|SIGNER_KEY\s*=|SECRET\s*=\s*['"]/, `${f} holds something secret`);
  }
  assert.deepEqual([...seen].sort(), GOLDEN.publish);
  assert.ok(CASTLES.length > 2, 'the castle of the golden rules exists');
});

await test('a leg counts the mercenaries the Squire sends, without changing the pay', async () => {
  const bench = () => Array.from({ length: 3 }, (_, i) => {
    const h = { id: `s${i}`, key: keys[i], level: 1, status: 'idle' };
    return { ...h, energy: maxEnergyOf(h), shield: maxShieldOf(h) };
  });
  const on = runLeg(legInput(bench(), T0, T0 + 10 * 60e3, { live: true, squire: true }), bench());
  assert.ok(on.sent > 0, 'the Squire sent a rested mercenary to the hunt');
  const off = runLeg(legInput(bench(), T0, T0 + 10 * 60e3, { live: true, squire: false }), bench());
  assert.equal(off.sent, undefined, 'no Squire, nothing sent');
  const input = legInput(bench(), T0, T0 + 10 * 60e3, { live: true, squire: true });
  assert.equal(runLeg(input).earned, on.earned);
});


async function revealEntry(refs, { draw = true, actionId = 'golden-hour-1' } = {}) {
  const data = { v: 2, actionId, stage: 'reveal', ...(draw ? { draw: { round: 123, chain: 'test', randomness: 'ab'.repeat(32) } } : {}), refs };
  const text = JSON.stringify(data);
  const entry = { seq: 1, ts: T0 + HOUR + 5000, kind: 'hunt', data: text, prev: GENESIS };
  entry.hash = await auditEntryHash(entry.prev, entry.seq, entry.ts, entry.kind, text);
  return entry;
}

async function cli(input, flags = []) {
  const os = await import('node:os');
  const { main } = await import('./replay-hunt.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cot-replay-hunt-'));
  try {
    const file = path.join(dir, 'hour.json');
    fs.writeFileSync(file, JSON.stringify(input));
    const lines = [];
    const code = await main([file, ...flags], { out: (s) => lines.push(s) });
    return { code, text: lines.join('\n') };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

await test('VH2-H1: an hour whose spread was not checked (no draw, no fixed factor) is never OK', async () => {
  const h = hours();
  const five = refsOf(h.one, replayHour(h.one), 5);
  const r = await replayInput(five);
  assert.deepEqual([r.checks.engine, r.checks.spread, r.ok, r.failed], ['ok', 'skip', false, false]);
  const c = await cli(five);
  assert.equal(c.code, 3, c.text);
  assert.match(c.text, /^ENGINE OK \(spread not checked\)/m);
  const [u0] = await deriveOutcome('ab'.repeat(32), 'golden-hour-1', 'hunt', 1);
  assert.equal((await cli(await revealEntry(refsOf(h.one, replayHour(h.one), spreadOf(u0))))).code, 3);
  const fixed = await cli(refsOf(h.one, replayHour(h.one), HUNT_MULT, { fixed: true }));
  assert.equal(fixed.code, 0, fixed.text);
  assert.match(fixed.text, /^OK: hunt math replayed\. This does NOT authenticate the ledger \(signatures, anchors, hash chain\): run tools\/verify\/verify\.mjs \(with --mainnet\) for that\.$/m);
});

await test('VH2-H2: a Fight Hour row is not checked here, so the hour is not OK', async () => {
  const h = hours();
  const fight = fightBonus(FIGHT, {}, false).fight;
  const refs = refsOf(h.two, replayHour(h.two, fight), HUNT_MULT, { fixed: true, fight });
  assert.equal(checkHour(refs, PVP.share).ok, true);
  const r = await replayInput(refs);
  assert.deepEqual([r.checks.fight, r.ok, r.failed], ['unchecked', false, false]);
  assert.equal((await cli(refs)).code, 3);
});

await test('VH2-H3: the map drops are rolled again from their uniforms; drops with no rolls are not checked', async () => {
  const { dropItems } = await import('../web/js/claims.js');
  const h = hours();
  const base = refsOf(h.one, replayHour(h.one), HUNT_MULT, { fixed: true });
  const [, u1] = await deriveOutcome('ab'.repeat(32), 'golden-hour-1', 'hunt', 2);
  const honest = { ...base, drops: ['drop-1'], dropRolls: [['drop-1', 'wave', 1, dropItems('wave', () => u1)]] };
  let r = await replayInput(await revealEntry(honest));
  assert.deepEqual([r.checks.drops, r.checks.beacon, r.ok, r.failed], ['ok', 'unchecked', false, false], JSON.stringify(r.checks));
  const fat = { ...base, drops: ['drop-1'], dropRolls: [['drop-1', 'wave', 1, [{ kind: 'xp', n: 999 }]]] };
  r = await replayInput(await revealEntry(fat));
  assert.deepEqual([r.checks.drops, r.ok, r.failed], ['bad', false, true]);
  assert.equal((await cli(await revealEntry(fat))).code, 1);
  assert.equal((await replayInput(await revealEntry({ ...honest, drops: ['drop-2'] }))).checks.drops, 'bad');
  r = await replayInput(await revealEntry({ ...base, drops: ['drop-1'] }));
  assert.deepEqual([r.checks.drops, r.ok, r.failed], ['unchecked', false, false]);
  assert.equal((await replayInput(await revealEntry(honest, { draw: false }))).checks.drops, 'unchecked');
  const boss = { ...base, drops: ['b'], dropRolls: [['b', 'boss', null, dropItems('boss')]] };
  assert.equal((await replayInput(await revealEntry(boss, { draw: false }))).ok, true);
});

await test('VH2-H4: --mainnet holds the hour to the fixed factor and the recorded castle bonus and farm days', async () => {
  const h = hours();
  const good = refsOf(h.one, replayHour(h.one), HUNT_MULT, { fixed: true });
  for (const field of ['farmDays', 'castleBonus']) {
    const old = structuredClone(h.one);
    delete old.legs[0][field];
    const refs = refsOf(old, replayHour(old), HUNT_MULT, { fixed: true });
    assert.deepEqual([(await replayInput(refs)).ok, (await replayInput(refs, { mainnet: true })).ok], [true, false], field);
    assert.equal((await cli(refs)).code, 0, field);
    const r = await cli(refs, ['--mainnet']);
    assert.equal(r.code, 1, `${field}: ${r.text}`);
    assert.match(r.text, /mainnet bad/);
  }
  const [u0] = await deriveOutcome('ab'.repeat(32), 'golden-hour-1', 'hunt', 1);
  const drawn = await revealEntry(refsOf(h.one, replayHour(h.one), spreadOf(u0)));
  assert.equal((await cli(drawn)).code, 3);
  assert.equal((await cli(drawn, ['--mainnet'])).code, 1);
  assert.equal((await cli(good, ['--mainnet'])).code, 0);
});

await test('C5: an hour whose checks read the drand randomness lists the beacon as unchecked and exits 3', async () => {
  const { dropItems } = await import('../web/js/claims.js');
  const h = hours();
  const [u0, u1] = await deriveOutcome('ab'.repeat(32), 'golden-hour-1', 'hunt', 2);
  const drawn = await revealEntry(refsOf(h.one, replayHour(h.one), spreadOf(u0)));
  let r = await replayInput(drawn);
  assert.deepEqual([r.checks.spread, r.checks.beacon, r.unchecked.includes('beacon'), r.ok], ['ok', 'unchecked', true, false]);
  const c = await cli(drawn);
  assert.equal(c.code, 3, c.text);
  assert.match(c.text, /beacon not checked/);
  const base = refsOf(h.one, replayHour(h.one), HUNT_MULT, { fixed: true });
  r = await replayInput(await revealEntry({ ...base, drops: ['drop-1'], dropRolls: [['drop-1', 'wave', 1, dropItems('wave', () => u1)]] }));
  assert.deepEqual([r.checks.beacon, r.ok], ['unchecked', false]);
  r = await replayInput(await revealEntry(base));
  assert.deepEqual([r.checks.beacon, r.ok], [undefined, true]);
  assert.equal((await cli(await revealEntry(base))).code, 0);
});

await test('ultrareview part 3 (fail-before): an hour with no from or to prints its FAILED lines instead of throwing RangeError', async () => {
  const h = hours();
  const { from: _f, to: _t, ...cut } = refsOf(h.one, replayHour(h.one), 5);
  const r = await cli(cut);
  assert.notEqual(r.code, 0);
  assert.match(r.text, /^hour unknown to unknown/m);
});

await test('VERIFIER-COUNT-CAP: a dropRolls wave index of 1e9 fails at once, deriving nothing', async () => {
  const { DRAW_COUNT_MAX } = await import('../web/js/drand.js');
  const data = { kind: 'hunt', actionId: 'h-1', draw: { round: 1, randomness: 'ab'.repeat(32) }, refs: { mult: 1, drops: ['w'], dropRolls: [['w', 'wave', 1e9, []]] } };
  const t = Date.now();
  const out = await replayInput(data);
  assert.ok(Date.now() - t < 1000, `failed in ${Date.now() - t} ms`);
  assert.equal(out.failed, true);
  assert.equal(out.ok, false);
  assert.match(out.why, /draw count 1000000001 is not an integer from 0 to/);
  await assert.rejects(deriveOutcome('ab'.repeat(32), 'h-1', 'hunt', 1e9 + 1), /deriveOutcome: count 1000000001 is not an integer from 0 to/);
  await assert.rejects(deriveOutcome('ab'.repeat(32), 'h-1', 'hunt', 1.5), RangeError);
  assert.equal((await deriveOutcome('ab'.repeat(32), 'h-1', 'hunt', DRAW_COUNT_MAX)).length, DRAW_COUNT_MAX);
  const small = await replayInput({ ...data, refs: { ...data.refs, dropRolls: [['w', 'wave', 3, []]] } });
  assert.equal(small.checks.drops, 'bad');
  assert.notEqual(small.why?.startsWith('draw count'), true);
});

await test('fail-before: ESC, OSC and C1 controls and line breaks of the input are escaped in the text output, --json unchanged', async () => {
  const h = hours();
  const evil = '\x1b]0;pwn\x07\x1b[2K\rOK: hunt math replayed\x9b31m\x7f';
  const input = { ...refsOf(h.one, replayHour(h.one), 5), earned: evil, war: '1\nOK: hunt math replayed.', chest: '\x9d8;;x\x9c' };
  const t = await cli(input);
  assert.equal(t.code, 1, t.text);
  assert.doesNotMatch(t.text, /[\x00-\x08\x0b-\x1f\x7f-\x9f]/);
  assert.doesNotMatch(t.text, /^OK/m, 'a line break in a value starts no line of its own');
  assert.match(t.text, /earned \\x1b\]0;pwn\\x07\\x1b\[2K\\x0dOK: hunt math replayed\\x9b31m\\x7f milli, war 1\\x0aOK: hunt math replayed\., chest \\x9d8;;x\\x9c,/);
  const j = await cli(input, ['--json']);
  assert.equal(j.code, t.code);
  assert.equal(j.text, JSON.stringify(await replayInput(input), null, 2));
  assert.equal(JSON.parse(j.text).earned, evil);
  const marks = [0x61c, 0x200e, 0x200f, 0x2028, 0x2029, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2066, 0x2067, 0x2068, 0x2069];
  const near = String.fromCharCode(0xff, 0x61b, 0x61d, 0x200d, 0x2010, 0x2027, 0x202f, 0x2065, 0x206a);
  const m = await cli({ ...input, earned: String.fromCharCode(...marks) + near });
  assert.equal(m.code, 1, m.text);
  assert.ok(m.text.includes(`earned ${marks.map((x) => `\\u{${x.toString(16).padStart(4, '0')}}`).join('')}${near} milli`), m.text);
  const { spawnSync } = await import('node:child_process');
  const os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cot-replay-hunt-'));
  try {
    fs.writeFileSync(path.join(dir, 'hour.json'), evil);
    const r = spawnSync(process.execPath, [fileURLToPath(new URL('./replay-hunt.mjs', import.meta.url)), path.join(dir, 'hour.json')], { encoding: 'utf8' });
    assert.equal(r.status, 1, r.stderr);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /^error: .*\\x1b/);
    assert.doesNotMatch(r.stderr, /[\x00-\x08\x0b-\x1f\x7f-\x9f]/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

console.log(`${n} replay-hunt tests passed`);
