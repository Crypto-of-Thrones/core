import { GENESIS, verifyAuditChain, sha256, toHex, utf8, concat, fromHex, REALM_PRIVATE_KIND, showsMask } from './net.js';
import { DRAW_COUNT_MAX, drawCountOk, QUICKNET, deriveOutcome, fetchRound, roundAt, roundTime, verifyRound, drawRound, actionRound } from './drand.js';
import { HORSE_BREED_FEE } from './data.js';
import { BATTERY, PVP, JOUST, JOUST_BASE, JOUST_DAILY, DRAGON_DRAW, HERO_BOX, dragonDrawId, dragonKindAt, summonCost, FUSION, MINT_TIER, MINT200, isMint200, mint200Cost, mintCost, mintPrice } from './data.js';
import { roundCot, spendBase, PRICE_FACTOR } from './realmlive.js';
import { normalizePity, summonBatch, emptyPity } from './summon.js';
import { RARITIES, DUNGEON } from './data.js';
import { rollFusions } from './fusion.js';
import { nextRarity, rollBox, rollStats, boxRefund, canOpenBox, openBox, descentBlock, DESCENT_MIN_RANK_CRY1171 } from './hero.js';
import { boxToMerc } from './pvpark.js';
import { PVP_ARK } from './pvpark.js';
import { pickSplit } from './pvprules.js';
import { listCommit, splitFlags, LIST_SEAL, SPLIT_SEAL } from './pvprules.js';
import { SQUIRE_LIST_BASE } from './data.js';
import { CASTLES as AUCTION_CASTLES } from './data.js';
import { CASTLE_PRICE_DROP_AT, castlePriceAt } from './data.js';
import { WHEEL_PACKS } from './data.js';
import { CASTLE_PROMO } from './data.js';
import { BOAT_PROMO } from './data.js';
import { CASTLE_MERGE } from './data.js';
import { FARM_DAYS_FROM, LEVEL_UP_END } from './data.js';
import { rollTraining, trainChance, chanceUnder, LEGACY_TRAIN_FLOOR, TRAIN_RULES, trainCost } from './trainingrules.js';
import { HERO_REROLL, rollReroll } from './heroreroll.js';
import { HERO_RANK, rollRankUp } from './herorank.js';
import { HERO_STAKE, heroStakeTier } from './herostake.js';
import { STAKE_POOLS, MINT_CLOSED_AT, addStakeLot, moveLots, pickLots, lotLocked, lotMatured, lotFeePct } from './stakerules.js';
import { GEAR_FUSION, rollFuse, fuseGroups, GEAR_UPGRADE, upgradeRefsOk, upgradeCollectOk } from './gearfusion.js';
import { pieceSlots, slotMentionBefore, SLOT_RESTATE_KINDS } from './gearfusion.js';
import { GEAR_REPAIR, GEAR_WEAR_FROM } from './data.js';
import { GEAR_LIFE_MS, gearRepairPrice } from './gear.js';
import { isId, GEAR_UPGRADE_PAID_FROM } from './gear.js';
import { RACE as HORSE_RACE, WIN_PER_ENTRY, TOP3_FROM, STAKE_BACK_FROM, placePay, HORSE_LEVEL, fieldOk, pickWinner, raceOrder, raceDay as horseRaceDay, raceSeal, levelCost } from './horserace.js';
import { CUP, CUP_HORSE_WEEK, CUP_POOL, cupCloseHero, cupHorseOk, cupPoolWeek, cupPoolPay, cupRun, cupPay, cupDivision, cupDivisionOk, fighterOk as cupFighterOk, testSizeOk as cupTestSizeOk, CUP_WEEK, cupCloseAt, cupOpenAt, cupWeekId, cupWeekPlace, cupWeekRound, cupWeekRun, cupWeekSeal, sizeOk as cupSizeOk, weekOk as cupWeekOk } from './cup.js';
import { BET, betPayout, openAt as betOpenAt, closeAt as betCloseAt, betRaceId, betResult, betRound, betSeal, laneOk as betLaneOk, stakeOk as betStakeOk } from './horsebet.js';
import { SEA_HUNT, huntBoatOk, huntDrawId, huntEvent, huntEventOk, huntOpen, huntResult, huntRound, huntSeal } from './seahunt.js';
import { TRAINING } from './data.js';
import { cvAfterCutOf, ARK_REBASE_TOK_PER_SOL } from './data.js';
import { WORKYARD, YARDS, LEVEL_TARGETS, levelCost as yardLevelCost } from './workyard.js';
import { normalizeWorkyard, hireBlock, hireWorker, collectBlock, collectYard, readyOf as yardReadyOf, levelOf as yardLevelOf, raiseLevel, WALL_WOOD, buildWall, wallBlock, levelBlock } from './workyard.js';
import { postBlock, postWorker, unpostBlock, unpostWorker, headsOf as yardHeadsOf, HIRE_UNTIL } from './workyard.js';
import { buryCrew, workerDies } from './workyard.js';
import { wheelItems, wedgeAt, LOGIN, FIRSTS, dropItems, WHEEL_ALL_MAX, WHEEL_BEFORE_CRY1260, FIRSTS_BEFORE_CRY1260 } from './claims.js';
import { chestPick, CHEST_PICK } from './tasks.js';
import { taxOf, marketSpentAt } from './marketrules.js';
export { MARKET_TAX10_FROM } from './marketrules.js';
export { MARKET_TAX20_FROM } from './marketrules.js';
import { LADDER_RULES as LADDER, tierOf, tierItems, spendGated } from './ladderrules.js';
import { LOTTERY, DRAW_KIND, drawAt, drawId, drawUniforms, drawWinners, sealedEntries, potOf as lotteryPotOf } from './lottery.js';
import { spreadOf, HUNT_MULT, AWAY_MAX_S } from './huntsim.js';
import { AWAY_MIN_PAY_S } from './huntsim.js';
import { checkHour, checkLive, splitWhy, roiBoundsOk, fightRepeated, isFarmDaysTable0, legHeroesBad, FORGIVE_REVEAL_UNTIL } from './huntengine.js';
import { runLeg } from './huntengine.js';
import { CASTLE_LIFE_FROM, DEATH_FROM, bookLifeBack, bornOf, deathFarmOf, diesAt, farmedOf, inheritLife, lifeBackMilli, lifeBackOf, pausedOf, repairCotOf } from './mercdeath.js';
import { REPAIR_TEN, REPAIR_TEN_FROM, potRound, repairPotions } from './data.js';
import { replayHour } from './huntengine.js';
import { legEnergyBreaks, legEnergyAfter } from './huntengine.js';
import { holdStartOf, holdFarmAt } from './huntengine.js';
import { roiCutOk, schoolSum } from './huntengine.js';
import { creditsWhole, typesDue, HUNT_CREDITS } from './huntengine.js';
import { WAVES, WAVE_SLOT } from './hunt.js';
import { combatStats } from './hunt.js';
import { champDps } from './raidrules.js';
import { VIGIL_GEAR_FROM, geared } from './raidrules.js';
import { VIGIL_GEAR_TIERS } from './gear.js';
import { skillMods } from './data.js';
import { WAVE_CHEST_EVERY } from './claims.js';
import { fightRound, dailyFight } from './promos.js';
import { PROMOS, offerRolls } from './promos.js';
import { OFFER_USD_FROM } from './promos.js';
import { kitItemsOk } from './kitcatalog.js';
import { rollTreasure, heroPower, gearPower, partyLuck } from './gear.js';
import { ALL_SLOTS, gearDef, SLOTS } from './gear.js';
import { GEAR, JEWELRY, HORSES, LEVEL_MAX } from './data.js';
import { HEROES } from './data.js';
import { horseDef, horsePower, HORSE_RARITIES, FUSED_HORSES } from './horses.js';
import { drawSeed, playJoust, joustGearRefs, foeRow, mintOfRow, foesOf, ratingAfter, JOUST_SIZE, freshArena } from './joust.js';
import { luckRoll, FIELD_LUCK_RULES, FIELD_LUCK_SINCE } from './fieldluck.js';
import { FIELD_LUCK, PVP_COUNTED_FLAT_BASE } from './data.js';
import { indexOnly } from './realmlive.js';
import { resolveRaid, rarityCap, poolHash } from './pvprules.js';
import { DUEL_QUEUE } from './duel.js';
import { isFighter, fighterInCap, checkDuelLog, DUEL_FIGHT } from './duelsim.js';
import { PORT, PORT_HARD_FROM, portOrders, portPay, portShip } from './data.js';
import { DUEL, DUEL_BASE } from './data.js';
import { SQUIRE } from './data.js';
import { HOMESTEAD } from './data.js';
import { squireFullPrice, usdRefAge, SQUIRE_USD_MAX_DAYS } from './squire.js';
import { pagePromoPrice } from './pagepromo.js';
import { PAGE_PROMO } from './pagepromo.js';
import { HORSE_BREED } from './data.js';
import { HORSE_FUSION } from './data.js';
import { joustDay, JOUST_VOUCHER_POTIONS } from './joust.js';
import { tieRound, tieKey, JOUST_DAY_BOARD, joustDayEnd } from './joust.js';
import { BOSSES, prizeCount, vigilHp } from './raidrules.js';
import { boxContents } from './boxrules.js';
import { createFight, fight3, fightResult, hpLordsOf, scaledHp, WB_FLOOR_CUT_FROM, WORLD_BOSS } from './worldboss.js';
import { VIGIL_DRAW, fightOutcome, vigilDrawId, fightStartOf } from './raidrules.js';
import { routeOf, rollVoyage, FORGE_MAX } from './expedition.js';
import { rollWorkers, rollCatch, FISH_DRAW, taskYield } from './homestead.js';
import { foalSex, foalCoat } from './horses.js';
import { SET_SLOTS, SET_LIFE_MS, setRarityOf } from './gearset.js';
import { horseFarmOf } from './horses.js';
import { RECRUIT_GRANT } from './data.js';
import { EXPEDITION } from './data.js';
import { TENTH_CUT_AT, boatLotPrice } from './data.js';
import { GEAR_SET_FARM } from './data.js';
import { rewardOf, seasonOf } from './passrules.js';
import { payAmount, usdCentsOf } from './grant.js';
import { checkClaimRef } from './claimref.js';
import { descentSeed } from './descentrank.js';
import { solEntryKey, solEntrySig, solEntryWhy, solEventWallets, solEventsWhy } from './solauction.js';
import { programAddress } from './chainevents.js';
import { DESCENT, STAGES, isBossFloor, stageOf, waveSize } from './descentsim.js';
import { voyageMs } from './expedition.js';
import { forgeLevelOf } from './expedition.js';
import { releaseOf } from './trial.js';
import { TRIAL } from './data.js';

const SCHOOL_STEPS = new Set(['offer', 'cancel', 'rent', 'return', 'end', 'back', 'lost']);
const TRIAL_CAP_FACTOR1 = 15_000;

const json = (x) => JSON.stringify(x);
const gatedPair = (x) => Array.isArray(x) && x.length === 2 && Number.isSafeInteger(x[1]) && spendGated(x[0], x[1]);
const dataText = (e) => (typeof e.data === 'string' ? e.data : json(e.data));
const parsedData = new WeakMap();
const dataOf = (e) => {
  if (typeof e.data !== 'string') return e.data || {};
  const had = parsedData.get(e);
  if (had && had.text === e.data) return had.data;
  const data = JSON.parse(e.data) || {};
  parsedData.set(e, { text: e.data, data });
  return data;
};

export { DRAW_COUNT_MAX };
export const countOk = drawCountOk;

const smallBars = (x) => x.kind === 'summon' && dataOf(x).refs?.mint === MINT200.id;

export async function pityBroken(rev, rr, entries, info = QUICKNET) {
  const small = rr?.mint === MINT200.id && dataOf(rev).kind === 'summon';
  const prev = entries
    .filter((x) => x.seq < rev.seq && smallBars(x) === small && dataOf(x).refs?.pityBefore !== undefined && dataOf(x).draw?.randomness)
    .sort((a, b) => b.seq - a.seq)[0];
  if (!prev) return firstPityBroken(rev, rr, entries);
  if (entries.some((x) => x.kind === 'account_reset' && x.seq > prev.seq && x.seq < rev.seq)) return firstPityBroken(rev, rr, entries);
  const between = entries.filter((x) => x.seq > prev.seq && x.seq < rev.seq);
  if (!small && between.some((x) => x.kind !== 'heroDeath' && Array.isArray(dataOf(x).refs?.heroes) && dataOf(x).refs.pityBefore === undefined)) return null;
  const pd = dataOf(prev);
  const rule = Object.hasOwn(RULES, pd.kind) ? RULES[pd.kind] : null;
  if (!rule?.after) return null;
  const live = liveAct(prev, entries, info);
  const act = live && live !== 'wait' ? live.act : null;
  if (!act || act.redacted === true || act.data == null || act.data === 'null') return null;
  const pa = dataOf(act).refs || {};
  try {
    const n = rule.count(pa, pd.refs);
    if (!countOk(n)) return 'count';
    const u = await deriveOutcome(pd.draw.randomness, pd.actionId, pd.kind, n);
    const left = rule.after(u, pa, pd.refs, boxTs(prev));
    if (left === null) return null;
    return json(normalizePity(rr.pityBefore)) !== json(normalizePity(left));
  } catch {
    return true;
  }
}

function firstPityBroken(rev, rr, entries) {
  const reset = entries.filter((x) => x.kind === 'account_reset' && x.seq < rev.seq).sort((a, b) => b.seq - a.seq)[0];
  if (!reset && !entries.some((x) => x.seq === 1)) return null;
  for (const x of entries) {
    if (!(x.seq < rev.seq) || (reset && x.seq <= reset.seq)) continue;
    const d = dataOf(x);
    if (x.redacted === true || x.kind === 'account_reset' || x.kind === 'accountMoveIn') return null;
    if (d.v === undefined && Number.isSafeInteger(d.round) && typeof d.randomness === 'string') return null;
    if (!smallBars(rev) && d.stage === 'reveal' && Array.isArray(d.refs?.heroes) && d.refs.pityBefore === undefined) return null;
  }
  return json(normalizePity(rr.pityBefore)) !== json(emptyPity());
}

export const TS_BACK_SLACK_MS = 300e3;
export const RANK_JOB_SPAN_MS = 900e3;
function rankJobEntry(e) {
  if (e.kind !== 'pvpPool' && e.kind !== 'pvpRank') return false;
  if (e.ts % 1000 !== 0 || e.ts % RANK_JOB_SPAN_MS >= 60e3) return false;
  let d;
  try { d = dataOf(e); } catch { return false; }
  return d.kind === e.kind && d.actionId === null && d.stage === (e.kind === 'pvpPool' ? 'pool' : 'prize');
}
const KIND_RE = /^[A-Za-z0-9_.:-]+$/;

export async function verifyChain(entries, opts = {}) {
  const list = [...entries].sort((a, b) => a.seq - b.seq);
  for (let i = 1; i < list.length; i++) if (list[i].seq !== list[i - 1].seq + 1) return { ok: false, at: list[i].seq, why: 'gap' };
  const first = list[0];
  if (!first) return { ok: true, head: GENESIS };
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (typeof e.kind !== 'string' || !KIND_RE.test(e.kind) || !Number.isSafeInteger(e.seq) || !Number.isSafeInteger(e.ts)) return { ok: false, at: e.seq, why: 'kind' };
    if (i && e.ts < list[i - 1].ts - (rankJobEntry(e) ? RANK_JOB_SPAN_MS : TS_BACK_SLACK_MS)) return { ok: false, at: e.seq, why: 'ts' };
  }
  return verifyAuditChain(list.map((e) => ({ ...e, data: e.data == null ? null : dataText(e) })), first.seq === 1 ? GENESIS : first.prev, { realm: opts.realm === true });
}

const chainFieldsOf = (e) => ({ seq: e.seq, ts: e.ts, kind: e.kind, data: e.data == null ? e.data : dataText(e), prev: e.prev, hash: e.hash, redacted: e.redacted, private: e.private });
const chainFieldsSame = (was, e) => was.seq === e.seq && was.hash === e.hash && was.prev === e.prev && was.ts === e.ts && was.kind === e.kind
  && was.redacted === e.redacted && was.private === e.private && was.data === (e.data == null ? e.data : dataText(e));
const chainPrefixes = new WeakMap();

async function prefixChain(entries, upTo, realm) {
  const list = [...upTo].sort((a, b) => a.seq - b.seq);
  let memo = chainPrefixes.get(entries);
  let same = 0;
  if (memo && memo.realm === realm) while (same < memo.rows.length && same < list.length && chainFieldsSame(memo.rows[same], list[same])) same++;
  if (same && same === list.length) return { ok: true, head: list.at(-1).hash };
  if (!memo || same < memo.rows.length) memo = { realm, rows: memo ? memo.rows.slice(0, same) : [] };
  const rest = list[0]?.seq < 1 ? list : list.slice(Math.max(0, same - 1));
  const fields = list.slice(same).map(chainFieldsOf);
  const c = await verifyChain(rest, { realm });
  if (c.ok && memo.rows.length === same) {
    for (const f of fields) memo.rows.push(f);
    chainPrefixes.set(entries, memo);
  }
  return c;
}

const slice = (u, from = 0, to = u.length) => {
  let i = from;
  return () => {
    if (i >= to) throw new Error('rule read more uniforms than its share');
    return u[i++];
  };
};

function wheelShare(r) {
  if (r.of === undefined) return { of: 1, i: 0 };
  const ok = Number.isSafeInteger(r.of) && r.of >= 1 && r.of <= WHEEL_ALL_MAX && Number.isSafeInteger(r.spin) && r.spin >= 1 && r.spin <= r.of;
  if (!ok) throw new Error('wheel spin out of its draw');
  return { of: r.of, i: r.spin - 1 };
}

const ORDER = (() => { const o = []; for (let r = 'free'; r; r = nextRarity(r)) o.push(r); return o; })();
const rank = (r) => ORDER.indexOf(r);

const PRE_PRICE_FACTOR_BALANCES = new Set([
  'a17c16fa8c2656b598ca69b1c98a6a06bd01d4870f94a85e02058d67bf19cd2e',
  'ef003a180809d82fa4e80b3bab135f381fbadeb68c86340c884f8fc56a4b7741',
  'd77330a94438619633af47ae85975e1e9005abff8e39c87a2d69b440f9aca3e5',
  '3edf7c6ae47c966ad72d6b6732dddca8ce36ef4ead4a2c6cfa6178f11b5f7d8c',
  '0819e92bb6dccc556b33c8d211e298910155c49239ab1fa4895f3385247b4c4b',
  'e5e03f27858bfe9d5e9ed478471363460935bcde76717a68de7b86ba4d36363f',
]);

function duelWinCap(ctx) {
  const e = ctx?.act || ctx?.entry;
  const join = e ? joustCharge(e, ctx?.entries) : null;
  const paid = join && join !== e ? duelBeforeFreeCut(join) : Number.isFinite(e?.ts) && e.ts < DUEL_FREE_FROM + DUEL_QUEUE.timeoutMs;
  const base = paid ? DUEL_PAID_BASE : DUEL_BASE;
  const now = milli(2 * spendBase(base.entry) - spendBase(base.pool));
  return eraIn(ctx, e) === 'new' ? now : Math.max(now, milli(base.win));
}

export const DUEL_FREE_FROM = Date.UTC(2026, 11, 4, 22, 0);
const DUEL_PAID_BASE = Object.freeze({ entry: 100, win: 160, pool: 40 });

function duelBeforeFreeCut(e) {
  return Number.isFinite(e?.ts) && e.ts < DUEL_FREE_FROM;
}

export const PRICE_FACTOR_FROM = Date.UTC(2026, 10, 20, 16);
export const STAMP_SLACK_MS = 60e3;
export function stampEra(x, entries = [], o = {}) {
  const d = dataOf(x);
  if (d.v !== 2) return 'either';
  const s = d.balance;
  const old = s !== undefined && PRE_PRICE_FACTOR_BALANCES.has(s);
  if (s !== undefined && !old) return 'new';
  if (o.mainnet === true) return 'bad';
  const t = Number.isSafeInteger(d.draw?.round) ? roundTime(d.draw.round, o.info || QUICKNET) : x.ts;
  if (old && !(t < PRICE_FACTOR_FROM + STAMP_SLACK_MS)) return 'bad';
  if (!old && !(t < BALANCE_STAMP_FROM)) return 'bad';
  const later = entries.some((y) => {
    if (!(y.seq < x.seq)) return false;
    const b = dataOf(y).balance;
    return b !== undefined && (!old || !PRE_PRICE_FACTOR_BALANCES.has(b));
  });
  if (later) return old ? 'bad' : 'new';
  if (!entries.some((y) => y.seq === 1)) return 'wait';
  return old ? 'old' : 'either';
}

const eraKind = (kind) => Object.hasOwn(PRICES, kind) || kind === 'mailBox' || kind === 'dragonBox';

function eraIn(ctx, x) {
  if (!x) return 'either';
  if (ctx?.era) return ctx.era(x);
  const s = dataOf(x).balance;
  return s === undefined ? 'either' : PRE_PRICE_FACTOR_BALANCES.has(s) ? 'old' : 'new';
}

export const BALANCE_STAMP_FROM = Date.UTC(2026, 10, 13);
export const LEGACY_DRAW_UNTIL = Date.UTC(2026, 10, 13);
export const TWINS_FROM = Date.UTC(2026, 10, 15);
export const HEROES_PITY_FROM = Date.UTC(2026, 10, 13);
export const BOSS_BEACONS_FROM = Date.UTC(2026, 10, 17, 2, 0);
export const BANNED_WITHHOLD_FROM = Date.UTC(2026, 11, 15, 8, 0, 55, 524);
export const WITHHELD_WHY = 'prize withheld (ban not provable from the ledger)';
export const FLOOR_CUT_WHY = 'prize cut (reason not provable from the ledger)';
export const PUBLIC_IDS_WHY = 'record served with public ids (its seal covers account ids)';
const PUBLIC_ACCT = /^([a-z2-7]{32}|hidden)$/;
const withheldOk = (r, ctx) => r.withheld === 'banned' && ctx?.entry?.ts >= BANNED_WITHHOLD_FROM;
export const VERIFIER_GAPS_A_FROM = Date.UTC(2026, 11, 17);
const gapsA = (x) => Number.isFinite(x?.ts) && x.ts >= VERIFIER_GAPS_A_FROM;
export const VERIFIER_REV2212_FROM = Date.UTC(2026, 11, 26, 3);
const rev2212 = (x) => Number.isFinite(x?.ts) && x.ts >= VERIFIER_REV2212_FROM;
const CREDIT_STAGES = {
  account_reset: ['reset'], accountMoveIn: ['admin'], adminAdjust: ['admin', 'credit', 'marketReverse', 'revert', 'salesBack', 'salesMove'],
  auctionRefund: ['refund'], betaGrant: ['grant'], boatRefund: ['refund'], bossPrize: ['draw'], bossRefund: ['refund'],
  breedRefund: ['refund'], duel: ['refund'], fusionRevert: ['admin'], horseRace: ['refund'], horseRefund: ['refund'],
  joust: ['refund'], marketSale: ['sale'], orderRefund: ['refund'], pvpRank: ['prize'], schoolPay: ['pay'],
  squireRefund: ['refund'], trialRelease: ['release'], vigilRefund: ['refund'], withdrawRefund: ['refund'],
};
export function creditStageOk(kind, d) {
  if (d.stage === 'act' || !Object.values(plainObj(d.delta) ? d.delta : {}).some((v) => v && !(v < 0))) return true;
  if (d.stage === 'reveal' || (kind === 'bossPrize' && d.stage === 'draw')) return !!d.draw || kind === 'duel';
  return Object.hasOwn(CREDIT_STAGES, kind) && CREDIT_STAGES[kind].includes(d.stage);
}
export const CASTLE_SALE_OFF_FROM = VERIFIER_GAPS_A_FROM;
export const DEVNET_ONLY_KINDS = new Set(['betaGrant', 'coinFaucet']);
export const CRY1054_FROM = Date.UTC(2026, 11, 5);
export { WB_POOL_CAP_FROM } from './worldboss.js';
export { WB_PRIZE_FROM } from './worldboss.js';
export { WB_PRIZE2_FROM } from './worldboss.js';
export { WB_FIGHT2_FROM } from './worldboss.js';
export { WB_FIGHT3_FROM } from './worldboss.js';
export { WB_FIGHT4_FROM } from './worldboss.js';
export { WB_FIGHT5_FROM } from './worldboss.js';

export { WB_FLOOR_CUT_FROM } from './worldboss.js';
export { VIGIL_FIGHT5_FROM } from './raidrules.js';
export const BOSS_HP_WINDOW_MAX = 7 * 24 * 3600e3;
export const WORLD_BOSS_ENTRY_PRE1011_UNTIL = Date.UTC(2026, 11, 2, 23, 0);
const WORLD_BOSS_ENTRY_PRE1011 = 25000;
export const WORLD_BOSS_ENTRY_PRE1253_UNTIL = Date.UTC(2026, 11, 12, 0, 0);
const WORLD_BOSS_ENTRY_PRE1253 = 2500;
export const BIND_SLACK_MS = 60e3;
export const TIMED_AT = Object.freeze({ hunt: 'to', dungeonSend: 'end', voyageSend: 'end', horseBreed: 'end' });
export const JOUST_WIN_FROM = Date.UTC(2026, 10, 15);

export const SERVER_FIELDS_FROM = Date.UTC(2026, 10, 30, 23, 0);
const fieldsDue = (x) => Number.isSafeInteger(x?.ts) && x.ts >= SERVER_FIELDS_FROM;

export function joustCharge(act, entries) {
  const id = act ? dataOf(act).refs?.entry : undefined;
  return typeof id === 'string' ? (entries || []).find((x) => dataOf(x).actionId === id && dataOf(x).stage === 'act') || null : act;
}

function burialOk(x, entries) {
  const d = dataOf(x);
  const life = x.kind === 'castleLife';
  if (d.stage !== (life ? 'life' : 'act') || typeof d.actionId !== 'string' || !d.actionId || d.draw !== undefined || !noDelta(d.delta)) return false;
  const unread = (y) => !y || hiddenRow(y) || maskedRow(y);
  const at = (seq) => entries.find((y) => y.seq === seq);
  const mate = (y, kind, stage) => y.kind === kind && y.ts === x.ts && dataOf(y).stage === stage && dataOf(y).actionId === d.actionId;
  let p = at(x.seq - 1);
  if (!life && !unread(p) && mate(p, 'castleLife', 'life')) p = at(p.seq - 1);
  if (!unread(p) && mate(p, 'trialDismiss', 'dismiss')) p = at(p.seq - 1);
  if (unread(p)) return null;
  return (!life && mate(p, 'hunt', 'act')) || mate(p, 'hunt', 'reveal') || mate(p, 'away', 'reveal');
}

function liveAct(e, entries, info = QUICKNET) {
  const d = dataOf(e);
  const run = d.actionId ? entries.filter((x) => dataOf(x).actionId === d.actionId).sort((x, y) => x.seq - y.seq) : [];
  const acts = run.filter((x) => dataOf(x).stage === 'act' && !(x.kind === 'heroDeath' && burialOk(x, entries) !== false));
  const cancels = run.filter((x) => dataOf(x).stage === 'cancel');
  if (!cancels.length && acts.length <= 1) return { act: d.stage === 'act' ? e : acts[0] || null, cancelled: false };
  const lastBefore = (seq) => acts.filter((x) => x.seq < seq).pop() || null;
  const voided = new Set();
  for (const c of cancels) {
    const p = lastBefore(c.seq);
    if (!p) return entries.some((x) => x.seq === 1) ? null : 'wait';
    if (p.kind !== c.kind || voided.has(p) || run.some((x) => x.seq > p.seq && x.seq < c.seq && dataOf(x).stage === 'reveal')) return null;
    const pr = dataOf(p).draw?.round;
    if (!Number.isSafeInteger(pr) || !(c.ts < roundTime(pr, info))) return null;
    voided.add(p);
  }
  if (acts.slice(0, -1).some((x) => !voided.has(x))) return null;
  if (d.stage === 'act') return { act: e, cancelled: voided.has(e) };
  const act = lastBefore(e.seq);
  return act && !voided.has(act) ? { act, cancelled: false } : null;
}

export function matchJoinOk(act, entries, era) {
  const a = dataOf(act).refs || {};
  if (a.match === undefined) return true;
  const join = typeof a.entry === 'string' ? entries.find((x) => x !== act && dataOf(x).actionId === a.entry && dataOf(x).stage === 'act') : null;
  if (!join) return entries.some((x) => x.seq === 1) ? false : 'wait';
  const j = dataOf(join);
  const jr = j.refs || {};
  if (join.kind !== act.kind || jr.queue !== 'join' || join.seq > act.seq || priceOk(join, ...(era ? [era(join)] : [])) !== true) return false;
  const binds = entries.filter((x) => x.kind === act.kind && dataOf(x).stage === 'act' && dataOf(x).refs?.match !== undefined && dataOf(x).refs?.entry === a.entry)
    .sort((x, y) => x.seq - y.seq);
  const released = (p, q) => entries.some((y) => {
    const yd = dataOf(y);
    return y.kind === act.kind && y.seq > p.seq && y.seq < q.seq && yd.actionId === dataOf(p).actionId
      && (yd.stage === 'cancel' || (yd.stage === 'reveal' && yd.refs?.cancelled === true));
  });
  for (let i = 1; i < binds.length; i++) if (!released(binds[i - 1], binds[i])) return false;
  if (act.kind === 'duel') return !!a.costs && !!a.pools && a.costs[a.side] === chargeOf(j) && a.pools[a.side] === jr.pool;
  if (act.kind === 'horseRace') {
    const told = horseLevelTold(jr.horse, entries, join.seq);
    return Array.isArray(a.costs) && Array.isArray(a.field) && Array.isArray(a.levels) && Number.isSafeInteger(a.lane) && a.costs[a.lane] === chargeOf(j)
      && a.field[a.lane] === jr.rarity && a.levels[a.lane] === jr.level && (told === null || told === jr.level) && Number.isFinite(join.ts) && join.ts <= a.lockedAt
      && !entries.some((x) => x.kind === 'horseRace' && x.seq < act.seq && horseRefundRow(x) && dataOf(x).refs?.entry === a.entry);
  }
  return a.win === jr.win && !!a.free === !!jr.free;
}

export function horseLevelTold(horse, entries, seq) {
  if (typeof horse !== 'string' || !horse) return null;
  const span = sinceWipe(entries || [], seq).span;
  const up = span.find((y) => y.kind === 'horseLevel' && dataOf(y).stage === 'act' && dataOf(y).refs?.horse === horse);
  if (up) return up.redacted === true ? null : (Number.isSafeInteger(dataOf(up).refs?.to) ? dataOf(up).refs.to : null);
  const src = span.find((y) => (y.kind === 'horseBuy' || y.kind === 'horseBirth') && dataOf(y).stage === 'act' && dataOf(y).refs?.horse === horse);
  return src && src.redacted !== true ? 1 : null;
}

export function horseLevelOk(e, entries) {
  const r = dataOf(e).refs || {};
  if (!Number.isSafeInteger(r.from) || r.from < 1 || r.to !== r.from + 1 || r.to > HORSE_LEVEL.max || typeof r.horse !== 'string') return false;
  if (r.rarity !== undefined && (typeof r.rarity !== 'string' || r.rarity in Object.prototype || !horseDef(r.rarity))) return false;
  const told = horseLevelTold(r.horse, entries, e.seq);
  return told === null || told === r.from;
}

export function horseRefundRow(x) {
  const d = dataOf(x);
  return d.stage === 'refund' || (d.stage === 'act' && d.refs?.queue === 'leave');
}

export function horseRefundOk(e, entries) {
  const r = dataOf(e).refs || {};
  if (typeof r.entry !== 'string' || !r.entry) return false;
  const join = entries.find((x) => x.kind === 'horseRace' && x.seq < e.seq && dataOf(x).actionId === r.entry && dataOf(x).stage === 'act' && dataOf(x).refs?.queue === 'join');
  if (!join) return entries.some((x) => x.seq === 1) ? false : 'wait';
  if (maskedRow(join) || join.redacted === true) return null;
  const jd = dataOf(join);
  const back = chargeOf(jd);
  if (r.refund !== back) return false;
  if (entries.some((x) => x !== e && x.seq !== e.seq && x.kind === 'horseRace' && horseRefundRow(x) && dataOf(x).refs?.entry === r.entry)) return false;
  const binds = entries.filter((x) => x.kind === 'horseRace' && dataOf(x).stage === 'act' && dataOf(x).refs?.match !== undefined && dataOf(x).refs?.entry === r.entry);
  for (const b of binds) {
    const id = dataOf(b).actionId;
    const run = entries.filter((x) => dataOf(x).actionId === id && x !== b);
    if (run.some((x) => dataOf(x).stage === 'reveal' && dataOf(x).refs?.cancelled !== true)) return false;
    const off = run.some((x) => x.seq < e.seq && (dataOf(x).stage === 'cancel' || (dataOf(x).stage === 'reveal' && dataOf(x).refs?.cancelled === true)));
    if (b.seq < e.seq && !off) return false;
  }
  const ctx = { entry: e };
  if (!back) return creditsExactly(ctx, {});
  if (r.to === 'bot') return jd.from !== 'chest' && creditsExactly(ctx, { bot: back });
  if (r.order) return r.order.amount === back && creditsExactly(ctx, { chest: back });
  if (r.to === 'chest') {
    const lots = Array.isArray(r.lots) ? r.lots : [];
    if (jd.from !== 'chest' || !lots.every((x) => Array.isArray(x) && Number.isFinite(x[1]) && x[1] > 0) || lots.reduce((t, x) => t + x[1], 0) > back) return false;
    return creditsExactly(ctx, { chest: back });
  }
  return false;
}

function joustWinCap(ctx, draw, info) {
  const now = milli(spendBase(JOUST_BASE.entry) - spendBase(JOUST_BASE.pool));
  const e = (ctx?.act && joustCharge(ctx.act, ctx.entries)) || ctx?.act || ctx?.entry;
  const stamp = e ? dataOf(e).balance : undefined;
  const old = ctx?.era ? eraIn(ctx, e) !== 'new'
    : stamp === undefined ? !!draw && roundTime(draw.round, info) < BALANCE_STAMP_FROM : PRE_PRICE_FACTOR_BALANCES.has(stamp);
  return old ? Math.max(now, milli(JOUST_BASE.winPreFactor)) : now;
}

function boxEras(ctx) {
  const era = eraIn(ctx, ctx?.entry || ctx?.act);
  return era === 'new' ? [false] : era === 'old' ? [true] : [false, true];
}

function rankUpReplays(u, a, r) {
  if (!r) return false;
  if (a && a.rarity !== r.from) return false;
  if (r.up === false) return r.to === r.from;
  const got = rollRankUp({ rarity: r.from }, u);
  return got.to === r.to && got.atk === r.atk && got.def === r.def;
}

const gearRowMax = (forge) => {
  const top = [0, 0, 0];
  for (const slot of ALL_SLOTS) {
    const best = [0, 0, 0];
    for (const rarity of Object.keys(GEAR[slot] || JEWELRY[slot] || {})) {
      const d = gearDef({ slot, rarity, forge });
      if (d) ['atk', 'def', 'hp'].forEach((k, i) => { best[i] = Math.max(best[i], d[k] || 0); });
    }
    best.forEach((v, i) => { top[i] += v; });
  }
  return top;
};
const GEAR_ROW_MAX = gearRowMax(FORGE_MAX);
const JOUST_GEAR_MAX = (() => {
  const top = [...GEAR_ROW_MAX, 0];
  const horse = [...Object.values(HORSES), ...Object.values(FUSED_HORSES)];
  top[0] += Math.max(...horse.map((h) => h.atk));
  top[1] += Math.max(...horse.map((h) => h.def));
  top[3] = Math.max(...horse.map((h) => h.spd));
  return top;
})();
const vigilGearMax = (tiers) => ({ atk: gearRowMax(tiers ? FORGE_MAX : 0)[0] + JOUST_GEAR_MAX[0] - GEAR_ROW_MAX[0], spd: JOUST_GEAR_MAX[3] });

function joustSquadOk(s, gear) {
  if (!Array.isArray(s) || s.length < 1 || s.length > JOUST_SIZE) return false;
  if (!s.every((x) => Array.isArray(x) && (x.length === 3 || (x.length === 4 && x[3] === MINT200.id)) && Object.hasOwn(HEROES, x[1]) && Number.isSafeInteger(x[2]) && x[2] >= 1 && x[2] <= LEVEL_MAX[HEROES[x[1]].rarity])) return false;
  if (gear !== undefined && !(Array.isArray(gear) && gear.length === s.length && gear.every((g) => g == null
    || (Array.isArray(g) && (g.length === 3 || g.length === 4) && g.every((v, i) => Number.isSafeInteger(v) && v >= 0 && v <= JOUST_GEAR_MAX[i]))))) return false;
  if (!s.every((x) => typeof x[0] === 'string' && x[0] !== '')) return false;
  return new Set(s.map((x) => x[0])).size === s.length;
}

function crewKeysOk(a, ctx) {
  if (!Array.isArray(a.crew) || !Array.isArray(a.party) || a.crew.length !== a.party.length || !ctx?.act || !Array.isArray(ctx.entries)) return true;
  const ix = holdIndex(ctx.entries);
  const reset = Math.max(0, ...ix.resets.filter((s) => s < ctx.act.seq));
  for (let i = 0; i < a.party.length; i++) {
    const id = typeof a.party[i] === 'string' ? a.party[i] : a.party[i]?.id;
    const key = Array.isArray(a.crew[i]) ? a.crew[i][0] : undefined;
    const gives = (ix.heroes.get(id) || []).filter((g) => g.n > 0 && !g.masked && g.seq > reset && g.seq < ctx.act.seq && typeof g.key === 'string');
    const keys = new Set(gives.map((g) => g.key));
    const first = Math.min(...gives.map((g) => g.seq));
    if (ix.unknown.some((s) => s > first && s < ctx.act.seq)) continue;
    if (keys.size && !keys.has(key)) return false;
  }
  return true;
}

function crewPower(a) {
  const { crew, gear, horses } = a;
  if (!Array.isArray(crew) || !crew.length || !Array.isArray(a.party) || crew.length !== a.party.length) return NaN;
  if ((gear !== undefined && !(Array.isArray(gear) && gear.length === crew.length)) || (horses !== undefined && !(Array.isArray(horses) && horses.length === crew.length))) return NaN;
  let sum = 0;
  for (let i = 0; i < crew.length; i++) {
    const [key, level] = Array.isArray(crew[i]) ? crew[i] : [];
    const g = gear?.[i];
    const h = horses?.[i] ?? null;
    if (!Object.hasOwn(HEROES, key) || !Number.isSafeInteger(level) || level < 1 || level > LEVEL_MAX[HEROES[key].rarity]) return NaN;
    if (g !== undefined && !(Array.isArray(g) && g.length === 3 && g.every((v, j) => Number.isSafeInteger(v) && v >= 0 && v <= GEAR_ROW_MAX[j]))) return NaN;
    if (h !== null && !horseDef(h)) return NaN;
    sum += heroPower({ key, level }) + gearPower(g ? { atk: g[0], def: g[1], hp: g[2] } : null) + horsePower(horseDef(h));
  }
  return sum;
}

function jobSendShapeOk(act) {
  const a = dataOf(act).refs || {};
  const ids = a.party;
  if ((ids === undefined || a.start === undefined) && !fieldsDue(act)) return null;
  if (!Array.isArray(ids) || !ids.every((x) => typeof x === 'string' && x) || new Set(ids).size !== ids.length) return false;
  if (!(a.start === act.ts && Number.isSafeInteger(a.end))) return false;
  if (act.kind === 'dungeonSend') {
    const p = DUNGEON.paths.find((x) => x.key === a.path);
    return !!p && ids.length >= DUNGEON.minParty && ids.length <= DUNGEON.party && a.end === a.start + p.hours * 3600e3;
  }
  const route = routeOf(a.route);
  const boat = typeof a.boat === 'string' && Object.hasOwn(EXPEDITION.boats, a.boat) ? EXPEDITION.boats[a.boat] : null;
  if (a.berth !== undefined && !(Number.isSafeInteger(a.berth) && a.berth > 1)) return false;
  return !!route && !!boat && ids.length >= 1 && ids.length <= boat.crew && a.end === a.start + voyageMs(route, a.boat);
}

const JOB_OF = { dungeonSend: 'run', voyageSend: 'voyage', dungeonCollect: 'run', voyageCollect: 'voyage', dungeonSpeedup: 'run', voyageSpeedup: 'voyage' };
const SEND_OF = { dungeonCollect: 'dungeonSend', voyageCollect: 'voyageSend', dungeonSpeedup: 'dungeonSend', voyageSpeedup: 'voyageSend' };

function spanTold(entries, seq, kinds = WIPE_KINDS) {
  const { span, wipe, whole } = sinceWipe(entries || [], seq, kinds);
  const lo = wipe ? wipe.seq : 0;
  return { rows: [...span].reverse(), wipe, told: whole && span.length === seq - lo - 1 && !span.some(hiddenRow) };
}

function jobPartyFreeOk(act, entries) {
  const ids = heroIdsOf(dataOf(act).refs?.party);
  if (!ids.length) return null;
  const { rows, told } = spanTold(entries, act.seq);
  const open = new Map();
  for (const x of rows) {
    if (!Object.hasOwn(JOB_OF, x.kind) || hiddenRow(x)) continue;
    const d = dataOf(x);
    if (d.stage !== 'act') continue;
    if (x.kind === 'dungeonSend' || x.kind === 'voyageSend') open.set(`${x.kind}:${d.refs?.[JOB_OF[x.kind]]}`, x);
    else if (x.kind === 'dungeonCollect' || x.kind === 'voyageCollect') open.delete(`${SEND_OF[x.kind]}:${d.refs?.[JOB_OF[x.kind]]}`);
  }
  let unsure = !told;
  for (const x of open.values()) {
    if (!heroIdsOf(dataOf(x).refs?.party).some((id) => ids.includes(id))) continue;
    if (maskedRow(x)) unsure = true;
    else return unsure ? null : false;
  }
  return unsure ? null : true;
}

function jobPartyHeldOk(act, entries) {
  return heroesHeldOk(heroIdsOf(dataOf(act).refs?.party), act.seq, entries);
}

function heroesHeldOk(ids, seq, entries) {
  if (!ids.length) return null;
  const act = { seq };
  const ix = holdIndex(entries);
  const start = holdFrom(ix, act.seq);
  if (start === undefined) return null;
  for (const id of ids) {
    let give = 0;
    let take = 0;
    for (const x of ix.heroes.get(id) || []) {
      if (x.seq <= start || x.seq >= act.seq) continue;
      if (x.n > 0) give = x.seq;
      else take = x.seq;
    }
    if (!(give > take)) return false;
  }
  return true;
}

function voyageBoatOk(act, entries) {
  const { boat, berth = 1 } = dataOf(act).refs || {};
  if (typeof boat !== 'string') return null;
  const { rows, told } = spanTold(entries, act.seq);
  const sends = new Map();
  let unsure = !told;
  for (const x of rows) {
    if ((x.kind !== 'voyageSend' && x.kind !== 'voyageCollect') || hiddenRow(x)) continue;
    const d = dataOf(x);
    if (d.stage !== 'act') continue;
    if (maskedRow(x)) { unsure = true; continue; }
    const v = d.refs?.voyage;
    if (x.kind === 'voyageSend') sends.set(v, { boat: d.refs?.boat, berth: d.refs?.berth ?? 1, collect: null });
    else if (sends.has(v)) sends.get(v).collect = d.refs || {};
    else unsure = true;
  }
  for (const s of sends.values()) {
    if (s.boat !== boat || s.berth !== berth) continue;
    if (!s.collect) return unsure ? null : false;
    if (Number.isFinite(s.collect.readyAt) && act.ts < s.collect.readyAt) return unsure ? null : false;
  }
  return unsure ? null : true;
}

function voyageBoatHeldOk(act, entries) {
  const { boat, berth = 1 } = dataOf(act).refs || {};
  if (typeof boat !== 'string') return null;
  const { rows, told } = spanTold(entries, act.seq);
  if (sinceWipe(entries || [], act.seq).wipe?.kind === 'accountMoveIn') return null;
  let held = 0;
  let removed = false;
  let unsure = !told;
  const walk = (v, f) => { if (Array.isArray(v)) v.forEach((y) => walk(y, f)); else if (v && typeof v === 'object') { f(v); Object.values(v).forEach((y) => walk(y, f)); } };
  for (const x of rows) {
    if (hiddenRow(x)) continue;
    const text = typeof x.data === 'string' ? x.data : JSON.stringify(x.data);
    if (!/boat/i.test(text)) continue;
    if (maskedRow(x) || x.kind === 'adminAdjust') { unsure = true; continue; }
    const d = dataOf(x);
    const r = d.refs || {};
    if (x.kind === 'boat' && d.stage === 'act' && r.tier === boat) { held++; removed = false; }
    else if (x.kind === 'boatRefund' && r.tier === boat && r.removed === true) { held = Math.max(0, held - 1); removed = held === 0; }
    else if (x.kind === 'auctionMint' && Number.isFinite(r.fallback?.boat)) continue;
    else walk(r, (v) => { if (v.kind === 'boat' && v.tier === boat) { held++; removed = false; } });
  }
  if (held >= berth) return true;
  return (removed || held < berth - 1) && !unsure ? false : null;
}

function jobSpeedupOk(act, entries) {
  const a = dataOf(act).refs || {};
  if (!(Number.isSafeInteger(a.left) && a.left > 0 && a.end === act.ts && a.due === a.end + a.left)) return false;
  const sends = (entries || []).filter((x) => x.kind === SEND_OF[act.kind] && !hiddenRow(x) && dataOf(x).stage === 'act' && dataOf(x).actionId === a.send);
  if (sends.length !== 1 || maskedRow(sends[0])) return null;
  if (sends[0].seq > act.seq) return false;
  const s = dataOf(sends[0]).refs || {};
  const key = JOB_OF[act.kind];
  const same = act.kind === 'voyageSpeedup' ? s.route === a.route && s.boat === a.boat : s.path === a.path;
  return s[key] === a[key] && s.end === a.due && same;
}

export const FARM_SUMMON_UNTIL = Date.UTC(2026, 10, 24, 18, 0);

export const FARM_SUMMON_AGAIN = Date.UTC(2026, 11, 19, 20, 0);

export const WORKER_TRADE_FROM = Date.UTC(2026, 11, 21, 11, 0);

export const WORKER_TRADE_FIXED_FROM = Date.UTC(2026, 11, 22, 0, 30);

const workerTradeOk = (a) => Array.isArray(a.heroesIn) && a.heroesIn.length >= 1 && a.heroesIn.length <= HOMESTEAD.trade.max
  && a.heroesIn.every((x) => typeof x === 'string') && new Set(a.heroesIn).size === a.heroesIn.length
  && a.trade === HOMESTEAD.trade.rarity && a.n === a.heroesIn.length * HOMESTEAD.trade.per
  && (a.worker === undefined || a.worker === HOMESTEAD.trade.worker);

const workerTradeEraOk = (a, ts) => (a.worker !== undefined ? ts >= WORKER_TRADE_FIXED_FROM : ts < HOMESTEAD.staff.from);

function farmFishTaskOk(act, entries) {
  const a = dataOf(act).refs || {};
  if (typeof a.task !== 'string') return false;
  const { rows, told } = spanTold(entries, act.seq, RESET_KINDS);
  const { board, unsure } = farmBoard(rows);
  const t = board.get(a.task);
  if (!t || t.closed) return told && !unsure ? false : null;
  const ok = t.site === 'lake' && t.worker === a.worker && t.n === a.n && Number.isFinite(t.end) && act.ts >= t.end;
  return ok ? (unsure ? null : true) : unsure ? null : false;
}

const FARM_BOARD_KINDS = new Set(['farmTask', 'farmFish', 'farmHarvest', 'farmAutoFish']);

function farmBoard(rows) {
  const board = new Map();
  let unsure = false;
  const open = (id, t) => { if (typeof id === 'string') board.set(id, { ...t, closed: false }); };
  const close = (id) => { const t = typeof id === 'string' ? board.get(id) : null; if (t) t.closed = true; };
  const list = (v) => (Array.isArray(v) ? v.filter(Array.isArray) : []);
  for (const x of rows) {
    if (!FARM_BOARD_KINDS.has(x.kind) || hiddenRow(x)) continue;
    const d = dataOf(x);
    if (d.stage !== 'act') continue;
    if (maskedRow(x)) { unsure = true; continue; }
    const r = d.refs || {};
    if (x.kind === 'farmTask') open(r.task, { site: r.site, worker: r.worker, n: r.n, end: r.end });
    else if (x.kind === 'farmHarvest') {
      for (const p of list(r.planted)) open(p[0], { site: p[1], worker: p[4], n: p[7], end: p[6] });
      for (const h of list(r.harvests)) close(h[0]);
      close(r.task);
    } else if (x.kind === 'farmAutoFish') {
      for (const p of list(r.planted)) open(p[0], { site: 'lake', worker: p[2], n: p[5], end: p[4] });
      for (const t of list(r.trips)) close(t[0]);
    } else close(r.task);
  }
  return { board, unsure };
}

function farmAutoTripsOk(act, entries) {
  const a = dataOf(act).refs || {};
  if (!Array.isArray(a.trips) || !a.trips.length || !a.trips.every(Array.isArray)) return false;
  const { rows, told } = spanTold(entries, act.seq, RESET_KINDS);
  const { board, unsure } = farmBoard(rows);
  const own = new Map((Array.isArray(a.planted) ? a.planted.filter(Array.isArray) : []).map((p) => [p[0], { site: 'lake', slot: p[1], worker: p[2], start: p[3], n: p[5], end: p[4], closed: false }]));
  const seen = new Set();
  const prevOfSlot = new Map();
  const chained = (p, slot, end) => {
    const q = p && prevOfSlot.get(slot);
    return !!q && p.slot === slot && p.worker === q.worker && Number.isFinite(p.start) && p.start >= q.end && p.start < end;
  };
  let res = true;
  for (const [task, worker, slot, n, end] of a.trips) {
    if (typeof task !== 'string' || seen.has(task) || !(Number.isFinite(end) && end <= act.ts)) return false;
    seen.add(task);
    const t = board.get(task) || (chained(own.get(task), slot, end) ? own.get(task) : null);
    prevOfSlot.set(slot, { worker, end });
    if (!t || t.closed) {
      if (told && !unsure) return false;
      res = null;
      continue;
    }
    if (t.site !== 'lake' || t.worker !== worker || t.n !== n || t.end !== end) {
      if (!unsure) return false;
      res = null;
    }
  }
  return unsure && res === true ? null : res;
}

function tradeHeldOk(act, entries) {
  const ids = heroIdsOf(dataOf(act).refs?.heroesIn);
  if (!rev2212(act)) return true;
  const held = heroesHeldOk(ids, act.seq, entries || []);
  if (held !== true) return held;
  const keys = heroKeysOf(ids, act.seq, entries);
  if (keys.some((k) => k !== null && HEROES[k].rarity !== HOMESTEAD.trade.rarity)) return false;
  return keys.includes(null) ? null : true;
}

export const JOB_ACT_KINDS = new Set(['dungeonSend', 'voyageSend', 'dungeonSpeedup', 'voyageSpeedup', 'farmWorker', 'farmFish', 'farmAutoFish']);

export function jobActOk(act, entries) {
  if (!act || !JOB_ACT_KINDS.has(act.kind) || act.redacted === true || dataOf(act).stage !== 'act') return null;
  let parts;
  if (act.kind === 'dungeonSend' || act.kind === 'voyageSend') {
    const shape = jobSendShapeOk(act);
    if (shape !== true) return shape;
    parts = [mint200ToldOk(heroIdsOf(dataOf(act).refs?.party).map((id) => [id, false]), act, entries), jobPartyFreeOk(act, entries), jobPartyHeldOk(act, entries), ...(act.kind === 'voyageSend' ? [voyageBoatOk(act, entries), voyageBoatHeldOk(act, entries)] : [])];
  } else if (act.kind === 'farmWorker') {
    const a = dataOf(act).refs || {};
    const trade = a.heroesIn !== undefined;
    parts = [!Number.isFinite(act.ts) ? null : trade ? act.ts >= WORKER_TRADE_FROM && workerTradeOk(a) && workerTradeEraOk(a, act.ts) : act.ts < FARM_SUMMON_UNTIL || act.ts >= FARM_SUMMON_AGAIN];
    if (trade && parts[0]) parts.push(tradeHeldOk(act, entries), mint200ToldOk(heroIdsOf(a.heroesIn).map((id) => [id, false]), act, entries));
  }
  else if (act.kind === 'farmFish') parts = [farmFishTaskOk(act, entries)];
  else if (act.kind === 'farmAutoFish') parts = [farmAutoTripsOk(act, entries)];
  else parts = [jobSpeedupOk(act, entries)];
  return parts.includes(false) ? false : parts.includes(null) ? null : true;
}

const LAKE_HAULS = new Set(Object.keys(HOMESTEAD.workers).map((rarity) => taskYield('lake', 'fish', rarity)));
export const MINT200_FROM = Date.UTC(2026, 11, 26, 3);
const MINT200_ORDER_GRACE_MS = 30 * 60e3;
export const mint200Late = (act) => { const d = dataOf(act); return d.refs?.mint === MINT200.id && d.chain?.amount !== undefined && !(act.ts < MINT200.until + MINT200_ORDER_GRACE_MS); };
const refTier = (r) => (r?.mint === MINT200.id || r?.mint === MINT_TIER.id ? r.mint : 0);
export const RULES = {
  summon: {
    act: true,
    count: (a, r) => 3 * r.n,
    check: (u, a, r, extra, draw, ctx) => {
      if (!Number.isSafeInteger(a.n) || a.n !== r.n) return false;
      if (ctx?.act && dataOf(ctx.act).from !== 'card' && refTier(a) !== refTier(r)) return false;
      if (ctx?.act && dataOf(ctx.act).from === 'card' && r.mint === MINT200.id) return false;
      const n = r.n;
      const res = summonBatch(n, normalizePity(r.pityBefore), slice(u, 0, 2 * n));
      return res.length === r.heroes.length && res.every((x, i) => x.key === r.heroes[i][1] && (u[2 * n + i] < BATTERY.chance) === r.heroes[i][2]);
    },
    after: (u, a, r) => {
      const bars = normalizePity(r.pityBefore);
      summonBatch(r.n, bars, slice(u, 0, 2 * r.n));
      return bars;
    },
  },
  fusion: {
    count: (a) => 3 * a.fusions,
    check: (u, a, r) => {
      const res = rollFusions(a.rarity, a.fusions, slice(u, 0, 2 * a.fusions));
      if (r.heroesOut !== undefined && !(Array.isArray(r.heroesOut) && r.heroesOut.length === res.length && r.heroesOut.every((id) => typeof id === 'string'))) return false;
      return json(res.map(({ key, rarity, crit }) => ({ key, rarity, crit }))) === json(r.results);
    },
  },
  heroBox: {
    count: (a) => 3 * a.boxes,
    check: (u, a, r, extra, draw, ctx) => {
      const paid = Object.values(dataOf(ctx?.entry || {}).delta || {});
      if (paid.length > 1 || paid.some((x) => !(x > 0)) || (paid[0] || 0) !== milli(r.refund + (r.back || 0))) return false;
      const backOk = heroBoxBackOk(a, r, ctx);
      if (backOk === false) return false;
      if (!heroBoxShareOk(r, ctx)) return false;
      const [from, to] = r.uniforms || [];
      const rng = slice(u, from, to);
      const rolled = rollBox(rng, boxTs(ctx?.entry));
      if (r.forced ? !(rank(rolled) <= rank(r.was) && r.rolled === nextRarity(r.was)) : rolled !== r.rolled) return false;
      const pity = r.forced ? (ctx?.entry ? boxPityOk(ctx.entry, r, ctx.entries || []) : null) : true;
      if (pity === false) return false;
      const up = rank(r.rolled) > rank(r.was);
      if (up !== r.up || r.to !== (up ? r.rolled : r.was)) return false;
      const refunds = a.price > 0 ? [Math.round(a.price * HERO_BOX.refund)]
        : legacyOk(ctx) && heroBoxBeforePriceRef(ctx?.act) ? priceEras(dataOf(ctx.act)).map((e) => Math.round(10 * priced(HERO_BOX.price, e) * HERO_BOX.refund)) : [boxRefund()];
      if (!refunds.some((refund) => r.refund === (!up && r.rolled === r.was ? refund : 0))) return false;
      const ok = !up || json(rollStats(r.rolled, rng)) === json(r.stats);
      return ok && (pity === null || backOk === null) ? null : ok;
    },
  },
  train: {
    count: () => 1,
    check: (u, a, r, extra, draw, ctx) => {
      if (r.chance !== a.chance) return false;
      const told = ctx?.act ? trainTriesBefore(ctx.entries || [], ctx.act.seq, a.stat) : undefined;
      if (told != null && told !== a.tries) return false;
      const sure = (ok) => (ok && told === null ? null : ok);
      if (a.floor === undefined) {
        if (!legacyOk(ctx)) return false;
        return sure(trainChance(a.tries, LEGACY_TRAIN_FLOOR) === a.chance && rollTraining(a.tries, () => u[0], LEGACY_TRAIN_FLOOR) === r.ok);
      }
      const rules = [TRAINING.chance, ...TRAIN_RULES].filter((x) => x.floor === a.floor);
      if (!rules.some((x) => chanceUnder(x, a.tries) === a.chance)) return false;
      return sure((u[0] * 100 < a.chance) === r.ok);
    },
  },
  heroReroll: {
    count: () => HERO_REROLL.stats.length,
    check: (u, a, r, extra, draw, ctx) => {
      if (!r || !r.atk || !r.def) return false;
      if (!a || a.rarity !== r.rarity || a.atk !== r.atk.from || a.def !== r.def.from) return false;
      const rank = Object.hasOwn(HERO_BOX.ranks, a.rarity) ? HERO_BOX.ranks[a.rarity] : null;
      if (!rank || !HERO_REROLL.stats.every((k) => Number.isFinite(a[k]) && a[k] >= rank[k][0] && a[k] <= rank[k][1])) return false;
      if (!heroRankFitOk(ctx, (rarity) => rarity === a.rarity)) return false;
      const got = rollReroll({ rarity: r.rarity, atk: r.atk.from, def: r.def.from }, u);
      return HERO_REROLL.stats.every((k) => got[k].to === r[k].to && got[k].up === r[k].up);
    },
  },
  heroRank: { count: () => HERO_RANK.draws, check: (u, a, r) => rankUpReplays(u, a, r) },
  heroRankFree: { count: () => HERO_RANK.draws, check: (u, a, r) => HERO_RANK.freeFrom.includes(r?.from) && rankUpReplays(u, a, r) },
  gearFusion: {
    count: (a) => a.fusions,
    check: (u, a, r) => {
      if (!Array.isArray(r?.results)) return false;
      const s = a.slotsIn;
      if (s !== undefined && !(Array.isArray(s) && Array.isArray(a.piecesIn) && s.length === a.piecesIn.length && s.every((x) => SLOTS.includes(x)))) return false;
      return json(rollFuse(a.rarity, a.fusions, u.slice(0, a.fusions), s && fuseGroups(s))) === json(r.results);
    },
  },
  horseRace: {
    count: () => HORSE_RACE.draws,
    async check(u, a, r, extra, draw, ctx) {
      if (a.match === undefined || r.match !== a.match || r.lane !== a.lane) return false;
      if (r.cancelled) return r.cancelled === true && r.won === undefined && r.pay === undefined && r.winner === undefined && noChestPay(ctx);
      const n = (v) => Number.isSafeInteger(v) && v >= 0;
      if (!fieldOk(a.field, a.levels) || !Array.isArray(a.costs) || a.costs.length !== HORSE_RACE.lanes || !a.costs.every((c) => n(c) && c > 0)) return false;
      if (!Number.isSafeInteger(a.lane) || a.lane < 0 || a.lane >= HORSE_RACE.lanes || a.paid !== HORSE_RACE.lanes) return false;
      const win = a.paid * milli(WIN_PER_ENTRY);
      if (!a.costs.every((c) => c === milli(WIN_PER_ENTRY)) || a.win !== win || a.win !== a.costs.reduce((s, c) => s + c, 0) || a.pool !== undefined) return false;
      if (!Number.isSafeInteger(a.lockedAt) || a.day !== horseRaceDay(a.lockedAt) || !draw || !(a.lockedAt < roundTime(draw.round, ctx?.info))) return false;
      const at = ctx?.act?.ts;
      if (Number.isFinite(at) && !(a.lockedAt <= at && roundTime(draw.round, ctx?.info) > at)) return false;
      const seal = await raceSeal({ race: a.match, day: a.day, lockedAt: a.lockedAt, round: draw.round, chain: draw.chain, field: a.field, levels: a.levels, costs: a.costs });
      if (seal !== a.seal) return false;
      const winner = pickWinner(a.field, u[0], a.levels);
      const won = winner === a.lane;
      const order = raceOrder(a.field, winner, u[1], a.levels);
      return r.winner === winner && json(r.order) === json(order) && r.won === won && r.pay === milli(placePay(order.indexOf(a.lane), a.lockedAt))
        && r.day === a.day && r.pool === undefined
        && (r.roiRe === undefined || (a.lockedAt >= HORSE_RACE_STAKE_BACK_FROM && r.roiRe === r.pay && r.pay === a.costs[a.lane]));
    },
  },
  cup: {
    count: () => CUP.draws,
    check: (u, a, r, extra, draw, ctx) => {
      if (ctx?.mainnet === true) return false;
      if (!cupFighterOk(a.me) || !cupTestSizeOk(a.paid) || (a.division !== undefined && !cupDivisionOk(a.division))) return false;
      if (a.division !== undefined && !heroRankFitOk(ctx, (rarity) => a.division === cupDivision(rarity))) return false;
      const run = cupRun(a.me, u[0], u[1], a.paid);
      return r?.mine === run.mine && r.place === run.place && json(r.places) === json(run.places) && r.pay === cupPay(run.place, a.paid);
    },
  },
  cupWeek: {
    id: (r) => cupWeekId(r.week, r.division),
    count: () => CUP.draws,
    async check(u, a, r, extra, draw, ctx) {
      if (!cupWeekOk(a.week) || r.week !== a.week || !cupDivisionOk(a.division) || r.division !== a.division || !cupFighterOk(a.me)) return false;
      if (draw.round !== cupWeekRound(a.week, ctx?.info)) return false;
      if (!heroRankFitOk(ctx, (rarity) => a.division === cupDivision(rarity))) return false;
      const entry = a.free === true ? 0 : ctx?.act ? milli(priced(CUP.entry, dataOf(ctx.act))) : milli(CUP.entry);
      const pool = cupPoolWeek(a.week);
      const id = ctx?.entry ? dataOf(ctx.entry).actionId : null;
      const field = extra && Array.isArray(extra.field) ? extra.field : null;
      if (field && (new Set(field.map((x) => x?.id)).size !== field.length || !field.every((x) => typeof x?.id === 'string' && cupFighterOk(x)))) return false;
      const sealOk = async () => field && (await cupWeekSeal({ week: a.week, division: a.division, round: draw.round, chain: draw.chain, field })) === r.seal;
      if (r.unlisted === true) {
        if (r.pay !== entry) return false;
        if (r.void === true) return extra ? extra.state === 'void' : null;
        if (!field) return null;
        return (await sealOk()) && field.length === r.n && !field.some((x) => x.id === id) && (bookTimed(extra, draw, ctx) || null);
      }
      if (!cupSizeOk(r.n) || !Number.isSafeInteger(r.place) || r.pay !== (pool ? cupPoolPay(a.division, r.place) + entry : cupPay(r.place, r.n))) return false;
      if (!field) return null;
      if (!(await sealOk()) || field.length !== r.n) return false;
      const me = field.find((x) => x.id === id);
      if (!me) return false;
      const inWeek = a.week >= CUP_HORSE_WEEK && Array.isArray(ctx?.entries);
      const entered = inWeek && ctx.act ? heroHorseAt(ctx.entries, (x) => x.seq < ctx.act.seq) : null;
      if (a.horse !== undefined && (!cupHorseOk(a.horse) || (entered !== null && entered !== a.horse))) return false;
      const was = a.horse ?? entered;
      const atClose = inWeek ? heroHorseAt(ctx.entries, (x) => x.ts <= cupCloseAt(a.week)) : null;
      let told = true;
      let want = a.me;
      if (me.horse !== undefined || me.was !== undefined) {
        if (a.week < CUP_HORSE_WEEK || (was !== null && me.was !== was) || (atClose !== null && me.horse !== atClose)) return false;
        want = cupCloseHero(a.me, me.was, me.horse);
        told = was !== null && atClose !== null;
      } else if (was !== null && atClose !== null && was !== atClose) told = false;
      if (!want || me.atk !== want.atk || me.def !== want.def || me.hp !== want.hp) return false;
      const { seat, place } = cupWeekPlace(cupWeekRun(field, u), id);
      return seat === r.seat && place === r.place && ((told && bookTimed(extra, draw, ctx)) || null);
    },
  },
  horseBet: {
    id: (r) => betRaceId(r.day),
    count: () => BET.draws,
    async check(u, a, r, extra, draw, ctx) {
      if (!Number.isSafeInteger(a.day) || r.day !== a.day || !betLaneOk(a.lane) || r.lane !== a.lane || !betStakeOk(a.amount) || r.amount !== a.amount) return false;
      if (draw.round !== betRound(a.day, ctx?.info)) return false;
      const stake = milli(a.amount);
      const id = ctx?.entry ? dataOf(ctx.entry).actionId : null;
      const list = extra && Array.isArray(extra.bets) ? extra.bets : null;
      const rowOk = (b) => typeof b?.id === 'string' && betLaneOk(b.lane) && Number.isSafeInteger(b.amount) && b.amount >= milli(BET.min) && b.amount <= milli(BET.max);
      if (list && (new Set(list.map((b) => b?.id)).size !== list.length || !list.every(rowOk))) return false;
      const sealOk = async () => list && (await betSeal({ day: a.day, round: draw.round, chain: draw.chain, bets: list })) === r.seal;
      if (r.unlisted === true) {
        if (r.pay !== stake) return false;
        if (r.void === true) return extra ? extra.state === 'void' : null;
        if (!list) return null;
        return (await sealOk()) && !list.some((b) => b.id === id && b.lane === a.lane && b.amount === stake) && (bookTimed(extra, draw, ctx) || null);
      }
      if (!Array.isArray(r.pools) || r.pools.length !== BET.lanes || !r.pools.every((x) => Number.isSafeInteger(x) && x >= 0) || r.pools[a.lane] < stake) return false;
      const { winner } = betResult(a.day, u);
      if (r.winner !== winner || r.pay !== betPayout(stake, a.lane, winner, r.pools)) return false;
      if (!list) return null;
      if (!(await sealOk()) || !list.some((b) => b.id === id && b.lane === a.lane && b.amount === stake)) return false;
      const pools = new Array(BET.lanes).fill(0);
      for (const b of list) pools[b.lane] += b.amount;
      return json(pools) === json(r.pools) && (bookTimed(extra, draw, ctx) || null);
    },
  },
  seaHunt: {
    id: (r) => huntDrawId(r.event),
    count: () => 1,
    async check(u, a, r, extra, draw, ctx) {
      if (!huntEventOk(a.event) || r.event !== a.event || !huntBoatOk(a.boat) || r.boat !== a.boat) return false;
      if (draw.round !== huntRound(a.event, ctx?.info)) return false;
      const id = ctx?.entry ? dataOf(ctx.entry).actionId : null;
      const list = extra && Array.isArray(extra.boats) && extra.boats.every((b) => b && typeof b.id === 'string' && huntBoatOk(b.boat)) ? extra.boats : null;
      if (list && (new Set(list.map((b) => b.id)).size !== list.length || list.length > SEA_HUNT.boats)) return false;
      if (r.unlisted === true) return r.gems !== undefined ? false : list ? !list.some((b) => b.id === id) : null;
      if (!list) return null;
      if ((await huntSeal({ event: a.event, round: draw.round, chain: draw.chain, boats: list })) !== r.seal || !list.some((b) => b.id === id && b.boat === a.boat)) return false;
      const want = huntResult(a.event, list, u[0], id);
      return Object.keys(want).every((k) => json(want[k]) === json(r[k])) && (bookTimed(extra, draw, ctx) || null);
    },
  },
  farmWorker: {
    act: true,
    count: (a) => a.n,
    check: (u, a, r) => {
      if (!Number.isSafeInteger(a.n) || a.n !== r.n) return false;
      if (a.heroesIn !== undefined ? !workerTradeOk(a) : !HOMESTEAD.summon.batches.includes(r.n)) return false;
      const got = a.heroesIn !== undefined && a.worker !== undefined ? Array(r.n).fill(a.worker) : rollWorkers(r.n, slice(u, 0, r.n));
      return Array.isArray(r.workers) && got.length === r.workers.length && got.every((x, i) => x === r.workers[i][1]);
    },
  },
  farmFish: {
    count: (a, r) => FISH_DRAW * r.n,
    check: (u, a, r) => Number.isSafeInteger(a.n) && a.n === r.n && LAKE_HAULS.has(r.n) && json(rollCatch(r.n, slice(u, 0, FISH_DRAW * r.n))) === json(r.fish),
  },
  farmAutoFish: {
    act: true,
    count: (a, r) => FISH_DRAW * r.n,
    check: (u, a, r) => Number.isSafeInteger(a.n) && a.n === r.n && r.n > 0 && r.n <= HOMESTEAD.auto.maxFish
      && Array.isArray(a.trips) && a.trips.length > 0 && json(a.trips) === json(r.trips)
      && a.trips.every((x) => Array.isArray(x) && LAKE_HAULS.has(x[3])) && a.trips.reduce((s, x) => s + x[3], 0) === r.n
      && json(rollCatch(r.n, slice(u, 0, FISH_DRAW * r.n))) === json(r.fish),
  },
  wheel: {
    count: (a, r) => 4 * wheelShare(r).of,
    check: (u, a, r, extra, draw, ctx) => {
      const { i } = wheelShare(r);
      const s = u.slice(4 * i, 4 * i + 4);
      const old = beforeJoustCut(ctx?.act?.ts ?? ctx?.entry?.ts) && WHEEL_BEFORE_CRY1260[r.wedge];
      const fits = (items) => json(items) === json(r.items);
      if (wedgeAt(s[0]) !== r.wedge || (!fits(wheelItems(r.wedge, 0)) && !fits(wheelItems(r.wedge, Infinity)) && !(old && fits(old)))) return false;
      const rolls = r.items.some((it) => it.kind === 'summon' || it.kind === 'herobox');
      const filled = (v) => v != null && !(Array.isArray(v) && !v.length);
      if (!rolls && (filled(r.heroes) || filled(r.hero))) return false;
      return replayRewards(s.slice(1), r.items, r, boxTs(ctx?.entry)) ?? (rolls ? null : true);
    },
    after: (u, a, r, ts) => {
      const { i } = wheelShare(r);
      return rewardsAfter(u.slice(4 * i + 1, 4 * i + 4), r.items, r, ts);
    },
  },
  dailyChest: {
    count: () => 1,
    check: (u, a, r, extra, draw, ctx) => !(ctx?.act && chestDayTwin(ctx.act, ctx.entries || [])) && chestPick(u[0], a.day, a.plan ?? null, a.pick ?? 1).kind === r.chest
      && ((a.pick ?? 1) >= CHEST_PICK || ((a.pick ?? 1) >= 3 && beforeTicketCut(ctx?.act?.ts ?? ctx?.entry?.ts)) || beforeJoustCut(ctx?.act?.ts ?? ctx?.entry?.ts)),
  },
  offer: {
    count: (a) => 3 * heroTotal(a.rolls),
    check: (u, a, r) => {
      if (!Array.isArray(a.rolls)) return false;
      if (!a.rolls.every((x) => x?.[0] == null || Object.hasOwn(RARITIES, x[0]))) return false;
      const step = PROMOS.find((p) => p.id === a.offer)?.steps?.[a.step];
      const bound = step ? json(offerRolls(step.items)) === json(a.rolls) : null;
      if (bound === false) return false;
      const n = heroTotal(a.rolls);
      const bars = normalizePity(r.pityBefore);
      const rng = slice(u, 0, 2 * n);
      const res = a.rolls.flatMap(([floor, k]) => summonBatch(k, bars, rng, floor ?? undefined));
      const replayed = res.length === r.heroes.length && res.every((x, i) => x.key === r.heroes[i][1] && (u[2 * n + i] < BATTERY.chance) === r.heroes[i][2]);
      return replayed && bound === null ? null : replayed;
    },
    after: (u, a, r) => {
      if (!Array.isArray(a.rolls)) throw new TypeError('offer charge without rolls');
      const bars = normalizePity(r.pityBefore);
      const rng = slice(u, 0, 2 * heroTotal(a.rolls));
      for (const [floor, k] of a.rolls) summonBatch(k, bars, rng, floor ?? undefined);
      return bars;
    },
  },
  dungeonSend: {
    count: () => 2,
    check: (u, a, r, extra, draw, ctx) => {
      const p = DUNGEON.paths.find((x) => x.key === a.path);
      const n = Array.isArray(a.party) ? a.party.length : Array.isArray(a.heroIds) ? a.heroIds.length : 5;
      if (!p || !(typeof a.luck === 'number' && a.luck >= 0 && a.luck <= Math.min(DUNGEON.maxLuck, p.luck + n * DUNGEON.memberLuck.mythic) + 1e-9) || (!(p.luck > 0) && a.luck !== 0)) return false;
      if (fieldsDue(ctx?.act) && !(crewPower(a) === a.power && a.power >= p.power && partyLuck(a.path, a.crew.map(([key]) => ({ key }))) === a.luck)) return false;
      if (crewKeysOk(a, ctx) === false) return false;
      return r.missing ? null : r.luck === a.luck && json(rollTreasure(r.luck, slice(u, 0, 2))) === json({ slot: r.slot, rarity: r.rarity });
    },
  },
  horseBreed: {
    count: () => 1,
    check: (u, a, r, extra, draw, ctx) => (ctx?.act && !horseBreedActOk(ctx.act, ctx.entries, ctx.info) ? false
      : !HORSE_RARITIES.includes(a.rarity) || !(Number.isSafeInteger(a.gen) && a.gen >= 1) ? false
      : r.missing ? null : r.rarity === a.rarity && r.gen === a.gen && r.sex === foalSex(u[0]) && (r.coat === undefined || r.coat === foalCoat(u[0]))),
  },
  voyageSend: {
    count: () => 1,
    check: (u, a, r, extra, draw, ctx) => {
      if (fieldsDue(ctx?.act) && !(crewPower(a) === a.power && a.power >= routeOf(a.route)?.power)) return false;
      if (crewKeysOk(a, ctx) === false) return false;
      if (r.missing) return null;
      const route = routeOf(r.route);
      if (!route || r.route !== a.route || r.power !== a.power || r.seed !== Math.floor(u[0] * 4294967296) >>> 0) return false;
      const out = rollVoyage(route, r.power, r.seed);
      return out.storm === r.storm && out.total === r.total && json(out.gems) === json(r.gems);
    },
  },
  hunt: { count: (a, r) => huntCount(r), check: (u, a, r, extra, draw, ctx) => huntCheck(u, r, ctx.info, draw, ctx, 'hunt') },
  away: { count: () => 1, check: (u, a, r, extra, draw, ctx) => huntCheck(u, r, ctx.info, draw, ctx, 'away') },
  lotteryDraw: {
    id: (r) => drawId(r.day),
    count: () => LOTTERY.winners,
    async check(u, a, r, extra, draw, ctx) {
      if (!extra || !Array.isArray(extra.entries)) return null;
      const list = sealedEntries(extra.entries.map((x) => ({ name: x.acct, tickets: x.tickets, banned: x.banned === true, noBuy: x.noBuy === true })));
      if (new Set(list.map((x) => x.name)).size !== list.length || list.some((x) => !Number.isSafeInteger(x.tickets) || x.tickets > LOTTERY.maxTickets)) return false;
      const byPid = !extra.entries.every((x) => /^[0-9a-f]{40}$/.test(x?.acct));
      if (!byPid) {
        const seal = toHex(await sha256(utf8(json({ v: 1, day: r.day, round: draw.round, chain: draw.chain, entries: list }))));
        if (seal !== r.seal) return false;
      }
      if (!Number.isSafeInteger(r.total) || r.total < 0 || (extra.total !== undefined && extra.total !== r.total)) return false;
      const pot = lotteryPotOf(list, r.total / 1000);
      if (r.sold !== pot.tickets || r.prize !== milli(pot.prize)) return false;
      if (byPid || !ctx?.acct) return null;
      if (list.find((x) => x.name === ctx.acct)?.tickets !== r.tickets) return false;
      const won = drawWinners(list, null, drawUniforms(u)).map((x) => ({ acct: x.name, tickets: x.tickets }));
      const same = Array.isArray(r.winners) && r.winners.length === won.length
        && r.winners.every((w, i) => (typeof w === 'string' ? w === won[i].acct : json(w) === json(won[i])));
      if (!same) return false;
      if (r.won !== undefined && r.won !== (won.some((x) => x.acct === ctx.acct) ? r.prize : 0)) return false;
      const own = lotteryTicketsOk(ctx.entry, r, ctx.entries);
      return own === false ? false : own === null ? null : true;
    },
  },


  joust: {
    act: true,
    count: () => 1,
    check: (u, a, r, extra, draw, ctx) => {
      if (a.side !== undefined && a.match === undefined) return false;
      if (r.cancelled) return a.match !== undefined && r.match === a.match && r.side === a.side && r.seed === undefined && r.won === undefined && r.pay === undefined && noChestPay(ctx);
      const seed = drawSeed(u[0]);
      if (r.seed !== seed || !joustSquadOk(a.squad, a.gear)) return false;
      if ((a.match !== undefined || a.elo !== undefined) && !(Array.isArray(a.foes) && a.foes.length === 1)) return false;
      if (ctx?.act && !(a.side === 'b' && a.match !== undefined) && !mint200ToldOk(a.squad.map((x) => [x[0], x[3] === MINT200.id]), ctx.act, ctx.entries)) return false;
      if (ctx?.act?.ts < MINT200_FROM && [...a.squad.map((x) => x[3]), ...(Array.isArray(a.foes) ? a.foes : []).flatMap((f) => (f?.squad || []).map((x) => x?.[2]))].includes(MINT200.id)) return false;
      const squad = a.squad.map(([id, key, level, mint], i) => {
        const g = a.gear?.[i];
        const gear = g && g.some(Boolean) ? { atk: g[0], def: g[1], hp: g[2], ...(g.length > 3 && g[3] ? { spd: g[3] } : {}) } : null;
        return { id, key, level, ...mintOfRow(mint), ...(gear ? { gear } : {}) };
      });
      const { rival, gearB, res } = playJoust(seed, a.rating, squad, heroPower, Array.isArray(a.foes) ? foesOf(a.foes) : undefined);
      const b = a.side === 'b';
      if (b && !Number.isSafeInteger(a.mine)) return false;
      const won = b ? !res.won : res.won;
      const from = b ? a.mine : a.rating;
      const told = ctx?.act ? joustRatingBefore(ctx.entries || [], ctx.act.seq) : undefined;
      if (told != null && told !== from) return false;
      let foe;
      if (a.elo !== undefined) {
        foe = b ? a.rating : a.foes?.[0]?.rating;
        if (a.elo !== 1 || (a.match === undefined && a.auto !== 1) || (a.auto === 1 && b) || !Number.isSafeInteger(foe)) return false;
      }
      const rating = ratingAfter(from, won, foe);
      if (a.win !== undefined && !(Number.isSafeInteger(a.win) && a.win >= 0 && a.win <= joustWinCap(ctx, draw, ctx?.info))) return false;
      if (a.win === undefined && !(legacyOk(ctx) && draw && roundTime(draw.round, ctx?.info) < JOUST_WIN_FROM)) return false;
      if (a.foeWin !== undefined && !(a.match !== undefined && !a.free && a.win !== undefined && typeof a.foeEntry === 'string' && a.foeEntry !== '' && Number.isSafeInteger(a.foeWin) && a.foeWin >= 0 && a.foeWin <= joustWinCap(ctx, draw, ctx?.info))) return false;
      const win = (a.win ?? milli(JOUST_BASE.winBefore)) + (a.foeWin ?? 0);
      const met = b
        ? { name: a.name, rating: a.rating, squad: squad.map(foeRow), ...joustGearRefs(squad.map((h) => h.gear || null)) }
        : { name: rival.name, rating: rival.rating, squad: rival.squad.map(foeRow), ...joustGearRefs(gearB) };
      const ok = won === r.won && res.rounds === r.rounds && r.rating === rating && r.pay === (won ? win : 0) && json(met) === json(r.rival);
      return ok && told === null ? null : ok;
    },
  },
  duel: {
    count: () => 0,
    check: (u, a, r, extra, draw, ctx) => {
      if (a.match === undefined || r.match !== a.match || r.side !== a.side) return false;
      if (r.cancelled) return r.won === undefined && r.pay === undefined && noChestPay(ctx);
      if (!isFighter(a.a?.fighter) || !isFighter(a.b?.fighter)) return false;
      const bindTs = ctx?.act?.ts ?? ctx?.entry?.ts;
      if (!fighterInCap(a.a.fighter, bindTs) || !fighterInCap(a.b.fighter, bindTs)) return false;
      const n = (v) => Number.isSafeInteger(v) && v >= 0;
      const { costs, pools } = a;
      if (!costs || !pools || ![costs.a, costs.b, pools.a, pools.b].every(n) || pools.a > costs.a || pools.b > costs.b) return false;
      if (a.win !== costs.a + costs.b - pools.a - pools.b || a.win > duelWinCap(ctx)) return false;
      if (![r.hpA, r.hpB, r.ticks].every(n)) return false;
      if (!/^[0-9a-f]{64}$/.test(String(r.log)) || r.maxA !== a.a.fighter.hp || r.maxB !== a.b.fighter.hp || r.hpA > r.maxA || r.hpB > r.maxB) return false;
      if (r.draw) {
        if (r.winner !== null || r.won !== false || r.pay !== 0 || r.pool !== 0 || r.refund !== costs[a.side]) return false;
      } else if (!(r.winner === 'a' || r.winner === 'b') || r.won !== (r.winner === a.side) || r.pay !== (r.won ? a.win : 0) || r.pool !== pools[a.side]) return false;
      if (r.reason === 'noshow') return r.draw === true;
      if (r.reason === 'forfeit') return !r.draw;
      if (r.reason !== 'ko' && r.reason !== 'time') return false;
      const x = r.hpA * r.maxB, y = r.hpB * r.maxA;
      return x === y ? r.draw === true : r.winner === (x > y ? 'a' : 'b');
    },
  },
  pvpRaid: {
    count: () => 1,
    check: (u, a, r, extra, draw, ctx) => {
      if (r.battle !== a.battle) return false;
      if (!raidOnceOk(ctx?.act, ctx?.entries)) return false;
      if (raidDayOk(ctx?.act, ctx?.entries) === false) return false;
      if (!revengeOk(a, r, ctx)) return false;
      if ((r.free === true || a.defender?.free === true) && !freeRaidOk(draw, ctx)) return false;
      if (r.pay !== undefined ? !(r.won && r.pay === 'pvpLoot' && lootPaid(r, r.gain, ctx)) : !noChestPay(ctx)) return false;
      if (a.att === undefined ? raidActInputs(draw, ctx) : (json(a.att) !== json(r.att) || a.lootLeft !== r.lootLeft || json(a.defender?.dfd) !== json(r.dfd))) return false;
      if (r.att === undefined && !legacyRaid(draw, ctx)) return false;
      if (r.att !== undefined) {
        if (a.defender && (a.defender.free !== r.free || a.defender.chest !== r.chest)) return false;
        if (!raidLootOk(r, draw, ctx)) return false;
        if (fieldsDue(ctx?.act) && (typeof a.attRarity !== 'string' || !(r.lootLeft <= milli(rarityCap(a.attRarity))))) return false;
        if (attRarityOk(ctx?.act, ctx?.entries) === false) return false;
        return raidReplay(r, draw, ctx).some((o) => o.won === r.won && o.take === r.take && o.gain === r.gain && o.burned === r.burned && countedMatches(o, r, ctx)
          && luckMatches(o, r));
      }
      if (a.defender?.free) return r.won === true && r.roll === undefined;
      if (r.roll !== undefined && r.roll !== luckRoll(draw.randomness, r.battle)) return false;
      return r.gain === Math.floor(r.take * PVP.toRaider) && r.burned === r.take - r.gain && (r.won || r.take === 0);
    },
  },
  pvpDefense: {
    count: () => 1,
    check: (u, a, r, extra, draw, ctx) => {
      if (r.battle !== a.battle || r.attacker !== a.attacker) return false;
      if (!revengeOk(a, r, ctx)) return false;
      if ((r.free === true || a.free === true) && !freeRaidOk(draw, ctx)) return false;
      if (r.cancelled) return r.take === 0 && r.ret === 0 && r.pay === undefined && noChestPay(ctx);
      if (r.pay !== undefined ? !(r.held && r.pay === 'pvpDefend' && lootPaid(r, r.ret, ctx)) : !noChestPay(ctx)) return false;
      if (a.att === undefined ? raidActInputs(draw, ctx) : (json(a.att) !== json(r.att) || json(a.dfd) !== json(r.dfd) || a.lootLeft !== r.lootLeft)) return false;
      if (r.att === undefined && !legacyRaid(draw, ctx)) return false;
      if (r.att !== undefined) {
        if (a.free !== r.free || a.chest !== r.chest || !!a.revenge !== r.revenge) return false;
        if (!defenseTakeOk(r, draw, ctx)) return false;
        return raidReplay(r, draw, ctx).some((o) => r.held === !o.won && r.raidTake === o.take && luckMatches(o, r));
      }
      if (a.free) return r.held === false && r.roll === undefined;
      return r.roll === undefined || r.roll === luckRoll(draw.randomness, r.battle);
    },
  },
  pvpReroll: {
    count: () => PVP.list,
    check: (u, a, r, extra, draw, ctx) => {
      if (a.v === 2 || r.v === 2) return sealedListOk(u, a, r, ctx);
      if (!Array.isArray(r.pool)) return legacyRaid(draw, ctx) ? null : false;
      if (a.pool === undefined ? !legacyRaid(draw, ctx) : a.pool !== r.pool.length) return false;
      if (a.same !== undefined && !(Number.isSafeInteger(a.same) && a.same >= 0 && a.same <= r.pool.length)) return false;
      const rows = json(pickSplit([...r.pool], a.same ?? r.pool.length, u, PVP.list)) === json(r.rows);
      if (!rows || !fieldsDue(ctx?.act)) return rows;
      return poolHash(r.pool).then((h) => h === a.poolHash);
    },
  },
  mailBox: {
    count: (a) => (Array.isArray(a.items) ? passDrawCount(a.items) : 8),
    check: (u, a, r, extra, draw, ctx) => {
      if (['items', 'box', 'hero', 'herobox', 'mint'].filter((k) => a[k] !== undefined).length > 1) return false;
      if (Array.isArray(a.items)) {
        if (json(a.items) !== json(r.items)) return false;
        const filed = summonsLetterOk(a, r, ctx);
        if (filed === false) return false;
        const replay = replayRewards(u, a.items, r, boxTs(ctx?.entry));
        return filed === true || replay === false ? replay : null;
      }
      if (r.letter !== undefined && r.letter !== a.letter) return false;
      const filed = a.box || a.herobox || a.mint !== undefined ? mailLetterOk(a, r, ctx) : true;
      if (filed === false) return false;
      const bound = (v) => (v === true && filed !== true ? null : v);
      if (a.herobox) return bound(replayRewards(u, [{ kind: 'herobox', n: a.herobox }], r, boxTs(ctx?.entry)));
      let key;
      if (a.box) {
        const c = boxEras(ctx).map((base) => boxContents(a.box, u, base)).find((x) => r.amount === milli(x.coins));
        if (!c || r.to !== 'chest') return false;
        key = c.hero;
      } else if (a.hero) key = a.hero;
      else if (a.mint !== undefined && r.hero) {
        if (r.pityBefore === undefined) return null;
        key = summonBatch(1, normalizePity(r.pityBefore), slice(u, 0, 7), a.mint, a.top)[0].key;
      } else return r.hero ? null : false;
      if (!key) return bound(!r.hero);
      const battery = a.hero && typeof a.battery === 'boolean' ? a.battery : u[7] < BATTERY.chance;
      const replayed = !!r.hero && r.hero.key === key && r.hero.battery === battery;
      if (!a.hero || !replayed) return bound(replayed);
      return (auctionLetterOk(a, ctx) && typeof a.battery !== 'boolean') || compHeroLetterOk(a, ctx) ? true : null;
    },
    after: (u, a, r, ts) => {
      if (Array.isArray(a.items)) return rewardsAfter(u, a.items, r, ts);
      if (a.herobox) return rewardsAfter(u, [{ kind: 'herobox', n: a.herobox }], r, ts);
      if (a.mint === undefined || !r.hero || r.pityBefore === undefined) return null;
      const bars = normalizePity(r.pityBefore);
      summonBatch(1, bars, slice(u, 0, 7), a.mint, a.top);
      return bars;
    },
  },
  dragonBox: {
    count: () => 0,
    async check(u, a, r, extra, draw, ctx) {
      if (typeof r.fight !== 'string' || !r.fight || typeof r.box !== 'string' || !r.box) return false;
      const grant = ctx.entries.filter((x) => x.kind === 'box_grant' && x.redacted !== true && x.seq < ctx.entry?.seq).map(dataOf)
        .find((g) => g.fight === r.fight && Array.isArray(g.boxes) && g.boxes.some((b) => b.id === r.box));
      if (!grant || !ctx.acct) return null;
      if (grant.round !== draw.round || grant.boxes.find((b) => b.id === r.box).key !== r.key) return false;
      if (grant.mult !== undefined && (r.index ?? 1) !== grant.mult) return false;
      if (dragonBoxHeroOk(r, ctx) === false) return false;
      const uu = await deriveOutcome(draw.randomness, r.box, `${r.fight}|${ctx.acct}|${r.box}|${r.key}|${grant.rh}`);
      const paid = (c) => (r.index > 0 && r.index < 1 ? Math.round(c.coins * r.index * 100) / 100 : c.coins);
      return boxEras(ctx).some((base) => {
        const c = boxContents(r.key, uu, base);
        return paid(c) === r.coins && c.gems === r.gems && !!c.hero === !!r.hero;
      });
    },
  },
  passLevel: { count: (a) => passDrawCount(a.items), check: (u, a, r, extra, draw, ctx) => (passItemsOk(a, ctx?.act?.ts ?? ctx?.entry?.ts) ? replayRewards(u, a.items, r, boxTs(ctx?.entry)) : false), after: (u, a, r, ts) => rewardsAfter(u, a.items, r, ts) },
  arkBuy: { count: (a) => passDrawCount(a.items), check: (u, a, r, extra, draw, ctx) => kitReplay('arkBuy', u, a, r, ctx), after: (u, a, r, ts) => rewardsAfter(u, a.items, r, ts) },
  arkOpen: { count: (a) => passDrawCount(a.items), check: (u, a, r, extra, draw, ctx) => kitReplay('arkOpen', u, a, r, ctx), after: (u, a, r, ts) => rewardsAfter(u, a.items, r, ts) },
  wlPromo: { count: (a) => passDrawCount(a.items), check: (u, a, r, extra, draw, ctx) => kitReplay('wlPromo', u, a, r, ctx), after: (u, a, r, ts) => rewardsAfter(u, a.items, r, ts) },
  beginnerArk: { count: (a) => passDrawCount(a.items), check: (u, a, r, extra, draw, ctx) => kitReplay('beginnerArk', u, a, r, ctx), after: (u, a, r, ts) => rewardsAfter(u, a.items, r, ts) },
  pvpArk: { count: (a) => passDrawCount(a.items), check: (u, a, r, extra, draw, ctx) => kitReplay('pvpArk', u, a, r, ctx), after: (u, a, r, ts) => rewardsAfter(u, a.items, r, ts) },
  noviceBox: { count: (a) => passDrawCount(a.items), check: (u, a, r, extra, draw, ctx) => kitReplay('noviceBox', u, a, r, ctx), after: (u, a, r, ts) => rewardsAfter(u, a.items, r, ts) },
  descent: {
    count: () => 1,
    check: (u, a, r, extra, draw, ctx) => r.run === dataOf(ctx.entry).actionId && r.seed === descentSeed(r.run, u[0])
      && heroRankFitOk(ctx, (rarity) => !(ctx.act?.ts >= DESCENT_RANK_FROM)
        || !descentBlock({ rarity }, ctx.act.ts < DESCENT_COMMON_FROM ? DESCENT_MIN_RANK_CRY1171 : undefined)),
  },
  achievement: {
    count: (a) => passDrawCount(a.items),
    check: (u, a, r, extra, draw, ctx) => {
      if (Array.isArray(a.claims)) {
        const held = a.held === undefined ? [] : a.held;
        const released = a.released === undefined ? [] : a.released;
        if (!Array.isArray(held) || !Array.isArray(released) || !held.every(gatedPair) || !released.every(gatedPair)) return false;
        if ((!a.claims.length && !released.length) || json(r.claims) !== json(a.claims.map((c) => (Array.isArray(c) ? [c[0], c[1]] : c)))) return false;
        const owed = new Set(held.map((x) => json(x)));
        const seen = new Set();
        if (owed.size !== held.length) return false;
        let xp = 0;
        const items = [];
        for (const c of a.claims) {
          const [id, tier, value, goal] = Array.isArray(c) ? c : [];
          const l = Object.hasOwn(LADDER, id) ? LADDER[id] : null;
          if (!l || !Number.isSafeInteger(tier) || tier < 1 || tier > l.goals.length || goal !== l.goals[tier - 1] || tierOf(l, value) < tier) return false;
          if (seen.has(json([id, tier]))) return false;
          seen.add(json([id, tier]));
          xp += l.xp[tier - 1];
          if (!owed.delete(json([id, tier]))) items.push(...tierItems(tier));
        }
        if (owed.size) return false;
        for (const x of released) {
          if (seen.has(json(x))) return false;
          seen.add(json(x));
        }
        if (!released.every((x) => x[1] >= 1 && x[1] <= LADDER[x[0]].goals.length)) return false;
        const owedBefore = released.length ? releasedHeld(released, ctx) : true;
        if (owedBefore === false) return false;
        for (const [, tier] of released) items.push(...tierItems(tier));
        if (json(a.items) !== json([{ kind: 'xp', n: xp }, ...items])) return false;
        const replay = replayRewards(u, a.items, r, boxTs(ctx?.entry));
        return owedBefore === null && replay === true ? null : replay;
      }
      const l = Object.hasOwn(LADDER, a.id) ? LADDER[a.id] : null;
      if (!l || !Number.isSafeInteger(a.tier) || a.tier < 1 || a.tier > l.goals.length || r.tier !== a.tier || r.id !== a.id) return false;
      if (a.goal !== l.goals[a.tier - 1] || tierOf(l, a.value) < a.tier) return false;
      if (a.held !== undefined && (a.held !== true || !spendGated(a.id, a.tier))) return false;
      if (json(a.items) !== json([{ kind: 'xp', n: l.xp[a.tier - 1] }, ...(a.held ? [] : tierItems(a.tier))])) return false;
      return replayRewards(u, a.items, r, boxTs(ctx?.entry));
    },
    after: (u, a, r, ts) => rewardsAfter(u, a.items, r, ts),
  },
  bossPrize: {
    count: () => 0,
    async check(u, a, r, extra, draw, ctx) {
      if (ctx?.mainnet === true && r.beacons === undefined && ctx.entry?.ts >= BOSS_BEACONS_FROM) return false;
      if (r.withheld !== undefined && !withheldOk(r, ctx)) return false;
      if (r.floorCut !== undefined && (!Number.isSafeInteger(r.floorCut) || r.floorCut <= 0 || !(ctx?.entry?.ts >= WB_FLOOR_CUT_FROM))) return false;
      const ev = extra;
      if (!ev?.book || !Array.isArray(ev.seeds) || ev.since || ev.more || ev.eventId !== r.event || !ctx.acct) return null;
      const book = { rooms: ev.book.rooms, joins: ev.book.joins.map(({ void: _v, ...j }) => j) };
      const seeds = toHex(await sha256(utf8(ev.seeds.join(','))));
      if (seeds !== r.seeds || ev.seeds.at(-1) !== draw.randomness) return false;
      if (book.joins.length && book.joins.every((j) => PUBLIC_ACCT.test(j.lord)) && !/[0-9a-f]{40}/.test(json(book.joins.map((j) => [j.lord, j.hero?.id])))) {
        if (ctx.ruleNote) ctx.ruleNote.why = PUBLIC_IDS_WHY;
        return null;
      }
      const seal = toHex(await sha256(utf8(json({ v: 1, event: ev.eventId, maxHp: ev.maxHp, fund: ev.fund, rooms: book.rooms, joins: book.joins }))));
      if (seal !== r.seal) return false;
      const w = { start: ev.start, end: ev.end, boss: ev.boss };
      if (ev.hpLords !== undefined) {
        const sized = fight3(w);
        if ((!sized && ev.hpLords !== hpLordsOf(w)) || !Number.isSafeInteger(ev.hpEnd) || ev.hpEnd < ev.end || ev.hpEnd - ev.start > BOSS_HP_WINDOW_MAX
          || (!sized && ev.maxHp !== scaledHp({ start: ev.start, end: ev.hpEnd, boss: ev.boss }, ev.hpLords))
          || (book.rooms || []).length || book.joins.some((j) => j.room)) return false;
      } else if (ev.start >= CRY1054_FROM) return false;
      if (r.beacons !== undefined) {
        const bs = ev.beacons;
        if (!Array.isArray(bs) || bs.length !== ev.seeds.length) return false;
        if (toHex(await sha256(utf8(json(bs.map((b) => [b.step, b.round, b.randomness, b.signature]))))) !== r.beacons) return false;
        for (let i = 0; i < bs.length; i++) {
          const b = bs[i];
          if (b.step !== i || b.round !== drawRound(w.start + (i + 1) * WORLD_BOSS.step * 1000, ctx.info) || b.randomness !== ev.seeds[i]) return false;
          if (!(await verifyRound({ round: b.round, randomness: b.randomness, signature: b.signature }, ctx.info))) return false;
        }
      }
      const oldEntry = ev.start < WORLD_BOSS_ENTRY_PRE1011_UNTIL ? roundCot(spendBase(WORLD_BOSS_ENTRY_PRE1011))
        : ev.start < WORLD_BOSS_ENTRY_PRE1253_UNTIL ? roundCot(spendBase(WORLD_BOSS_ENTRY_PRE1253)) : null;
      const once = bookJoinsOnce(book);
      if (once === false) return false;
      const joins = oldEntry == null ? book.joins : book.joins.map((j) => (j.entry == null ? { ...j, entry: oldEntry } : j));
      const f = createFight(w, [], ev.maxHp, { book: { ...book, joins, seeds: ev.seeds } }).advance(ev.seeds.length).close();
      if (f.sized != null && (ev.maxHp !== f.max || ev.hpLords !== f.sized)) return false;
      if (r.floorCut !== undefined && !(ev.start >= WB_FLOOR_CUT_FROM)) return false;
      const plain = fightResult(w, f, ev.fund);
      const res = r.floorCut === undefined ? plain : fightResult(w, f, ev.fund, [ctx.acct]);
      const i = res.ranking.findIndex((x) => x.name === ctx.acct);
      if (i < 0) return false;
      const x = res.ranking[i];
      if (r.floorCut !== undefined && r.floorCut !== milli(plain.ranking[i].prize - x.prize)) return false;
      const held = r.withheld === 'banned';
      if (r.withheld !== undefined && (!held || r.prize !== milli(x.prize))) return false;
      const rowOk = r.place === i + 1 && r.lords === res.ranking.length && r.killed === res.killed && r.dmg === x.dmg
        && json(r.boxes) === json(x.boxes) && json(r.medals) === json(x.medals) && json(r.looks) === json(x.looks)
        && creditsExactly(ctx, held ? {} : { warBal: milli(x.prize) });
      if (!rowOk) return false;
      const own = bossJoinsOk(ctx, ev);
      return own === false ? false : own === null || once === null ? null : true;
    },
  },
  vigilPrize: {
    count: () => 0,
    async check(u, a, r, extra, draw, ctx) {
      const v = extra;
      if (!v || v.id !== r.fight || !Array.isArray(v.list) || !Number.isFinite(v.result?.rewardPool) || !ctx.acct) return null;
      if (r.boss !== v.result.boss || (v.boss !== undefined && v.boss !== v.result.boss)) return false;
      if (!BOSSES.some((b) => b.key === r.boss)) return false;
      const startAt = fightStartOf(r.fight);
      if (!(legacyOk(ctx) && r.fight < VIGIL_PINNED_DAY) && (startAt === null || v.at !== startAt || v.n !== Number.parseInt(String(r.fight).slice(11), 10))) return false;
      if (v.result.hp !== undefined && v.result.hp !== vigilHp(v.n, v.at, r.boss, prizeCount(v.list))) return false;
      if (v.list.length && v.list.every((y) => PUBLIC_ACCT.test(y?.acct)) && !/[0-9a-f]{40}/.test(json(v.list))) {
        if (ctx.ruleNote) ctx.ruleNote.why = PUBLIC_IDS_WHY;
        return null;
      }
      const seal = toHex(await sha256(utf8(json({ v: 1, id: r.fight, round: draw.round, chain: draw.chain, list: v.list }))));
      if (seal !== r.seal) return false;
      if (new Set(v.list.map((y) => y?.acct)).size !== v.list.length) return false;
      const w = await deriveOutcome(draw.randomness, vigilDrawId(r.fight), VIGIL_DRAW, v.list.length);
      const o = fightOutcome(v.list, w, { n: v.n, at: v.at, boss: r.boss, rewardPool: v.result.rewardPool });
      const x = o.rows.find((y) => y.acct === ctx.acct);
      if (!x) return false;
      if (!vigilDpsOk(v.list.find((y) => y.acct === ctx.acct), fightStartOf(r.fight))) return false;
      const start = (ctx.entries || []).find((e) => e.kind === 'vigilEntry' && e.redacted !== true && dataOf(e).stage === 'start' && dataOf(e).refs?.fight === r.fight);
      if (start) {
        const s = dataOf(start).refs;
        const row = v.list.find((y) => y.acct === ctx.acct);
        if (!row || row.entry !== s.entry || row.rarity !== s.rarity || row.key !== s.key || row.level !== s.level || row.dps !== s.dps || milli(row.paid) !== s.paid) return false;
      }
      return r.killed === o.killed && r.entry === x.entry && r.rarity === x.rarity && r.dmg === x.dmg && r.rank === x.rank && r.of === x.of
        && r.prize === milli(x.prize) && r.pool === milli(x.pool) && (r.box || '') === (x.box || '');
    },
  },
};

export function heroBoxBackOk(a, r, ctx) {
  const back = r.back === undefined ? 0 : r.back;
  if (r.unopened === undefined && back === 0) return true;
  if (!Number.isSafeInteger(r.unopened) || r.unopened < 1 || typeof back !== 'number' || !(back > 0)) return false;
  if (!Number.isSafeInteger(r.of) || r.box !== r.of) return false;
  if (!ctx?.act && !(a?.price > 0)) return null;
  if (ctx?.act && (!Number.isSafeInteger(a?.boxes) || r.unopened !== a.boxes - r.of)) return false;
  const prices = a?.price > 0 ? [a.price]
    : legacyOk(ctx) && heroBoxBeforePriceRef(ctx?.act) ? priceEras(dataOf(ctx.act)).map((e) => 10 * priced(HERO_BOX.price, e)) : [HERO_BOX.price];
  if (!prices.some((p) => back === r.unopened * p)) return false;
  return ctx?.act ? true : null;
}

export function heroBoxShareOk(r, ctx) {
  const u = r.uniforms;
  if (!Number.isSafeInteger(r.box) || r.box < 1 || !Array.isArray(u) || u.length !== 2 || u[0] !== 3 * (r.box - 1) || u[1] !== 3 * r.box) return false;
  if (!ctx?.entry) return true;
  const entries = ctx.entries || [];
  const id = dataOf(ctx.entry).actionId;
  if (r.box > 1) {
    const run = ctx.act && entries.filter((x) => x.seq >= ctx.act.seq && x.seq <= ctx.entry.seq).length === ctx.entry.seq - ctx.act.seq + 1;
    if (ctx.act && (entries.some((x) => x.seq === 1) || run)) {
      const have = new Set(entries.filter((x) => x.kind === 'heroBox' && x.seq < ctx.entry.seq && dataOf(x).actionId === id && dataOf(x).stage === 'reveal')
        .map((x) => dataOf(x).refs?.box));
      for (let b = 1; b < r.box; b++) if (!have.has(b)) return false;
    }
    const prev = entries.find((x) => x.kind === 'heroBox' && x.redacted !== true && dataOf(x).actionId === id && dataOf(x).stage === 'reveal' && dataOf(x).refs?.box === r.box - 1);
    return !prev || dataOf(prev).refs.to === r.was;
  }
  const before = heroBefore(entries, Math.min(ctx.entry.seq, ...entries.filter((x) => x.kind === 'heroBox' && dataOf(x).actionId === id).map((x) => x.seq)));
  return before === null || before === r.was;
}

const REWARD_KINDS = new Set(['wheel', 'mailBox', 'passLevel', 'arkBuy', 'arkOpen', 'wlPromo', 'beginnerArk', 'pvpArk', 'noviceBox', 'achievement']);
const heroRows = (x, d) => (REWARD_KINDS.has(x.kind) && Array.isArray(d.refs?.hero) ? d.refs.hero : []);

function heroBefore(entries, seq) {
  const back = entries.filter((x) => x.seq < seq).sort((a, b) => b.seq - a.seq);
  for (const x of back) {
    if (x.kind === 'account_reset') return 'free';
    if (x.kind === 'accountMoveIn' || x.kind === 'accountMoveOut' || x.redacted === true) return null;
    const d = dataOf(x);
    if (d.stage !== 'reveal') continue;
    if (x.kind === 'heroBox' || x.kind === 'heroRank' || x.kind === 'heroRankFree') return typeof d.refs?.to === 'string' ? d.refs.to : null;
    const rows = heroRows(x, d);
    if (rows.length) return typeof rows.at(-1)?.to === 'string' ? rows.at(-1).to : null;
  }
  return back.some((x) => x.seq === 1) ? 'free' : null;
}

const HERO_MOVES = new Set(['heroBox', 'heroRank', 'heroRankFree', ...REWARD_KINDS]);
export function heroStateBefore(entries, seq) {
  const h = heroWalk(entries, seq);
  return h?.contradicted ? null : h;
}
function heroWalk(entries, seq) {
  const back = entries.filter((x) => x.seq < seq).sort((a, b) => b.seq - a.seq);
  let rarity = null;
  let at = null;
  let pity = 0;
  let opened = 0;
  let found = false;
  let genesis = false;
  const untold = () => (found ? { rarity, pity, opened: null } : null);
  for (const x of back) {
    const d = dataOf(x);
    if (x.kind === 'account_reset') { genesis = true; break; }
    if (x.kind === 'accountMoveIn' || x.kind === 'accountMoveOut' || (x.redacted === true && HERO_MOVES.has(x.kind))
      || ((x.kind === 'heroBox' || REWARD_KINDS.has(x.kind)) && d.v !== 2)) return untold();
    if (d.stage !== 'reveal') continue;
    if (x.kind === 'heroRank' || x.kind === 'heroRankFree') {
      if (found) continue;
      const r = d.refs || {};
      if (typeof r.from !== 'string' || typeof r.to !== 'string' || !(r.up === true || (r.up === false && r.from === r.to))) return untold();
      if (at === null) rarity = at = r.to;
      if (at !== r.to) return null;
      const told = heroRankBefore(entries, x.seq);
      if (told !== null && told !== r.from) return { contradicted: true };
      at = r.from;
      continue;
    }
    const rows = x.kind === 'heroBox' ? [{ from: d.refs?.was, up: d.refs?.up, to: d.refs?.to }] : [...heroRows(x, d)].reverse();
    for (const b of rows) {
      opened++;
      if (found) continue;
      if (at === null) rarity = at = b?.to;
      if (typeof at !== 'string') return null;
      if (b?.up && b.to === at) { found = true; continue; }
      if (b?.up || b?.from !== at) return null;
      pity++;
    }
  }
  if (!genesis && !back.some((x) => x.seq === 1)) return untold();
  if (!found) {
    if (at !== null && at !== 'free') return null;
    if (rarity === null) rarity = 'free';
  }
  return { rarity, pity, opened };
}

const WIPE_KINDS = new Set(['account_reset', 'accountMoveIn', 'accountMoveOut']);
const hiddenRow = (x) => x.redacted === true && (x.data == null || x.data === 'null');
const maskedRow = (x) => !!x && x.redacted === true && x.data != null && x.data !== 'null';
const actNamesProof = (d) => d.stage === 'act' && (d.draw?.randomness !== undefined || d.draw?.signature !== undefined);
const RESET_KINDS = new Set(['account_reset']);
const DEBIT_ONLY_MASKED = new Set(['withdraw', 'withdrawEarly']);
const overdraftSets = new WeakMap();
function overdrafts(entries) {
  const had = overdraftSets.get(entries);
  if (had && had.n === entries.length) return had.set;
  const set = new Set();
  let bal = new Map();
  let told = true;
  let next = 1;
  for (const x of [...entries].sort((a, b) => a.seq - b.seq)) {
    if (x.seq !== next) break;
    next++;
    if (x.kind === 'account_reset') { bal = new Map(); told = true; continue; }
    if (!told) continue;
    if (hiddenRow(x)) { told = false; continue; }
    let delta;
    try { delta = dataOf(x).delta; } catch { told = false; continue; }
    if (delta == null) continue;
    if (!plainObj(delta)) { if (!DEBIT_ONLY_MASKED.has(x.kind)) told = false; continue; }
    const vals = Object.entries(delta);
    if (vals.some(([, v]) => typeof v !== 'number' || !Number.isFinite(v))) { if (!DEBIT_ONLY_MASKED.has(x.kind)) told = false; continue; }
    for (const [p, v] of vals) {
      if (p === 'bot') continue;
      const b = (bal.get(p) || 0) + v;
      bal.set(p, b);
      if (b < -1e-6) set.add(x.seq);
    }
  }
  overdraftSets.set(entries, { n: entries.length, set });
  return set;
}
export function pocketsOk(e, entries) {
  return !(Array.isArray(entries) && Number.isSafeInteger(e?.seq) && overdrafts(entries).has(e.seq));
}
function sinceWipe(entries, seq, kinds = WIPE_KINDS) {
  const back = entries.filter((x) => x.seq < seq).sort((a, b) => b.seq - a.seq);
  const i = back.findIndex((x) => kinds.has(x.kind));
  return i < 0 ? { span: back, wipe: null, whole: back.some((x) => x.seq === 1) } : { span: back.slice(0, i), wipe: back[i], whole: true };
}

export function trainTriesBefore(entries, seq, stat) {
  let n = 0;
  for (const x of entries.filter((y) => y.seq < seq).sort((a, b) => b.seq - a.seq)) {
    if (x.kind === 'account_reset' || x.kind === 'accountMoveOut') return n;
    if (x.kind === 'accountMoveIn') return null;
    if (hiddenRow(x)) {
      if (x.kind === 'train' || HERO_MOVES.has(x.kind)) return null;
      continue;
    }
    const d = dataOf(x);
    if (x.kind === 'train') {
      if (d.stage === 'act' && d.refs?.stat === stat) n++;
      continue;
    }
    if (d.stage !== 'reveal') continue;
    if ((x.kind === 'heroBox' || x.kind === 'heroRank' || x.kind === 'heroRankFree') && d.refs?.up === true) return n;
    if (heroRows(x, d).some((b) => b?.up === true)) return n;
  }
  return entries.some((x) => x.seq === 1) ? n : null;
}

export function joustRatingBefore(entries, seq) {
  for (const x of entries.filter((y) => y.seq < seq).sort((a, b) => b.seq - a.seq)) {
    if (x.kind === 'account_reset') return freshArena().rating;
    if (x.kind === 'accountMoveIn' || x.kind === 'accountMoveOut') return null;
    if (x.kind !== 'joust') continue;
    if (hiddenRow(x)) return null;
    const d = dataOf(x);
    if (d.stage !== 'reveal' || d.refs?.cancelled) continue;
    return Number.isSafeInteger(d.refs?.rating) ? d.refs.rating : null;
  }
  return entries.some((x) => x.seq === 1) ? freshArena().rating : null;
}

export function chestDayTwin(act, entries) {
  const day = dataOf(act).refs?.day;
  return sinceWipe(entries, act.seq).span.some((x) => x.kind === 'dailyChest' && !hiddenRow(x) && dataOf(x).stage === 'act' && dataOf(x).refs?.day === day);
}

export function loginStreakOk(day, x, entries) {
  const { span, wipe, whole } = sinceWipe(entries, x.seq);
  const utc = (t) => Math.floor(t / 864e5);
  const prev = span.find((y) => y.kind === 'login');
  if (prev) {
    const j = utc(x.ts) - utc(prev.ts);
    if (j <= 0) return false;
    if (j >= 7) return true;
    const k = hiddenRow(prev) ? undefined : dataOf(prev).refs?.day;
    if (!Number.isSafeInteger(k)) return null;
    return day - 1 === (k - 1 + j) % 7 || day - 1 <= j - 1;
  }
  if (!whole || wipe) return null;
  return day - 1 <= utc(x.ts) - utc(entries.find((y) => y.seq === 1).ts);
}

export function heroBeforeOk(hb, entries, seq) {
  const h = heroWalk(entries, seq);
  if (!h) return null;
  if (h.contradicted) return false;
  if (!hb || typeof hb !== 'object' || hb.rarity !== h.rarity || hb.pity !== h.pity) return false;
  return h.opened === null || hb.opened === h.opened;
}

export function heroRankBefore(entries, seq) {
  const back = entries.filter((x) => x.seq < seq).sort((a, b) => b.seq - a.seq);
  for (const x of back) {
    if (x.kind === 'account_reset') return 'free';
    if (x.kind === 'accountMoveIn' || x.kind === 'accountMoveOut') return null;
    if (x.redacted === true) {
      if (HERO_MOVES.has(x.kind)) return null;
      continue;
    }
    const d = dataOf(x);
    if (d.stage !== 'reveal') continue;
    if (x.kind === 'heroBox' || x.kind === 'heroRank' || x.kind === 'heroRankFree') return typeof d.refs?.to === 'string' ? d.refs.to : null;
    const rows = heroRows(x, d);
    if (rows.length) return typeof rows.at(-1)?.to === 'string' ? rows.at(-1).to : null;
  }
  return back.some((x) => x.seq === 1) ? 'free' : null;
}

export function heroHorseAt(entries, upTo) {
  const back = entries.filter(upTo).sort((a, b) => b.seq - a.seq);
  const given = new Set();
  for (const x of back) {
    if (x.kind === 'account_reset' || x.kind === 'accountMoveIn' || x.kind === 'accountMoveOut' || x.kind === 'horseRefund') return null;
    if (x.kind === 'adminAdjust' && x.redacted !== true) {
      const r = dataOf(x).refs;
      if (Array.isArray(r?.dismounted) && r.dismounted.some((m) => m?.from === 'hero')) return '';
      continue;
    }
    if (x.kind !== 'mount') continue;
    const refs = x.redacted === true ? null : dataOf(x).refs;
    if (refs?.off === 'hero') return '';
    if (typeof refs?.horse !== 'string') return null;
    if (refs.on === 'hero') return given.has(refs.horse) ? '' : horseDef(refs.rarity) ? refs.rarity : null;
    if (typeof refs.on === 'string') given.add(refs.horse);
    else if (typeof refs.off !== 'string') return null;
  }
  return back.some((x) => x.seq === 1) ? '' : null;
}

export function heroRankFromOk(act, entries) {
  const told = heroRankBefore(entries, act.seq);
  return told === null ? null : dataOf(act).refs?.rarity === told;
}

export function attRarityOk(act, entries) {
  const named = act ? dataOf(act).refs?.attRarity : undefined;
  if (named === undefined || !Array.isArray(entries)) return null;
  const told = heroRankBefore(entries, act.seq);
  return told === null ? null : named === told;
}

export function dragonBoxHeroOk(r, ctx) {
  if (r.hero === undefined) return r.mint === undefined;
  if (typeof r.hero !== 'string' || !/^h[1-9][0-9]*$/.test(r.hero) || (r.mint !== undefined && r.mint !== MINT_TIER.id)) return false;
  const at = ctx?.entry?.seq;
  if (!Array.isArray(ctx?.entries) || !Number.isSafeInteger(at)) return true;
  return !sinceWipe(ctx.entries, at).span.some((x) => x.kind === 'dragonBox' && x.redacted !== true && dataOf(x).refs?.hero === r.hero);
}

const boxKeyMaps = new WeakMap();
export async function dragonBoxKeys(entries, acct) {
  const had = boxKeyMaps.get(entries);
  if (had && had.n === entries.length && had.acct === acct) return had.map;
  const map = new Map();
  for (const x of entries) {
    if (x.kind !== 'dragonBox' || x.redacted === true) continue;
    let key = null;
    try {
      const d = dataOf(x);
      const r = d.refs || {};
      if (typeof r.hero !== 'string') continue;
      const grant = acct && typeof d.draw?.randomness === 'string'
        ? entries.filter((g) => g.kind === 'box_grant' && g.redacted !== true && g.seq < x.seq).map(dataOf)
          .find((g) => g.fight === r.fight && Array.isArray(g.boxes) && g.boxes.some((b) => b.id === r.box))
        : null;
      if (grant && grant.boxes.find((b) => b.id === r.box).key === r.key) {
        const uu = await deriveOutcome(d.draw.randomness, r.box, `${r.fight}|${acct}|${r.box}|${r.key}|${grant.rh}`);
        key = boxContents(r.key, uu).hero || null;
      }
    } catch { key = null; }
    map.set(x.seq, key);
  }
  boxKeyMaps.set(entries, { n: entries.length, acct, map });
  return map;
}

const HERO_STAT_MOVES = new Set([...HERO_MOVES, 'heroReroll']);
export function heroStatsBefore(entries, seq) {
  const stats = (rarity, atk, def) => (typeof rarity === 'string' && Number.isSafeInteger(atk) && Number.isSafeInteger(def) ? { rarity, atk, def } : null);
  const fresh = () => ({ rarity: 'free', ...rollStats('free', () => 0.5) });
  for (const x of entries.filter((y) => y.seq < seq).sort((a, b) => b.seq - a.seq)) {
    if (x.kind === 'account_reset') return fresh();
    if (x.kind === 'accountMoveIn' || x.kind === 'accountMoveOut') return null;
    if (x.redacted === true) {
      if (HERO_STAT_MOVES.has(x.kind)) return null;
      continue;
    }
    const d = dataOf(x);
    if (d.stage !== 'reveal') continue;
    const r = d.refs || {};
    if (x.kind === 'heroReroll') return stats(r.rarity, r.atk?.to, r.def?.to);
    if (x.kind === 'heroRank' || x.kind === 'heroRankFree') {
      if (r.up === false) continue;
      return r.up === true ? stats(r.to, r.atk, r.def) : null;
    }
    if (x.kind === 'heroBox' || REWARD_KINDS.has(x.kind)) {
      if (d.v !== 2) return null;
      if (x.kind === 'heroBox') {
        if (r.up === false) continue;
        return r.up === true ? stats(r.to, r.stats?.atk, r.stats?.def) : null;
      }
      if (heroRows(x, d).some((b) => b?.up !== false)) return null;
    }
  }
  return entries.some((x) => x.seq === 1) ? fresh() : null;
}

export function heroRerollFromOk(act, entries) {
  const r = dataOf(act).refs || {};
  const rank = heroRankBefore(entries, act.seq);
  if (rank !== null && r.rarity !== rank) return false;
  const h = heroStatsBefore(entries, act.seq);
  if (!h) return null;
  return r.rarity === h.rarity && r.atk === h.atk && r.def === h.def;
}

export function boxPityOk(rev, r, entries) {
  const need = HERO_BOX.ranks?.[r.was]?.pity;
  if (!Number.isSafeInteger(need) || !Number.isSafeInteger(r.box) || r.box < 1) return false;
  const id = dataOf(rev).actionId;
  const batch = entries.filter((x) => x.kind === 'heroBox' && dataOf(x).actionId === id && dataOf(x).stage === 'reveal').map((x) => dataOf(x).refs || {});
  const ups = batch.filter((b) => b.box < r.box && b.up && b.to === r.was).map((b) => b.box);
  if (ups.length) return r.box - Math.max(...ups) >= need;
  let count = r.box;
  if (count >= need) return true;
  const first = Math.min(rev.seq, ...entries.filter((x) => x.kind === 'heroBox' && dataOf(x).actionId === id).map((x) => x.seq));
  const before = entries.filter((y) => y.seq < first).sort((a, b) => b.seq - a.seq);
  for (const x of before) {
    const d = dataOf(x);
    if (x.kind === 'account_reset' || x.kind === 'accountMoveIn' || x.kind === 'accountMoveOut' || (x.kind !== 'create' && d.v !== 2)) return null;
    if (d.stage !== 'reveal') continue;
    const rows = x.kind === 'heroBox' ? [{ from: d.refs?.was, up: d.refs?.up, to: d.refs?.to }] : [...heroRows(x, d)].reverse();
    for (const b of rows) {
      if (b?.up && b.to === r.was) return count >= need;
      if (b?.up || b?.from !== r.was) return null;
      if (++count >= need) return true;
    }
  }
  if (before.some((x) => x.seq === 1)) return r.was === 'free' && count >= need;
  return null;
}

export function passItemsOk(a, ts) {
  if (Array.isArray(a?.claims) && new Set(a.claims.map(json)).size !== a.claims.length) return false;
  const claims = Array.isArray(a?.claims) ? a.claims.map((c) => (Array.isArray(c) ? [c[1], c[2], c[0]] : [])) : [[a?.level, a?.track, a?.season ?? 1]];
  const old = beforeJoustCut(ts);
  const oldTicket = beforeTicketCut(ts);
  const want = [];
  for (const [level, track, season] of claims) {
    const items = Number.isSafeInteger(level) && Number.isSafeInteger(season) && season >= 1 && (track === 'free' || track === 'paid') ? rewardOf(level, track, season) : null;
    if (!items) return false;
    const was = season === 1 && track === 'paid' ? (old && PASS_S1_BEFORE_CRY1260[level]) || (oldTicket && PASS_S1_BEFORE_CRY1359[level]) || null : null;
    want.push(...items.map((w, j) => ({ w, was: was && was.length === items.length ? was[j] : null })));
  }
  const got = a?.items;
  if (!Array.isArray(got) || got.length !== want.length) return false;
  return want.every(({ w, was }, i) => json(got[i]) === json(w) || (was && json(got[i]) === json(was))
    || (w.kind === 'boat' && tenthPrices(EXPEDITION.boats[w.tier]?.price || 0, ts).some((p) => json(got[i]) === json({ kind: 'chest', n: (w.n || 1) * p }))));
}

const PASS_SEASON_SLACK_MS = 60e3;

function passClaimKeys(x) {
  const r = dataOf(x).refs || {};
  if (Array.isArray(r.claims)) {
    if (!r.claims.every((c) => Array.isArray(c) && Number.isSafeInteger(c[0]))) return null;
    return r.claims.map(([season, level, track]) => ({ level, track, season, sure: true }));
  }
  if (!Number.isFinite(x.ts) || r.level === undefined) return null;
  const season = seasonOf(x.ts);
  return [{ level: r.level, track: r.track, season, sure: seasonOf(x.ts - PASS_SEASON_SLACK_MS) === season && seasonOf(x.ts + PASS_SEASON_SLACK_MS) === season }];
}

export const PASS_SEASON2_FROM = Date.UTC(2026, 11, 15);

export function passSeasonOk(act) {
  const r = dataOf(act).refs || {};
  if (!Number.isFinite(act.ts)) return true;
  const lo = seasonOf(act.ts - PASS_SEASON_SLACK_MS);
  const hi = seasonOf(act.ts + PASS_SEASON_SLACK_MS);
  if (Array.isArray(r.claims)) return r.claims.every((c) => !Array.isArray(c) || !Number.isSafeInteger(c[0]) || c[0] <= hi);
  if (r.season === undefined) return true;
  return Number.isSafeInteger(r.season) && r.season >= lo && r.season <= hi;
}

export function passClaimOnce(act, entries) {
  const mine = passClaimKeys(act);
  if (!mine) return null;
  let unsure = false;
  let reverted = false;
  for (const x of entries.filter((y) => y.seq < act.seq).sort((a, b) => b.seq - a.seq)) {
    if (x.kind === 'account_reset') return unsure ? null : true;
    if (x.kind === 'passRevert') { reverted = true; continue; }
    if (x.kind !== 'passLevel') continue;
    if (x.redacted === true) { unsure = true; continue; }
    if (dataOf(x).stage !== 'act') continue;
    const keys = passClaimKeys(x);
    if (!keys) { unsure = true; continue; }
    for (const k of keys) {
      if (reverted && k.track === 'paid') continue;
      const twin = mine.find((m) => m.level === k.level && m.track === k.track && Math.abs(m.season - k.season) <= (m.sure && k.sure ? 0 : 1));
      if (twin && twin.sure && k.sure) return false;
      if (twin) unsure = true;
    }
  }
  return entries.some((y) => y.seq === 1) && !unsure ? true : null;
}

const ARK_PASS_UNTIL = Date.UTC(2026, 10, 18);

export function passOwnedOk(act, entries) {
  const keys = passClaimKeys(act);
  if (!keys) return null;
  const paid = keys.filter((k) => k.track === 'paid');
  if (!paid.length) return true;
  const before = entries.filter((y) => y.seq < act.seq).sort((a, b) => b.seq - a.seq);
  const reset = before.findIndex((x) => x.kind === 'account_reset');
  const run = reset < 0 ? before : before.slice(0, reset);
  const bounded = reset >= 0 || entries.some((y) => y.seq === 1);
  const tsSeason = (x) => (Number.isFinite(x.ts) ? { season: seasonOf(x.ts), sure: seasonOf(x.ts - PASS_SEASON_SLACK_MS) === seasonOf(x.ts + PASS_SEASON_SLACK_MS) } : null);
  let out = true;
  for (const k of paid) {
    let grantUnsure = false;
    let revokeUnsure = false;
    let answer;
    for (const x of run) {
      if (x.kind === 'devGrant' || ((x.kind === 'arkOpen' || x.kind === 'arkBuy') && !(x.ts >= ARK_PASS_UNTIL))) { grantUnsure = true; continue; }
      if (x.kind !== 'passBuy' && x.kind !== 'passRevert') continue;
      const stage = x.data == null ? undefined : dataOf(x).stage;
      if (x.kind === 'passBuy' && stage !== undefined && stage !== 'act') continue;
      const s = tsSeason(x);
      const near = !s || Math.abs(s.season - k.season) <= 1;
      const exact = s && s.sure && k.sure && s.season === k.season;
      if (x.kind === 'passBuy') {
        if (exact) { answer = revokeUnsure ? null : true; break; }
        if (near && !(s?.sure && k.sure)) grantUnsure = true;
      } else {
        if (exact) { answer = grantUnsure ? null : false; break; }
        if (near && !(s?.sure && k.sure)) revokeUnsure = true;
      }
    }
    if (answer === undefined) answer = !bounded || grantUnsure ? null : false;
    if (answer === false) return false;
    if (answer === null) out = null;
  }
  return out;
}

const PASS_WAR_FROM = Date.UTC(2026, 10, 22);

export function passCreditOk(act) {
  const d = dataOf(act);
  const coins = (Array.isArray(d.refs?.items) ? d.refs.items : []).reduce((t, it) => t + (it?.kind === 'chest' ? milli(Number(it.n) || 0) : 0), 0);
  const ctx = { entry: act };
  if (creditsExactly(ctx, coins ? { warBal: coins } : {})) return true;
  return Number.isFinite(act.ts) && act.ts < PASS_WAR_FROM && creditsExactly(ctx, coins ? { chest: coins } : {});
}

export function descentMinClearAt(waves) {
  let t = 0;
  for (let f = 1; f <= waves; f++) {
    const n = isBossFloor(f) ? new Set(STAGES[stageOf(f) - 1].mobs).size : waveSize(f);
    t += DESCENT.firstSpawn + (n - 1) * DESCENT.spawnGap + (f > 1 ? DESCENT.clearTicks : 0);
  }
  return t;
}

export function descentFinishOk(r) {
  const { waves, ticks } = r || {};
  const at = r?.clearAt === undefined ? ticks : r.clearAt;
  if (![waves, ticks, at].every(Number.isSafeInteger) || waves < 0 || waves > DESCENT.floors || at < 0 || ticks < at) return false;
  return waves === 0 ? r?.clearAt === undefined || at === 0 : at >= descentMinClearAt(waves);
}

export function vigilDpsOk(row, at = 0, tiers = VIGIL_GEAR_TIERS) {
  const key = row?.key;
  if (typeof key !== 'string' || !Object.hasOwn(HEROES, key) || !Number.isFinite(row.dps) || !(row.dps > 0)) return false;
  const best = at >= VIGIL_GEAR_FROM ? vigilGearMax(tiers) : null;
  const top = Math.round(champDps(geared(combatStats({ key, level: LEVEL_MAX[HEROES[key].rarity] }), best), skillMods(key).slayer) * 1000) / 1000;
  return row.dps <= top;
}

function replayRewards(u, items, r, ts) {
  const got = rollRewards(u, items, r, ts);
  if (!got) return got;
  return json(got.heroes) === json((r.heroes || []).map((h) => [h[1], h[2]])) && json(got.boxes) === json((r.hero || []).map(boxRoll));
}

function boxRoll(b) {
  if (!plainObj(b) || b.up !== true || !Number.isSafeInteger(b.scrollsBack) || b.scrollsBack <= 0) return b;
  const { scrollsBack, ...rest } = b;
  return rest;
}

function rollRewards(u, items, r, ts) {
  if (r.pityBefore === undefined || !Array.isArray(items)) return null;
  const next = slice(u);
  const bars = normalizePity(r.pityBefore);
  const heroes = [];
  const boxes = [];
  let hero = r.heroBefore ? { ...r.heroBefore } : null;
  const summon = (n, floor, top) => { for (const x of summonBatch(n, bars, next, floor, top)) heroes.push([x.key, next() < BATTERY.chance]); };
  for (const it of items) {
    if (it.kind === 'summon') summon(it.n || 1, it.floor, it.top);
    if (it.kind !== 'herobox') continue;
    if (!hero) return false;
    for (let k = 0; k < (it.n || 1); k++) {
      hero = { ...hero };
      if (boxToMerc(it, hero.rarity)) { summon(1, it.merc, it.merc); continue; }
      if (!canOpenBox(hero)) { summon(1, it.rarity === 'mythic' ? 'mythic' : undefined); continue; }
      const b = openBox(hero, next, it.rarity || null, boxTs({ ts }));
      boxes.push({ rolled: b.rolled, from: b.from, to: b.to, up: b.up });
    }
  }
  return { heroes, boxes, bars };
}

const rewardsAfter = (u, items, r, ts) => rollRewards(u, items, r, ts)?.bars ?? null;

function boxTs(e) {
  const ts = Number(e?.ts);
  return Number.isFinite(ts) ? ts : 0;
}

function kitReplay(kind, u, a, r, ctx) {
  if (kind === 'beginnerArk' && a?.tier !== undefined && !Number.isInteger(a.tier)) return false;
  const era = kitItemsOk(kind, a?.tier, a?.items, (ctx?.act || ctx?.entry)?.ts);
  if (era === false) return false;
  const replay = replayRewards(u, a.items, r, boxTs(ctx?.entry));
  return era === true || replay === false ? replay : null;
}

export function auctionLetterOk(a, ctx) {
  const m = /^auction:([^:]+):(\d+)$/.exec(typeof a?.letter === 'string' ? a.letter : '');
  const before = (ctx?.act || ctx?.entry)?.seq;
  if (!m || m[1] !== a.hero || !Array.isArray(ctx?.entries) || !Number.isSafeInteger(before)) return false;
  return ctx.entries.some((x) => {
    if (x.kind !== 'auctionMint' || x.redacted === true || !(x.seq < before)) return false;
    const d = dataOf(x);
    return d.stage === 'act' && d.refs?.letter === a.letter && d.refs.hero === a.hero && d.refs.level === a.level;
  });
}

export function compHeroLetterOk(a, ctx) {
  const before = (ctx?.act || ctx?.entry)?.seq;
  if (typeof a?.letter !== 'string' || a.from !== 'comp' || typeof a.battery !== 'boolean' || !Array.isArray(ctx?.entries) || !Number.isSafeInteger(before)) return false;
  const reset = Math.max(0, ...ctx.entries.filter((x) => x.kind === 'account_reset' && x.seq < before).map((x) => x.seq));
  return ctx.entries.some((x) => {
    if (x.kind !== 'mail' || x.redacted === true || !(x.seq > reset && x.seq < before)) return false;
    const { stage, refs: f } = dataOf(x);
    return stage === 'deliver' && f?.letter === a.letter && f.from === 'comp' && f.hero === a.hero && f.level === a.level && f.battery === a.battery;
  });
}

export function summonsLetterOk(a, r, ctx) {
  const at = (ctx?.act || ctx?.entry)?.seq;
  if (typeof a?.letter !== 'string' || !a.letter || (r?.letter !== undefined && r.letter !== a.letter)) return false;
  if (!Array.isArray(ctx?.entries) || !Number.isSafeInteger(at)) return null;
  const back = ctx.entries.filter((x) => x.seq < at).sort((x, y) => y.seq - x.seq);
  const i = back.findIndex((x) => x.kind === 'account_reset');
  const span = i < 0 ? back : back.slice(0, i);
  const lo = i < 0 ? 1 : back[i].seq;
  let unsure = (i < 0 && !back.some((x) => x.seq === 1)) || new Set(back.filter((x) => x.seq >= lo).map((x) => x.seq)).size !== at - lo;
  for (const x of span) {
    if (x.kind !== 'mail') continue;
    if (x.redacted === true || showsMaskText(dataOf(x))) { unsure = true; continue; }
    const d = dataOf(x);
    const f = d.refs || {};
    if (d.stage !== 'deliver' || f.letter !== a.letter) continue;
    return f.from === 'comp' && json(f.summons) === json(a.items) && (f.lock ?? null) === (r?.lock ?? null);
  }
  return unsure ? null : false;
}

const LETTER_SOURCE_KINDS = new Set(['mail', 'inviteMilestone', 'bossPrize', 'vigilPrize', 'ranking', 'migrate', 'auctionMint', 'lotteryDraw']);

function filedLetter(x, id) {
  const d = dataOf(x);
  const f = d.refs || {};
  const listed = Array.isArray(f.letters) && f.letters.includes(id);
  let m;
  switch (x.kind) {
    case 'mail':
      return d.stage === 'deliver' && f.letter === id ? {
        from: f.from, box: f.box, herobox: f.herobox, mint: f.mint, top: f.top, hero: f.hero, summons: f.summons,
        coin: { amount: f.amount, to: f.to, train: f.train, heroRoll: f.heroRoll },
      } : null;
    case 'inviteMilestone':
      return listed && (m = /^milestone:(\d+):(\d+)$/.exec(id)) && Number(m[1]) === f.need ? { from: 'milestone', box: f.boxes?.[Number(m[2])] } : null;
    case 'bossPrize':
      return listed && (m = /^wb:(.+):(\d+)$/.exec(id)) && m[1] === f.event ? { from: 'worldboss', box: f.boxes?.[Number(m[2])] } : null;
    case 'vigilPrize':
      return listed ? { from: 'vigil', box: id.endsWith(':box') ? f.box || undefined : undefined } : null;
    case 'ranking':
      return f.letter === id ? { from: 'monthly', mint: f.prize, loose: true } : null;
    case 'migrate':
      if ((m = /^mgx(\d+):/.exec(id)) && `mgx${m[1]}:${d.actionId}`.slice(0, 64) === id && Number(m[1]) < f.boxes) return { from: 'migrate', herobox: 1 };
      return `mgb:${d.actionId}`.slice(0, 64) === id && f.bonus > 0 ? { from: 'migrate' } : null;
    case 'auctionMint':
      return d.stage === 'act' && f.letter === id ? { from: 'auction', hero: f.hero } : null;
    case 'lotteryDraw':
      return f.letter === id ? { from: 'lottery' } : null;
    default:
      return null;
  }
}

export function mailLetterOk(a, r, ctx) {
  const at = (ctx?.act || ctx?.entry)?.seq;
  if (typeof a?.letter !== 'string' || !a.letter || (r?.letter !== undefined && r.letter !== a.letter)) return false;
  if (!Array.isArray(ctx?.entries) || !Number.isSafeInteger(at)) return null;
  const back = ctx.entries.filter((x) => x.seq < at).sort((x, y) => y.seq - x.seq);
  const i = back.findIndex((x) => x.kind === 'account_reset');
  const span = i < 0 ? back : back.slice(0, i);
  const lo = i < 0 ? 1 : back[i].seq;
  let unsure = (i < 0 && !back.some((x) => x.seq === 1)) || new Set(back.filter((x) => x.seq >= lo).map((x) => x.seq)).size !== at - lo;
  for (const x of span) {
    if (x.redacted === true && (x.data == null || x.data === 'null')) { unsure = true; continue; }
    if (!LETTER_SOURCE_KINDS.has(x.kind)) continue;
    let c;
    try {
      if (x.redacted === true || showsMaskText(dataOf(x))) { unsure = true; continue; }
      c = filedLetter(x, a.letter);
    } catch { unsure = true; continue; }
    if (!c) continue;
    if ((a.from !== undefined && a.from !== c.from) || c.summons !== undefined) return false;
    if (['box', 'herobox', 'hero'].some((k) => (c[k] ?? null) !== (a[k] ?? null))) return false;
    if ((c.mint ?? null) !== (a.mint ?? null)) return c.loose && c.mint !== undefined && a.mint !== undefined ? null : false;
    const top = c.top ?? (c.from === 'comp' && a.letter === 'comp:cry818' ? 'legendary' : undefined);
    if (a.top !== undefined && top === undefined) return null;
    return (a.top ?? null) === (top ?? null);
  }
  return unsure ? null : false;
}

export function mailOpenWhy(e, entries) {
  const d = dataOf(e);
  const r = d.refs || {};
  if (typeof r.letter !== 'string' || !r.letter || !Array.isArray(entries)) return 'untold';
  const back = entries.filter((x) => x.seq < e.seq).sort((x, y) => y.seq - x.seq);
  const i = back.findIndex((x) => x.kind === 'account_reset');
  for (const x of i < 0 ? back : back.slice(0, i)) {
    if (x.redacted === true && (x.data == null || x.data === 'null')) return 'untold';
    if (!LETTER_SOURCE_KINDS.has(x.kind)) continue;
    if (x.redacted === true || showsMaskText(dataOf(x))) return 'untold';
    let c;
    try { c = filedLetter(x, r.letter); } catch { return 'untold'; }
    if (!c) continue;
    if (!c.coin) return 'untold';
    const k = c.coin;
    if (!Number.isSafeInteger(k.amount) || k.amount < 0 || typeof k.to !== 'string') return 'untold';
    if (r.from !== c.from || (r.train ?? null) !== (k.train ?? null) || (r.heroRoll ?? null) !== (k.heroRoll ?? null)) return 'rule';
    return movesExactly(d, k.amount ? { [k.to]: k.amount } : {}) ? null : 'amount';
  }
  return 'untold';
}

const milli = (coins) => Math.round(coins * 1000);

const schoolRowsShapeOk = (rows) => rows === undefined || (Array.isArray(rows) && rows.length > 0
  && rows.every((x) => x && ['earned', 'war', 'student', 'owner'].every((k) => Number.isSafeInteger(x[k]) && x[k] >= 0) && x.war + x.student + x.owner === x.earned));

const schoolCutOk = (r) => {
  const c = r.schoolCut;
  if (c === undefined) return true;
  if (!c || typeof c !== 'object') return false;
  if (r.roiPct !== undefined && c.roiPct !== r.roiPct) return false;
  const student = schoolSum(r.school, 'student');
  return roiBoundsOk({ ...c, earned: student }) && roiCutOk({ ...c, earned: student, war: 0 });
};

const huntPaidOk = (r, ctx) => roiBoundsOk(r) && r.chest >= 0 && r.war >= 0 && schoolRowsShapeOk(r.school) && schoolCutOk(r)
  && creditsExactly(ctx, { chest: r.chest + schoolSum(r.school, 'student') - (r.schoolCut?.roiCut || 0), war: r.war + schoolSum(r.school, 'war'), warBal: (r.roiVault || 0) + (r.schoolCut?.roiVault || 0) });

const creditsExactly = (ctx, want) => {
  const delta = ctx?.entry ? dataOf(ctx.entry).delta || {} : {};
  return [...new Set([...Object.keys(delta), ...Object.keys(want)])].every((k) => (delta[k] || 0) === (want[k] || 0));
};

const PAID = {
  hunt: (a, r, ctx) => huntPaidOk(r, ctx),
  away: (a, r, ctx) => huntPaidOk(r, ctx),
  joust: (a, r, ctx) => creditsExactly(ctx, r.cancelled ? {} : { chest: r.pay || 0 }),
  duel: (a, r, ctx) => {
    if (r.cancelled) return creditsExactly(ctx, {});
    if (r.withheld !== undefined) {
      return withheldOk(r, ctx) && !r.draw && r.won === true && creditsExactly(ctx, {});
    }
    if (!r.draw) return creditsExactly(ctx, { chest: r.pay || 0 });
    const back = r.refund || 0;
    if (!back) return creditsExactly(ctx, {});
    if (r.to === 'bot') return creditsExactly(ctx, { bot: back });
    if (r.order) return r.order.amount === back && creditsExactly(ctx, { chest: back });
    if (r.to === 'chest') {
      const lots = Array.isArray(r.lots) ? r.lots : [];
      if (!lots.every((x) => Array.isArray(x) && Number.isFinite(x[1]) && x[1] > 0) || lots.reduce((t, x) => t + x[1], 0) > back) return false;
      return creditsExactly(ctx, { chest: back });
    }
    return false;
  },
  mailBox: (a, r, ctx) => creditsExactly(ctx, a.box ? { chest: r.amount } : {}),
  wlPromo: (a, r, ctx) => creditsExactly(ctx, {}),
  heroReroll: (a, r, ctx) => creditsExactly(ctx, {}),
  heroRank: (a, r, ctx) => creditsExactly(ctx, {}),
  heroRankFree: (a, r, ctx) => creditsExactly(ctx, {}),
  gearFusion: (a, r, ctx) => creditsExactly(ctx, {}),
  horseRace: (a, r, ctx) => creditsExactly(ctx, r.cancelled ? {} : { chest: r.pay || 0 }),
  cup: (a, r, ctx) => creditsExactly(ctx, { chest: r.pay || 0 }),
  horseBet: (a, r, ctx) => creditsExactly(ctx, { chest: r.pay || 0 }),
  cupWeek: (a, r, ctx) => creditsExactly(ctx, { chest: r.pay || 0 }),
  seaHunt: (a, r, ctx) => creditsExactly(ctx, {}),
  dragonBox: (a, r, ctx) => creditsExactly(ctx, { bot: milli(r.coins || 0) }) || creditsExactly(ctx, { chest: milli(r.coins || 0) }),
  heroBox: (a, r, ctx) => {
    const delta = dataOf(ctx.entry).delta || {};
    const paidFrom = Object.entries(dataOf(ctx.act || {}).delta || {}).filter(([, v]) => v < 0).map(([k]) => k);
    const ok = paidFrom.length ? paidFrom : ['bot', 'chest'];
    return Object.entries(delta).every(([k, v]) => !v || ok.includes(k));
  },
  pvpRaid: (a, r, ctx) => creditsExactly(ctx, r.pay !== undefined ? { chest: r.paid, warBal: r.roiVault || 0 } : {}),
  pvpDefense: (a, r, ctx) => creditsExactly(ctx, {
    war: -((r.take || 0) + (r.ret || 0)), ...(r.pay !== undefined ? { chest: r.paid, warBal: r.roiVault || 0 } : {}),
  }),
  bossPrize: (a, r, ctx) => (r.withheld !== undefined ? withheldOk(r, ctx) && creditsExactly(ctx, {}) : null),
};

const PAID_FIELDS = {
  hunt: HUNT_CREDITS, away: HUNT_CREDITS, joust: ['pay'], duel: ['pay', 'refund'], mailBox: ['amount'], horseRace: ['pay'], cup: ['pay'],
  horseBet: ['pay'], cupWeek: ['pay'], pvpRaid: ['paid', 'roiVault'], pvpDefense: ['take', 'ret', 'paid', 'roiVault'],
};
const PAID_COINS = { dragonBox: ['coins'], heroBox: ['refund', 'back'] };
const paidTyped = (kind, r) => (!Object.hasOwn(PAID_FIELDS, kind) || creditsWhole(r, PAID_FIELDS[kind]))
  && (!Object.hasOwn(PAID_COINS, kind) || PAID_COINS[kind].every((k) => r[k] === undefined || (Number.isFinite(r[k]) && r[k] >= 0)));

export const paidOk = (kind, a, r, ctx) => (typesDue(ctx?.entry?.ts) && !paidTyped(kind, r) ? false
  : Object.hasOwn(PAID, kind) ? PAID[kind](a, r, ctx) : creditsExactly(ctx, {}));

const priced = (catalog, d) => {
  if (d.index !== undefined && !(Number.isFinite(d.index?.charge) && d.index.charge > 0 && d.index.charge <= 1)) return NaN;
  const base = d.atFactor1 && PRICE_FACTOR !== 1 ? Math.round(catalog / PRICE_FACTOR) : catalog;
  return d.index?.charge > 0 && d.index.charge !== 1 ? roundCot(base * d.index.charge) : base;
};

export const FIXED_PRICES_FROM = Date.UTC(2026, 10, 16);

export const HERO_BOX_PRICE_REF_FROM = Date.UTC(2026, 10, 14, 7, 28, 40);

function heroBoxBeforePriceRef(act) {
  const round = dataOf(act || {}).draw?.round;
  return Number.isFinite(act?.ts) && act.ts < HERO_BOX_PRICE_REF_FROM && Number.isSafeInteger(round) && roundTime(round, QUICKNET) < HERO_BOX_PRICE_REF_FROM + 60e3;
}

export const JOUST_ENTRY_PRE911_UNTIL = Date.UTC(2026, 10, 30, 0, 19);
const JOUST_ENTRY_PRE911 = 50;

export const GEAR_FUSION_PRE1448_UNTIL = Date.UTC(2026, 11, 18, 12, 0);
export const ARK_REBASE_FROM = Date.UTC(2026, 11, 17, 15, 0);
const GEAR_FUSION_PRE1448 = Object.freeze({ common: 50, uncommon: 100, rare: 200, epic: 400 });

export const DUEL_SPLIT_PRE957_UNTIL = Date.UTC(2026, 11, 1, 12, 0);

export const JOUST_VOUCHER_CUT = Date.UTC(2026, 11, 13, 0, 0);

export const JOUST_AUTO_FROM = Date.UTC(2026, 11, 15, 0, 0);

const joustRedeemOk = (a) => plainObj(a.redeem) && a.redeem.kind === 'joust' && Number.isSafeInteger(a.redeem.before) && a.redeem.before >= 1
  && a.redeem.after === 0 && a.redeem.potions === a.redeem.before * JOUST_VOUCHER_POTIONS
  && a.team === undefined && a.auto === undefined && a.match === undefined && a.squad === undefined && a.free === undefined;

const PID_FORMAT = /^[a-z2-7]{32}$/;

export async function dayTiesOk(last, { info = QUICKNET, board = JOUST_DAY_BOARD } = {}) {
  const d = last?.draw;
  if (!plainObj(last) || !Number.isSafeInteger(last.day) || !plainObj(d) || !Array.isArray(d.ties) || !Array.isArray(last.rows)) return false;
  if (d.round !== tieRound(last.day, info) || !(await verifyRound({ round: d.round, randomness: d.randomness, signature: d.signature }, info))) return false;
  const groups = new Map();
  for (const g of d.ties) {
    if (!plainObj(g) || !Number.isSafeInteger(g.score) || groups.has(g.score) || !Number.isSafeInteger(g.n) || g.n < 2
      || typeof g.hash !== 'string' || !/^[0-9a-f]{64}$/.test(g.hash) || !Array.isArray(g.pids) || g.pids.length < 1 || g.pids.length > g.n
      || new Set(g.pids).size !== g.pids.length || !g.pids.every((p) => typeof p === 'string' && PID_FORMAT.test(p))) return false;
    const keys = await Promise.all(g.pids.map((p) => tieKey(d.randomness, board, last.day, p)));
    if (keys.some((k, i) => i > 0 && keys[i - 1] >= k)) return false;
    groups.set(g.score, g.pids);
  }
  let prev = Infinity;
  const at = new Map();
  for (const r of last.rows) {
    if (!plainObj(r) || !Number.isSafeInteger(r.pts) || r.pts > prev) return false;
    prev = r.pts;
    const g = groups.get(r.pts);
    if (!g) { if (last.rows.filter((x) => x?.pts === r.pts).length > 1) return false; continue; }
    const i = g.indexOf(r.pid);
    if (i < 0 || i <= (at.get(r.pts) ?? -1)) return false;
    at.set(r.pts, i);
  }
  return true;
}

const sortedJson = (v) => (Array.isArray(v) ? `[${v.map(sortedJson).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${sortedJson(v[k])}`).join(',')}}`
    : JSON.stringify(v ?? null));

export async function dayCloseOk(rec, { info = QUICKNET, board = JOUST_DAY_BOARD } = {}) {
  const s = rec?.sealed;
  if (!plainObj(rec) || !Number.isSafeInteger(rec.day) || typeof rec.hash !== 'string' || !/^[0-9a-f]{64}$/.test(rec.hash)) return false;
  if (!plainObj(s) || s.board !== board || s.period !== String(rec.day) || !Array.isArray(s.rows)) return false;
  if (s.gateBefore !== joustDayEnd(rec.day) || roundTime(tieRound(rec.day, info), info) <= s.gateBefore) return false;
  if (!s.rows.every((r, i) => plainObj(r) && r.place === i + 1 && !('acct' in r) && typeof r.pid === 'string' && PID_FORMAT.test(r.pid))) return false;
  if (toHex(await sha256(utf8(sortedJson(s)))) !== rec.hash) return false;
  return dayTiesOk({ day: rec.day, draw: s.draw, rows: s.rows.map((r) => ({ pid: r.pid, pts: r.score })) }, { info, board });
}

const beforeJoustCut = (ts) => !(Number.isFinite(ts) && ts >= JOUST_VOUCHER_CUT);

const PASS_S1_BEFORE_CRY1260 = Object.freeze({ 4: [{ kind: 'joust', n: 30 }], 16: [{ kind: 'joust', n: 40 }] });

export const FREE_TICKET_CUT = Date.UTC(2026, 11, 16, 0, 0);

const beforeTicketCut = (ts) => !(Number.isFinite(ts) && ts >= FREE_TICKET_CUT);

const PASS_S1_BEFORE_CRY1359 = Object.freeze({ 2: [{ kind: 'ticket', n: 30 }], 12: [{ kind: 'ticket', n: 40 }], 21: [{ kind: 'ticket', n: 50 }] });

export const RAID_PRICE_FROM = Date.UTC(2026, 11, 2, 12, 0);

export const GEAR_UPGRADE_FROM = Date.UTC(2026, 11, 3, 20, 0);
export { GEAR_UPGRADE_PAID_FROM };
export { GEAR_WEAR_FROM };
const gearRepairRefsOk = (a) => Array.isArray(a.pieces) && a.pieces.length >= 1 && a.pieces.length <= GEAR_REPAIR.maxPick
  && a.pieces.every((p) => p && isId(p.piece) && SLOTS.includes(p.slot) && Object.hasOwn(GEAR_REPAIR.cost, p.rarity)
    && (p.forge === undefined || (Number.isSafeInteger(p.forge) && p.forge >= 1 && p.forge <= GEAR_UPGRADE.max))
    && Number.isSafeInteger(p.left) && p.left >= 0 && p.left * 100 <= GEAR_LIFE_MS * GEAR_REPAIR.atPct)
  && new Set(a.pieces.map((p) => p.piece)).size === a.pieces.length;
const gearUpgradeEra = (act) => !(Number.isFinite(act?.ts) && act.ts < GEAR_UPGRADE_FROM);
export const HORSE_FUSION_FROM = Date.UTC(2026, 11, 9, 21, 0);
const horseFusionRefsOk = (a) => Array.isArray(a.horsesIn) && a.horsesIn.length === HORSE_FUSION.count
  && a.horsesIn.every((x) => typeof x === 'string' && x.length > 0) && new Set(a.horsesIn).size === a.horsesIn.length
  && typeof a.horse === 'string' && a.horse.length > 0 && !a.horsesIn.includes(a.horse) && a.rarity === HORSE_FUSION.to;
export const CASTLE_MERGE_FROM = Date.UTC(2026, 11, 13, 13, 0);
const castleMergeRefsOk = (a) => Array.isArray(a.merged) && a.merged.length === CASTLE_MERGE.from.length
  && a.merged.every((x, i) => x === CASTLE_MERGE.from[i]) && a.tier === CASTLE_MERGE.to;

const HORSE_GRANT_KINDS = new Set(['arkOpen', 'pvpArk', 'noviceBox', 'auctionMint', 'beginnerArk']);
function horsesGiven(x, d, r, listings) {
  const items = (Array.isArray(r.items) ? r.items : []).filter((it) => it?.kind === 'horse');
  const byItems = (ids) => ids.map((id, i) => [id, ids.length === items.length ? items[i]?.rarity : undefined]);
  if (x.kind === 'horseBuy' || x.kind === 'horseBirth' || x.kind === 'horseFusion') return isId(r.horse) ? [[r.horse, r.rarity]] : [];
  if (x.kind === 'horseArk') return Array.isArray(r.granted) ? byItems(r.granted.filter(isId)) : [];
  if (x.kind === 'marketBuy') return r.item === 'horse' && isId(r.got) ? [[r.got, r.goods?.horse?.rarity]] : [];
  if (x.kind === 'marketCancel') return r.item === 'horse' && listings.has(r.listing) ? [listings.get(r.listing)] : [];
  if (x.kind === 'adminAdjust' && r.event === 'horseGift') return isId(r.horse) ? [[r.horse, r.rarity]] : [];
  if (!(HORSE_GRANT_KINDS.has(x.kind) || (x.kind === 'adminAdjust' && r.event === 'castleDrop'))) return [];
  const granted = r.granted?.horse;
  if (!Array.isArray(granted)) return [];
  if (r.item && typeof r.item === 'object') return r.item.kind === 'horse' ? granted.filter(isId).map((id) => [id, r.item.rarity]) : [];
  return byItems(granted.filter(isId));
}

const horsesTakenKinds = new Set(['horseFusion', 'marketList', 'horseRefund', 'adminAdjust', 'port']);

function horsesTaken(x, d, r, listings) {
  if ((x.kind === 'horseFusion' || x.kind === 'port') && d.stage === 'act') return Array.isArray(r.horsesIn) ? r.horsesIn.filter(isId) : [];
  if (x.kind === 'marketList' && d.stage === 'act' && r.item === 'horse' && isId(r.goods?.horse?.id)) {
    if (typeof r.listing === 'string') listings.set(r.listing, [r.goods.horse.id, r.goods.horse.rarity]);
    return [r.goods.horse.id];
  }
  if (x.kind === 'horseRefund' && d.stage === 'refund') return (Array.isArray(r.horses) ? r.horses : []).map((h) => h?.horse).filter(isId);
  if (x.kind === 'adminAdjust' && Array.isArray(r.horsesOut)) return r.horsesOut.filter(isId);
  return [];
}

const horseIdlessOrigin = (x, r, rarity) => ((Array.isArray(r.items) && r.items.some((it) => it?.kind === 'horse' && it.rarity === rarity)
  && !Array.isArray(r.granted?.horse) && !(x.kind === 'horseArk' && Array.isArray(r.granted)))
  || (x.kind === 'marketBuy' && r.item === 'horse' && !isId(r.got) && r.goods?.horse?.rarity === rarity));

export function horseFusionInputsOk(act, entries) {
  const a = dataOf(act).refs || {};
  if (!horseFusionRefsOk(a)) return false;
  const { faults, unsure } = horsesHeld(act, entries, a.horsesIn, HORSE_FUSION.from);
  return faults.length ? false : unsure ? null : true;
}
function horsesHeld(act, entries, ids, rarity) {
  const { rows, wipe, told: spanWhole } = spanTold(entries, act.seq);
  const told = spanWhole || act.seq === 1;
  const movedIn = wipe?.kind === 'accountMoveIn';
  const lo = wipe?.seq ?? 0;
  const readable = new Set(rows.filter((x) => !hiddenRow(x)).map((x) => x.seq));
  let hole = act.seq - 1;
  while (hole > lo && readable.has(hole)) hole--;
  const want = new Map(ids.map((id) => [id, { state: 'none', rarity: undefined, at: 0, unsure: false }]));
  const cancelled = new Set(rows.filter((x) => !hiddenRow(x) && dataOf(x).stage === 'cancel').map((x) => dataOf(x).actionId));
  const listings = new Map();
  let idless = false;
  for (const x of rows) {
    if (hiddenRow(x)) continue;
    const d = dataOf(x);
    const r = d.refs || {};
    if (d.stage === 'act' && cancelled.has(d.actionId)) continue;
    if (horseIdlessOrigin(x, r, rarity)) idless = true;
    if (maskedRow(x)) {
      let text;
      try { text = JSON.stringify(r); } catch { text = ''; }
      for (const [id, s] of want) if (!text || text.includes(JSON.stringify(id))) s.unsure = true;
      if (x.kind === 'marketCancel' && listings.has(r.listing)) { const s = want.get(listings.get(r.listing)[0]); if (s) s.unsure = true; }
      continue;
    }
    for (const id of horsesTaken(x, d, r, listings)) { const s = want.get(id); if (s) Object.assign(s, { state: 'gone', at: x.seq }); }
    if (d.stage !== 'act') continue;
    for (const [id, given] of horsesGiven(x, d, r, listings)) { const s = want.get(id); if (s) Object.assign(s, { state: 'held', rarity: given, at: x.seq }); }
  }
  const faults = [];
  let unsure = false;
  for (const s of want.values()) {
    if (s.state === 'held' && s.rarity === rarity) { if (s.unsure) unsure = true; continue; }
    const fault = s.state === 'none' ? told && !movedIn && !idless : (s.state === 'gone' || typeof s.rarity === 'string') && s.at > hole;
    if (fault && !s.unsure) faults.push(s.state);
    else unsure = true;
  }
  return { faults, unsure, rows };
}
const GEAR_UPGRADE_KINDS = new Set(['gearUpgradeLevel', 'gearUpgrade', 'gearUpgradeCollect']);

export function gearUpgradeHistoryOk(act, entries) {
  const r = dataOf(act).refs || {};
  const back = entries.filter((x) => x.seq < act.seq).sort((a, b) => b.seq - a.seq);
  const i = back.findIndex((x) => x.kind === 'account_reset');
  const span = (i < 0 ? back : back.slice(0, i)).filter((x) => GEAR_UPGRADE_KINDS.has(x.kind)).reverse();
  if (i < 0 && !back.some((x) => x.seq === 1)) return null;
  if (span.some((x) => x.redacted === true || showsMaskText(dataOf(x)))) return null;
  const acts = span.filter((x) => dataOf(x).stage === 'act');
  const levels = acts.filter((x) => x.kind === 'gearUpgradeLevel').length;
  if (act.kind === 'gearUpgradeLevel') return r.level === levels + 1;
  if (act.kind === 'gearUpgrade') {
    if (!(Number.isSafeInteger(r.to) && r.to <= levels)) return false;
    const before = i < 0 ? back : back.slice(0, i);
    const undone = gearUpRevertedIds(before);
    const open = acts.filter((x) => x.kind === 'gearUpgrade' && !undone.has(dataOf(x).actionId)
      && !acts.some((y) => y.kind === 'gearUpgradeCollect' && y.seq > x.seq && dataOf(y).refs?.job === dataOf(x).refs?.job)).length;
    if (open < GEAR_UPGRADE.slots) return true;
    return before.some((x) => x.kind === 'gearUpgradeRevert' && x.redacted === true) ? null : false;
  }
  if (act.kind !== 'gearUpgradeCollect') return null;
  const k = acts.findLastIndex((x) => x.kind === 'gearUpgrade' && dataOf(x).refs?.job === r.job);
  if (k < 0) return false;
  const s = dataOf(acts[k]).refs || {};
  if (s.slot !== r.slot || s.rarity !== r.rarity || s.to !== r.to || s.end !== r.end) return false;
  const undone = gearUpRevertedIds(back.filter((x) => x.seq > acts[k].seq));
  if (undone.has(dataOf(acts[k]).actionId)) return false;
  return !acts.slice(k + 1).some((x) => x.kind === 'gearUpgradeCollect' && dataOf(x).refs?.job === r.job);
}

export const fusePiecesOk = (r) => !!r && Array.isArray(r.piecesIn) && Number.isSafeInteger(r.fusions)
  && r.piecesIn.length === r.fusions * GEAR_FUSION.size && r.piecesIn.length <= GEAR_FUSION.maxPick
  && r.piecesIn.every((p) => typeof p === 'string' && p !== '') && new Set(r.piecesIn).size === r.piecesIn.length;

const PIECE_CONSUMING_KINDS = new Set(['gearFusion', 'gearUpgrade', 'port']);

function gearUpRevertedIds(rows) {
  const out = new Set();
  for (const x of rows) {
    if (x.kind !== 'gearUpgradeRevert' || x.redacted === true) continue;
    const d = dataOf(x);
    if (d.stage !== 'admin' || !Array.isArray(d.refs?.merges)) continue;
    for (const m of d.refs.merges) if (typeof m?.actionId === 'string' && m.actionId) out.add(m.actionId);
  }
  return out;
}

export function revertedPieceSlot(entries, id, before) {
  const { span } = sinceWipe(entries || [], before);
  let slot = null;
  for (const x of [...span].reverse()) {
    if (!SLOT_RESTATE_KINDS.includes(x.kind)) continue;
    if (x.redacted === true) return undefined;
    const r = dataOf(x).refs || {};
    const list = x.kind === 'gearUpgradeRevert' ? r.piecesBack : r.pieces;
    for (const p of Array.isArray(list) ? list : []) if (p?.id === id && SLOTS.includes(p.slot)) slot = p.slot;
  }
  return slot;
}

export function gearUpSlotFixOk(r, x, entries) {
  if (!r || typeof r !== 'object' || typeof r.ref !== 'string' || !r.revert || !Number.isSafeInteger(r.revert.seq) || typeof r.revert.hash !== 'string') return false;
  const pieces = r.pieces;
  if (!Array.isArray(pieces) || !pieces.length || new Set(pieces.map((p) => p?.id)).size !== pieces.length) return false;
  if (!pieces.every((p) => isId(p?.id) && SLOTS.includes(p.slot) && SLOTS.includes(p.was) && p.slot !== p.was && Number.isSafeInteger(p.source))) return false;
  if (!x || !entries) return null;
  if (!(r.revert.seq < x.seq)) return false;
  const u = entries.find((y) => y.seq === r.revert.seq);
  if (!u) return null;
  if (u.kind !== 'gearUpgradeRevert' || u.hash !== r.revert.hash) return false;
  if (u.redacted === true) return null;
  const ud = dataOf(u);
  if (ud.stage !== 'admin' || ud.refs?.ref !== r.ref) return false;
  const fixes = entries.filter((y) => y.kind === 'gearUpgradeSlotFix' && y.seq > u.seq && y.seq < x.seq);
  if (fixes.some((y) => y.redacted !== true && dataOf(y).refs?.ref === r.ref)) return false;
  const back = new Set((Array.isArray(ud.refs?.piecesBack) ? ud.refs.piecesBack : []).map((p) => p?.id));
  if (!pieces.every((p) => back.has(p.id))) return false;
  const merge = new Map();
  let unread = false;
  for (const m of Array.isArray(ud.refs?.merges) ? ud.refs.merges : []) {
    const a = entries.find((y) => y.seq === m?.act?.seq);
    if (!a || a.redacted === true) { unread = true; continue; }
    if (a.kind !== 'gearUpgrade' || a.hash !== m.act.hash) return false;
    for (const id of dataOf(a).refs?.piecesIn || []) if (!merge.has(id) || merge.get(id) > a.seq) merge.set(id, a.seq);
  }
  let verdict = true;
  for (const p of pieces) {
    const was = revertedPieceSlot(entries, p.id, x.seq);
    if (was === undefined) verdict = null;
    else if (was !== p.was) return false;
    const at = merge.get(p.id);
    if (at === undefined) { if (unread) { verdict = null; continue; } return false; }
    const { span } = sinceWipe(entries, at);
    const found = pieceSlots(span.filter((y) => !hiddenRow(y)), [p.id], { minted: true });
    const mention = slotMentionBefore(found, p.id, at);
    if (span.some((y) => y.redacted === true && y.seq > (mention?.[0] ?? 0))) { verdict = null; continue; }
    if (!mention || mention[0] !== p.source || mention[1] !== p.slot) return false;
  }
  return verdict;
}

export const GEAR_UP_MIXED_UNTIL = Date.UTC(2026, 11, 5, 11, 21);

export function gearUpPiecesOk(act, entries) {
  const a = dataOf(act).refs || {};
  const mixedEra = Number.isFinite(act.ts) && act.ts < GEAR_UP_MIXED_UNTIL;
  return gearPiecesGivenOk(act, entries, () => (mixedEra ? undefined : a.slot), { rarity: a.rarity, tier: a.from });
}

export function gearFusePiecesOk(act, entries) {
  const a = dataOf(act).refs || {};
  const tierEra = !(Number.isFinite(act.ts) && act.ts < GEAR_UP_MIXED_UNTIL);
  return gearPiecesGivenOk(act, entries, (i) => (Array.isArray(a.slotsIn) ? a.slotsIn[i] : undefined), { rarity: a.rarity, ...(tierEra ? { tier: 0 } : {}) });
}

export function gearRepairPiecesOk(act, entries) {
  const list = dataOf(act).refs?.pieces;
  if (!Array.isArray(list)) return null;
  if (!gearRepairHeldOk(act, entries)) return false;
  return gearPiecesGivenOk(act, entries, (i) => list[i]?.slot, (i) => ({ rarity: list[i]?.rarity, tier: list[i]?.forge || 0 }), list.map((p) => p?.piece));
}

function pieceFacts(rows, id, actSeq) {
  let told;
  let at = 0;
  for (const x of rows) {
    if (x.seq >= actSeq || maskedRow(x)) continue;
    const d = dataOf(x);
    const r = d.refs || {};
    const fact = (rarity, tier) => (typeof rarity === 'string' && Number.isSafeInteger(tier) ? { rarity, tier } : null);
    let f = null;
    if (x.kind === 'equip' && r.piece === id) f = fact(r.rarity, forgeLevelOf(r.forge));
    else if (x.kind === 'equip' && Array.isArray(r.pieces)) {
      const p = r.pieces.find((y) => y?.piece === id && typeof y.rarity === 'string');
      if (p) f = fact(p.rarity, forgeLevelOf(p.forge));
    } else if (x.kind === 'dungeonCollect' && r.piece?.id === id) f = fact(r.piece.rarity, 0);
    else if (x.kind === 'forgeCollect' && r.piece?.id === id) f = fact(r.piece.rarity, forgeLevelOf(r.piece.forge));
    else if (x.kind === 'gearFusion' && d.stage === 'reveal' && Array.isArray(r.piecesOut) && r.piecesOut.includes(id)) f = fact(r.results?.[r.piecesOut.indexOf(id)]?.rarity, 0);
    else if (x.kind === 'gearUpgradeCollect' && r.pieceOut === id) f = fact(r.rarity, r.to);
    if (f) { told = f; at = x.seq; }
  }
  if (!told) return undefined;
  const again = rows.some((x) => x.seq > at && x.seq < actSeq && PIECE_CONSUMING_KINDS.has(x.kind) && dataOf(x).stage === 'act'
    && Array.isArray(dataOf(x).refs?.piecesIn) && dataOf(x).refs.piecesIn.includes(id));
  return again ? undefined : told;
}

function gearPiecesGivenOk(act, entries, slotOf, want, ids = dataOf(act).refs?.piecesIn, bareOk = false) {
  if (!Array.isArray(ids) || !ids.every(isId)) return null;
  const { rows, told } = spanTold(entries, act.seq);
  const movedIn = sinceWipe(entries, act.seq).wipe?.kind === 'accountMoveIn';
  const readable = rows.filter((x) => !hiddenRow(x));
  const found = pieceSlots(readable, ids, bareOk ? { slots: ALL_SLOTS } : {});
  const bySeq = new Map(readable.map((x) => [x.seq, x]));
  let unsure = !told;
  let broken = false;
  let byPass;
  for (const [i, id] of ids.entries()) {
    const w = typeof want === 'function' ? want(i) : want;
    const at = slotMentionBefore(found, id, act.seq);
    if (at && !maskedRow(bySeq.get(at[0]))) {
      const slot = slotOf(i);
      if (slot !== undefined && at[1] !== slot) broken = true;
      const f = pieceFacts(readable, id, act.seq);
      if (!f) unsure = true;
      else if (f.rarity !== w.rarity || (w.tier !== undefined && f.tier !== w.tier)) broken = true;
      continue;
    }
    if (at || movedIn || bareOk || readable.some((x) => { try { return JSON.stringify(dataOf(x).refs ?? null).includes(JSON.stringify(id)); } catch { return true; } })) unsure = true;
    else if (!w.tier && (byPass ??= gearWithoutOrigin([...rows, act]).byPass).has(id)) unsure = true;
    else broken = true;
  }
  return broken && told ? false : unsure ? null : true;
}

export function fusePiecesFreeOk(act, entries) {
  const r = dataOf(act).refs || {};
  if (!Array.isArray(r.piecesIn)) return true;
  const want = new Set(r.piecesIn);
  const { span } = sinceWipe(entries || [], act.seq);
  const cancelled = new Set(span.filter((x) => !hiddenRow(x) && dataOf(x).stage === 'cancel').map((x) => dataOf(x).actionId));
  for (const id of gearUpRevertedIds(span)) cancelled.add(id);
  return span.some((x) => {
    if (!PIECE_CONSUMING_KINDS.has(x.kind) || x.redacted === true) return false;
    const xd = dataOf(x);
    return xd.stage === 'act' && !cancelled.has(xd.actionId) && Array.isArray(xd.refs?.piecesIn) && xd.refs.piecesIn.some((p) => want.has(p));
  }) ? null : true;
}

export const HORSE_RACE_FROM = Date.UTC(2026, 11, 3, 22, 0);

export const HORSE_RACE_TOP3_FROM = TOP3_FROM;

export const HORSE_RACE_STAKE_BACK_FROM = STAKE_BACK_FROM;

export const HORSE_LEVEL_FROM = Date.UTC(2026, 11, 3, 22, 30);

export const CUP_FROM = Date.UTC(2026, 11, 7, 14, 0);

export const HORSE_BET_FROM = Date.UTC(2026, 11, 8, 0, 0);
export const HORSE_BET_DAYLONG_FROM = Date.UTC(2026, 11, 8, 22, 10);
const betWindowOpen = (day, ts) => (ts < HORSE_BET_DAYLONG_FROM ? day * 86400e3 + 21 * 3600e3 : betOpenAt(day));

export const CUP_WEEK_FROM = Date.UTC(2026, 11, 8, 12, 0);

export const CUP_POOL_FROM = Date.UTC(2026, 11, 10, 23, 0);

export const HERO_STAKE_FROM = Date.UTC(2026, 11, 4, 10, 0);

export const WORKYARD_FROM = Date.UTC(2026, 11, 7, 15, 0);
export const WALL_FROM = Date.UTC(2026, 11, 12, 9, 0);

function workyardRefsOk(a) {
  const n = (x) => Number.isSafeInteger(x) && x >= 0;
  if (a.do === 'hire') return Object.hasOwn(YARDS, a.yard) && n(a.from) && a.to === a.from + 1;
  if (a.do === 'collect') return Object.hasOwn(YARDS, a.yard) && a.res === YARDS[a.yard] && n(a.n) && a.n >= 1;
  if (a.do === 'level') {
    const cost = LEVEL_TARGETS.includes(a.target) ? yardLevelCost(a.target, a.from) : null;
    return !!cost && a.to === a.from + 1 && a.stone === cost[0] && a.wood === cost[1];
  }
  if (a.do === 'wall') return n(a.from) && n(a.wood) && a.wood >= 1 && a.to === a.from + a.wood && a.to <= WALL_WOOD;
  if (a.do === 'post' || a.do === 'unpost') {
    return Object.hasOwn(YARDS, a.yard) && typeof a.worker === 'string' && Object.hasOwn(WORKYARD.rarity, a.rarity) && n(a.from) && n(a.to)
      && a.to === a.from + (a.do === 'post' ? 1 : -1);
  }
  return false;
}

function workyardStepOk(r, a, ts, stock = false, hall = null) {
  if (!workyardRefsOk(a)) return false;
  buryCrew(r, ts);
  if (a.do === 'hire') {
    if (hireBlock(r, a.yard) || a.from !== r.yards[a.yard].workers) return false;
    hireWorker(r, a.yard, ts);
    return true;
  }
  if (a.do === 'collect') {
    if (collectBlock(r, a.yard, ts) || a.n !== yardReadyOf(r.yards[a.yard], ts)) return false;
    collectYard(r, a.yard, ts);
    return true;
  }
  if (a.do === 'post') {
    if (postBlock(r, a.yard, a.worker, a.rarity) || a.from !== yardHeadsOf(r.yards[a.yard])) return false;
    const w = hall?.staff.get(a.worker);
    if (hall?.known && (w?.rarity !== a.rarity || hall.farm.has(a.worker) || ts >= workerDies(w.born))) return false;
    if (hall && !hall.known) hall.blind = true;
    postWorker(r, a.yard, a.worker, a.rarity, ts, w?.born);
    return true;
  }
  if (a.do === 'unpost') {
    if (unpostBlock(r, a.yard, a.worker) || a.from !== yardHeadsOf(r.yards[a.yard])) return false;
    if (r.yards[a.yard].crew.find((c) => c[0] === a.worker)[1] !== a.rarity) return false;
    unpostWorker(r, a.yard, a.worker, ts);
    return true;
  }
  const blocks = (b) => !!b && (stock || (b !== 'wallShort' && b !== 'yardShort'));
  if (a.do === 'wall') {
    if (a.from !== r.wall || blocks(wallBlock(r, a.wood))) return false;
    buildWall(r, a.wood);
    if (!stock) r.wood = Math.max(0, r.wood);
    return true;
  }
  if (a.from !== yardLevelOf(r, a.target) || blocks(levelBlock(r, a.target))) return false;
  raiseLevel(r, a.target, ts);
  if (!stock) { r.stone = Math.max(0, r.stone); r.wood = Math.max(0, r.wood); }
  return true;
}

export function workyardHistoryOk(act, entries) {
  if (!act || !Number.isSafeInteger(act.seq) || !Array.isArray(entries)) return null;
  const span = [];
  let next = act.seq;
  let reached = act.seq === 1;
  for (const x of entries.filter((y) => y.seq < act.seq).sort((p, q) => q.seq - p.seq)) {
    if (x.seq !== next - 1) return null;
    next = x.seq;
    if (x.kind === 'account_reset') { reached = true; break; }
    span.push(x);
    if (x.seq === 1) { reached = true; break; }
  }
  if (!reached) return null;
  let r = null;
  const yard = { stock: true, listed: new Map(), bought: new Set() };
  const hall = { known: true, staff: new Map(), farm: new Set(), blind: false };
  for (const x of [...span.reverse(), act]) {
    if (x.kind !== 'workyard') {
      if (x !== act) hallMove(x, hall);
      if (x !== act && yard.stock) {
        const lot = stockMove(x, yard);
        if (lot) { r ||= normalizeWorkyard(null, x.ts); r[lot.key] += lot.n; }
      }
      continue;
    }
    if (hiddenRow(x) || maskedRow(x) || showsMaskText(dataOf(x))) return null;
    const d = dataOf(x);
    if (d.stage !== 'act') continue;
    r ||= normalizeWorkyard(null, x.ts);
    if (!workyardStepOk(r, d.refs || {}, x.ts, yard.stock, hall)) return x === act ? false : null;
  }
  const done = dataOf(act).refs?.do;
  if (!yard.stock && (done === 'level' || done === 'wall')) return null;
  if (hall.blind) return null;
  return true;
}

function hallMove(x, hall) {
  if (!hall.known) return;
  if (hiddenRow(x)) { hall.known = false; return; }
  if (x.kind !== 'farmWorker' && x.kind !== 'farmStart') return;
  let d;
  try { d = dataOf(x); } catch { hall.known = false; return; }
  if (maskedRow(x) || showsMaskText(d)) { hall.known = false; return; }
  const refs = d.refs || {};
  if (x.kind === 'farmWorker') {
    if (d.stage !== 'reveal' || !Array.isArray(refs.workers)) return;
    for (const w of refs.workers) {
      if (Array.isArray(w) && typeof w[0] === 'string' && Object.hasOwn(WORKYARD.rarity, w[1]) && !hall.staff.has(w[0])) hall.staff.set(w[0], { rarity: w[1], born: x.ts });
    }
    return;
  }
  if (typeof refs.staff !== 'string') return;
  if (refs.on === true) hall.farm.add(refs.staff);
  else if (refs.on === false) hall.farm.delete(refs.staff);
}

const resLot = (g) => (g && Object.values(YARDS).includes(g.key) && Number.isSafeInteger(g.n) && g.n >= 1 ? { key: g.key, n: g.n } : null);

function stockMove(x, yard) {
  const market = x.kind === 'marketList' || x.kind === 'marketCancel' || x.kind === 'marketBuy' || x.kind === 'port';
  if (hiddenRow(x) || x.kind === 'accountMoveOut' || (market && maskedRow(x))) { yard.stock = false; return null; }
  if (!market) return null;
  let d;
  try { d = dataOf(x); } catch { yard.stock = false; return null; }
  const r = d.refs || {};
  if (x.kind === 'port') {
    if (r.good?.kind !== 'res') return null;
    const sold = resLot(r.good);
    if (!sold) { yard.stock = false; return null; }
    return { key: sold.key, n: -sold.n };
  }
  if (r.item !== 'res') return null;
  if (x.kind === 'marketCancel') {
    const lot = yard.listed.get(r.listing);
    if (!lot) { yard.stock = false; return null; }
    yard.listed.delete(r.listing);
    return lot;
  }
  const lot = resLot(r.goods?.res);
  if (!lot) { yard.stock = false; return null; }
  if (x.kind === 'marketList') {
    if (yard.listed.has(r.listing)) return null;
    yard.listed.set(r.listing, lot);
    return { key: lot.key, n: -lot.n };
  }
  if (yard.bought.has(r.listing)) return null;
  yard.bought.add(r.listing);
  return lot;
}

const heroStakeQuoteOk = (q, usd) => !!q && q.usd === usd && q.usdPerCot > 0 && Number.isFinite(q.usdPerCot) && q.cot === Math.ceil(q.usd / q.usdPerCot);

const HERO_REROLL_USD = Object.freeze([HERO_REROLL.usd, ...HERO_REROLL.pastUsd]);

export function heroUnstakeOk(e, entries) {
  const d = dataOf(e);
  const r = d.refs || {};
  if (Number.isFinite(e.ts) && e.ts < HERO_STAKE_FROM) return false;
  if (!(Number.isSafeInteger(r.amount) && r.amount > 0) || (r.from !== 'wallet' && r.from !== 'chest') || !heroStakeTier(r.tier)) return false;
  if (!movesExactly(d, { [r.from === 'chest' ? 'chest' : 'bot']: milli(r.amount) })) return false;
  const { span, whole } = sinceWipe(entries || [], e.seq);
  const cancelled = new Set(span.filter((y) => y.kind === 'heroStake' && !hiddenRow(y) && dataOf(y).stage === 'cancel').map((y) => dataOf(y).actionId));
  let want = null;
  for (const y of span) {
    if (hiddenRow(y)) return null;
    if (y.kind !== 'heroStake' && y.kind !== 'heroUnstake') continue;
    if (maskedRow(y) || y.redacted === true) return null;
    const yd = dataOf(y);
    if (yd.stage !== 'act' || (y.kind === 'heroStake' && cancelled.has(yd.actionId))) continue;
    if (y.kind === 'heroUnstake') return false;
    const s = yd.refs || {};
    const from = yd.from === 'chest' ? 'chest' : 'wallet';
    if (!want) {
      if (!(s.amount === r.amount && s.tier === r.tier && from === r.from
        && Number.isFinite(y.ts) && Number.isFinite(e.ts) && e.ts - y.ts >= HERO_STAKE.days * 86400e3)) return false;
    } else if (!(s.amount === want.amount && s.tier === want.tier && from === want.from)) return false;
    if (s.prev === undefined) return true;
    want = { tier: s.prev, amount: s.had, from };
  }
  return whole ? false : null;
}

const STAKE_LOT_KINDS = new Set(['stake', 'stakeMove', 'unstake']);
const STAKE_LOCK_FROM = Date.UTC(2026, 11, 7);

export function unstakeOk(e, entries) {
  const d = dataOf(e);
  const r = d.refs || {};
  const ids = r.lots;
  if (!Array.isArray(ids) || !ids.length || !ids.every((x) => Number.isSafeInteger(x) && x > 0) || new Set(ids).size !== ids.length || !Number.isFinite(e.ts)) return false;
  const { span, wipe, whole } = sinceWipe(entries || [], e.seq);
  const book = { stake: { lots: [], next: 1 } };
  for (const y of [...span].reverse()) {
    if (hiddenRow(y)) return null;
    if (!STAKE_LOT_KINDS.has(y.kind)) continue;
    if (y.redacted === true) return null;
    const yd = dataOf(y);
    const s = yd.refs || {};
    if (yd.stage !== 'act') continue;
    if (y.kind === 'stake') {
      if (!Number.isSafeInteger(s.lot) || s.lot < book.stake.next || !STAKE_POOLS.includes(s.pool) || !(s.amount > 0) || chargeOf(yd) !== milli(s.amount)) continue;
      book.stake.next = s.lot;
      addStakeLot(book, s.pool, s.amount, yd.from, y.ts);
    } else if (y.kind === 'stakeMove') moveLots(book, Array.isArray(s.lots) ? s.lots : [], s.pool, y.ts);
    else { const gone = new Set(Array.isArray(s.lots) ? s.lots : []); book.stake.lots = book.stake.lots.filter((l) => !gone.has(l.id)); }
    if (y.ts < STAKE_LOCK_FROM) for (const l of book.stake.lots) delete l.lk;
  }
  const lots = pickLots(book, ids);
  if (lots.length !== ids.length) return whole && wipe?.kind !== 'accountMoveIn' && wipe?.kind !== 'accountMoveOut' ? false : null;
  if (lots.some((l) => lotLocked(l, e.ts))) return false;
  let [gross, fee, mature] = [0, 0, 0];
  const back = { chest: 0, bot: 0 };
  for (const l of lots) {
    const f = Math.ceil((l.amount * 1000 * lotFeePct(l, e.ts)) / 100 - 1e-9);
    const net = milli(l.amount) - f;
    gross += milli(l.amount);
    fee += f;
    back[l.from === 'chest' ? 'chest' : 'bot'] += net;
    if (l.from === 'chest' && lotMatured(l, e.ts)) mature += net;
  }
  if (r.gross !== gross || (e.ts >= STAKE_LOCK_FROM && (r.mature || 0) !== mature)) return false;
  if (r.fee === fee && movesExactly(d, Object.fromEntries(Object.entries(back).filter(([, v]) => v)))) return true;
  return e.ts >= MINT_CLOSED_AT && e.ts < MINT_CLOSED_AT + 86400e3 && lots.some((l) => l.pool === 'mint') && r.fee > fee ? null : false;
}

function chargedBefore(act, cut, wait = 0) {
  const round = dataOf(act || {}).draw?.round;
  return Number.isFinite(act?.ts) && act.ts < cut
    && (round === undefined || (Number.isSafeInteger(round) && roundTime(round, QUICKNET) < cut + wait + 60e3));
}

const waived = (act, proof) => (!fieldsDue(act) || proof ? 0 : NaN);

const voucherSpent = (a, kind) => plainObj(a.vouchers) && a.vouchers.kind === kind && Number.isSafeInteger(a.vouchers.before)
  && a.vouchers.before >= 1 && a.vouchers.after === a.vouchers.before - 1;

const voucherMove = (r) => r?.vouchers ?? (plainObj(r?.redeem) ? { kind: r.redeem.kind, before: r.redeem.before, after: r.redeem.after } : undefined);

export function voucherChainOk(act, entries) {
  const v = voucherMove(dataOf(act).refs);
  if (!plainObj(v) || !Number.isSafeInteger(v.before)) return true;
  const kind = v.kind;
  const { span } = sinceWipe(entries || [], act.seq, RESET_KINDS);
  const credits = (x, d) => {
    let hit = false;
    const walk = (o) => {
      if (hit || !o || typeof o !== 'object') return;
      if (Array.isArray(o)) { o.forEach(walk); return; }
      if (o.kind === kind || (kind === 'train' && ((Number(o.scrollsBack) > 0) || (Number(o.train) > 0)))) { hit = true; return; }
      Object.values(o).forEach(walk);
    };
    walk(d.refs);
    return hit || (kind === 'train' && x.kind === 'trainBox') || (x.kind === kind && (d.stage === 'cancel' || d.refs?.voucher === true));
  };
  for (const y of span) {
    if (hiddenRow(y) || y.kind === 'accountMoveIn' || y.kind === 'accountMoveOut') return null;
    const d = dataOf(y);
    if (maskedRow(y)) {
      if (!maskFits(y.kind, d) || credits(y, d) || d.refs?.vouchers != null) return null;
      continue;
    }
    const w = voucherMove(d.refs);
    if ((y.kind === 'train' || y.kind === 'joust') && d.stage === 'act' && plainObj(w) && w.kind === kind) {
      return !(Number.isSafeInteger(w.after) && v.before > w.after);
    }
    if (credits(y, d)) return true;
  }
  return true;
}

const freeRollSpent = (a) => plainObj(a.free) && Number.isSafeInteger(a.free.before) && a.free.before >= 1 && a.free.after === a.free.before - 1;

export function heroRollFreeOk(act, entries) {
  const f = dataOf(act).refs?.free;
  if (!freeRollSpent({ free: f })) return false;
  const back = entries.filter((x) => x.seq < act.seq).sort((a, b) => b.seq - a.seq);
  const i = back.findIndex((x) => x.kind === 'account_reset');
  const span = i < 0 ? back : back.slice(0, i);
  if (i < 0 && !back.some((x) => x.seq === 1)) return null;
  const refsOf = (x) => dataOf(x).refs || {};
  let left = 0;
  const opened = new Set();
  const delivered = new Set();
  for (const x of [...span].reverse()) {
    if (x.kind !== 'mail' && x.kind !== 'heroReroll') continue;
    if (hiddenRow(x)) return null;
    const d = dataOf(x);
    const r = refsOf(x);
    if (x.kind === 'mail' && d.stage === 'deliver' && r.from === 'heroroll') delivered.add(`${r.letter}:${r.heroRoll}`);
    if (d.stage !== 'act') continue;
    if (x.kind === 'heroReroll') {
      if (r.free !== undefined) left -= 1;
      continue;
    }
    if (r.heroRoll === undefined) continue;
    if (r.from !== 'heroroll' || typeof r.letter !== 'string' || opened.has(r.letter) || !Number.isSafeInteger(r.heroRoll) || r.heroRoll < 1) return false;
    if (!delivered.has(`${r.letter}:${r.heroRoll}`)) return false;
    opened.add(r.letter);
    left += r.heroRoll;
  }
  return f.before === left;
}

const LIST_WHY = new Set(['none', 'empty', 'expired', 'raided']);

export const SQUIRE_QUOTE_BAND = 4;

function squireQuoteOk(a) {
  const q = a.quote;
  if (q.usd !== SQUIRE.usd) return null;
  if (!(q.usdPerCot > 0 && Number.isFinite(q.usdPerCot) && q.cot === Math.ceil(q.usd / q.usdPerCot))) return false;
  if (a.dayRef === undefined) return null;
  const ref = a.dayRef?.usd;
  return ref > 0 && Number.isFinite(ref) && q.usdPerCot <= ref * SQUIRE_QUOTE_BAND && q.usdPerCot >= ref / SQUIRE_QUOTE_BAND;
}

export const RUSH_HOURLY_FROM = Date.UTC(2026, 10, 15, 1, 0);

function rushCharge(system, a, d, act) {
  if (!(Number.isFinite(act?.ts) && act.ts >= RUSH_HOURLY_FROM)) return undefined;
  if (d.from === 'war' || !(Number.isSafeInteger(a.left) && a.left > 0)) return NaN;
  return tenthEra(act, d, (k) => {
    const want = Math.ceil(a.left / 3600e3) * k * priced(EXPEDITION.speedup.perHour[system], d);
    return a.price === want ? milli(want) : NaN;
  });
}

export const TENTH_PRICES_UNTIL = TENTH_CUT_AT;

export { REPAIR_TEN_FROM };

function tenthEra(act, d, price) {
  if (chargedBefore(act, TENTH_PRICES_UNTIL)) {
    const old = price(10);
    if (chargeOf(d) === old) return old;
  }
  return price(1);
}

const tenthPrices = (price, ts) => (Number.isFinite(ts) && ts < TENTH_PRICES_UNTIL ? [price * 10, price] : [price]);

const PRICES = {
  summon: (a, d, act) => (a.mint === MINT200.id ? ((d.from === 'wallet' || d.from === 'chest') && a.war === undefined && act?.ts >= MINT200_FROM && (act.ts < MINT200.until || d.chain?.amount !== undefined) ? milli(a.n * priced(mint200Cost(), d)) : NaN)
    : d.from === 'card' ? waived(act, a.cards?.left >= 0 && Number.isFinite(a.cards.left)) : milli(a.n * priced(a.mint === MINT_TIER.id && (d.from !== 'war' || a.war === 'new') ? mintCost() : summonCost(), d))),
  train: (a, d, act) => (a.free ? waived(act, voucherSpent(a, 'train')) : tenthEra(act, d, (k) => milli(k * priced(trainCost(a.stat), d)))),
  spinBuy: (a, d, act) => {
    const m = /^spins:(\d{1,2})$/.exec(typeof a.item === 'string' ? a.item : '');
    const pack = m ? WHEEL_PACKS[Number(m[1])] : undefined;
    return pack && a.n === pack.n ? tenthEra(act, d, (k) => milli(k * priced(pack.price, d))) : NaN;
  },
  joust: (a, d, act) => {
    if (a.queue === 'leave') return undefined;
    if (a.team !== undefined) return Array.isArray(a.team) && a.auto === undefined && a.match === undefined ? 0 : NaN;
    if (a.redeem !== undefined) return joustRedeemOk(a) && Number.isFinite(act?.ts) && act.ts >= JOUST_AUTO_FROM ? 0 : NaN;
    if (a.auto !== undefined) return a.auto === 1 && a.elo === 1 && a.match === undefined && !a.free && a.win === 0 && Array.isArray(a.foes) && a.foes.length === 1 && Number.isFinite(act?.ts) && act.ts >= JOUST_AUTO_FROM ? 0 : NaN;
    if (a.match !== undefined) return 0;
    if (a.free) return waived(act, voucherSpent(a, 'joust'));
    const before = milli(priced(spendBase(JOUST_ENTRY_PRE911), d));
    return chargedBefore(act, JOUST_ENTRY_PRE911_UNTIL) && chargeOf(d) === before ? before : milli(priced(JOUST.entry, d));
  },
  duel: (a, d, act) => {
    if (a.queue !== 'join') return a.match !== undefined ? 0 : undefined;
    const before = milli(priced(spendBase(DUEL_PAID_BASE.entry), d));
    return duelBeforeFreeCut(act) && chargeOf(d) === before ? before : milli(priced(DUEL.entry, d));
  },
  fusion: (a, d, act) => (refTier(a) && d.from === 'war' ? NaN
    : tenthEra(act, d, (k) => milli(a.fusions * mintPrice(k * priced(FUSION.cost[a.rarity], d), refTier(a) ? a : null)))),
  heroBox: (a, d, act) => tenthEra(act, d, (k) => (a.price === undefined && heroBoxBeforePriceRef(act) ? a.boxes * milli(k * priced(HERO_BOX.price, d))
    : a.price === k * priced(HERO_BOX.price, d) ? a.boxes * milli(a.price) : NaN)),
  pvpReroll: (a, d, act) => {
    if (a.paid === false) return waived(act, LIST_WHY.has(a.why));
    if (a.paid !== true || a.burned === undefined) return undefined;
    return PVP.rerollCost.some((c) => milli(priced(c, d)) === a.burned) ? a.burned : NaN;
  },
  pvpRaidBuy: (a, d, act) => (Number.isSafeInteger(a.n) && a.n >= 1 && !(Number.isFinite(act?.ts) && act.ts < RAID_PRICE_FROM) ? milli(priced(PVP.raidPrice, d)) : NaN),
  farmWorker: (a, d, act) => {
    if (!Number.isSafeInteger(a.n) || a.n <= 0) return NaN;
    if (a.heroesIn !== undefined) return workerTradeOk(a) && !(Number.isFinite(act?.ts) && act.ts < WORKER_TRADE_FROM) ? 0 : NaN;
    if (Number.isFinite(act?.ts) && act.ts >= FARM_SUMMON_AGAIN) return d.from !== 'war' ? a.n * milli(HOMESTEAD.staff.cost) : NaN;
    return a.n * milli(priced(HOMESTEAD.summon.cost, d));
  },
  farmFish: () => 0,
  voyageSpeedup: (a, d, act) => rushCharge('voyage', a, d, act),
  dungeonSpeedup: (a, d, act) => rushCharge('dungeon', a, d, act),
  farmAutoFish: () => 0,
  heroRank: (a) => (a.usd === HERO_RANK.usd && heroStakeQuoteOk(a.quote, HERO_RANK.usd) && a.cot === a.quote.cot ? milli(a.quote.cot) : NaN),
  heroRankFree: (a) => (a.usd === 0 ? 0 : NaN),
  heroStake: (a, d, act) => {
    const tier = heroStakeTier(a.tier);
    const raise = a.prev !== undefined;
    const prev = raise ? heroStakeTier(a.prev) : null;
    if (!tier || (raise && !(prev && a.prev < a.tier && Number.isSafeInteger(a.had) && a.had > 0))) return NaN;
    const usd = tier.usd - (prev ? prev.usd : 0);
    return d.from !== 'war' && !(Number.isFinite(act?.ts) && act.ts < HERO_STAKE_FROM) && a.usd === usd && a.bonus === tier.bonus
      && heroStakeQuoteOk(a.quote, usd) && a.cot === a.quote.cot && a.amount === (raise ? a.had : 0) + a.quote.cot ? milli(a.quote.cot) : NaN;
  },
  gearFusion: (a, d, act) => {
    if (!(Number.isSafeInteger(a.fusions) && a.fusions > 0 && Object.hasOwn(GEAR_FUSION.cost, a.rarity) && fusePiecesOk(a))) return NaN;
    const before = milli(a.fusions * priced(GEAR_FUSION_PRE1448[a.rarity], d));
    return chargedBefore(act, GEAR_FUSION_PRE1448_UNTIL) && chargeOf(d) === before ? before
      : tenthEra(act, d, (k) => milli(a.fusions * k * priced(GEAR_FUSION.cost[a.rarity], d)));
  },
  gearUpgradeLevel: (a, d, act) => (gearUpgradeEra(act) && d.from !== 'war' && Number.isSafeInteger(a.level) && GEAR_UPGRADE.levels[a.level - 1]
    ? tenthEra(act, d, (k) => milli(k * priced(GEAR_UPGRADE.levels[a.level - 1], d))) : NaN),
  gearUpgrade: (a, d, act) => {
    if (!(gearUpgradeEra(act) && upgradeRefsOk(a) && !(Number.isFinite(act?.ts) && !(Math.abs(a.start - act.ts) <= TS_BACK_SLACK_MS)))) return NaN;
    if (a.start < GEAR_UPGRADE_PAID_FROM) return 0;
    return d.from !== 'war' && GEAR_UPGRADE.cost[a.rarity] ? tenthEra(act, d, (k) => milli(k * priced(GEAR_UPGRADE.cost[a.rarity], d))) : NaN;
  },
  gearUpgradeCollect: (a, d, act) => (gearUpgradeEra(act) && upgradeCollectOk(a) && !(Number.isFinite(act?.ts) && act.ts < a.end) ? 0 : NaN),
  gearRepair: (a, d, act) => (!(Number.isFinite(act?.ts) && act.ts < GEAR_WEAR_FROM) && d.from !== 'war' && gearRepairRefsOk(a)
    ? tenthEra(act, d, (k) => milli(k * priced(gearRepairPrice(a.pieces), d))) : NaN),
  horseFusion: (a, d, act) => (!(Number.isFinite(act?.ts) && act.ts < HORSE_FUSION_FROM) && horseFusionRefsOk(a)
    ? tenthEra(act, d, (k) => milli(k * priced(HORSE_FUSION.fee, d))) : NaN),
  castleMerge: (a, d, act) => (!(Number.isFinite(act?.ts) && act.ts < CASTLE_MERGE_FROM) && castleMergeRefsOk(a) ? 0 : NaN),
  heroDeath: (a, d, act) => (!(Number.isFinite(act?.ts) && act.ts < DEATH_FROM) && Array.isArray(a.heroes) && a.heroes.length > 0
    && Array.isArray(a.dead) && a.dead.length === a.heroes.length ? 0 : NaN),
  school: (a) => (SCHOOL_STEPS.has(a.step) ? 0 : NaN),
  horseRace: (a, d, act) => {
    if (a.queue === 'leave') return undefined;
    if (a.match !== undefined) return 0;
    return a.queue === 'join' && d.from !== 'war' && !(Number.isFinite(act?.ts) && act.ts < HORSE_RACE_FROM) ? milli(priced(HORSE_RACE.entry, d)) : NaN;
  },
  horseLevel: (a, d, act) => (d.from !== 'war' && !(Number.isFinite(act?.ts) && act.ts < HORSE_LEVEL_FROM) && levelCost(a.from) !== null && a.to === a.from + 1
    ? milli(priced(levelCost(a.from), d)) : NaN),
  cup: (a, d, act) => (d.from !== 'war' && !(Number.isFinite(act?.ts) && act.ts < CUP_FROM) ? milli(priced(CUP.entry, d)) : NaN),
  horseBet: (a, d, act) => (d.from !== 'war' && Number.isSafeInteger(a.day)
    && !(Number.isFinite(act?.ts) && (act.ts < HORSE_BET_FROM || act.ts < betWindowOpen(a.day, act.ts) || act.ts >= betCloseAt(a.day)))
    && betStakeOk(a.amount) && betLaneOk(a.lane) && Number.isSafeInteger(a.day) ? milli(a.amount) : NaN),
  lottery: (a, d) => (!(Number.isSafeInteger(a.n) && a.n >= 1 && a.n <= LOTTERY.maxTickets) ? NaN
    : a.held === true ? 0 : d.from !== 'war' ? milli(a.n * priced(LOTTERY.price, d)) : NaN),
  cupWeek: (a, d, act) => (d.from !== 'war' && cupWeekOk(a.week)
    && !(Number.isFinite(act?.ts) && (act.ts < CUP_WEEK_FROM || act.ts < cupOpenAt(a.week) || act.ts >= cupCloseAt(a.week)))
    ? (a.free === true
      ? (cupPoolWeek(a.week) && !(Number.isFinite(act?.ts) && act.ts < CUP_POOL_FROM) ? 0 : NaN)
      : a.free === undefined && a.week <= CUP_POOL.fromWeek ? milli(priced(CUP.entry, d)) : NaN)
    : NaN),
  workyard: (a, d, act) => {
    if ((Number.isFinite(act?.ts) && act.ts < (a.do === 'wall' ? WALL_FROM : WORKYARD_FROM)) || !workyardRefsOk(a)) return NaN;
    if ((a.do === 'post' || a.do === 'unpost') && Number.isFinite(act?.ts) && act.ts < FARM_SUMMON_AGAIN) return NaN;
    if (a.do === 'hire' && Number.isFinite(act?.ts) && act.ts >= HIRE_UNTIL) return NaN;
    if (a.do !== 'hire') return 0;
    return d.from !== 'war' ? milli(priced(WORKYARD.workerCost, d)) : NaN;
  },
  heroReroll: (a) => (a.free !== undefined ? (a.usd === 0 && freeRollSpent(a) ? 0 : NaN)
    : HERO_REROLL_USD.includes(a.usd) && HERO_REROLL_USD.includes(a.quote?.usd) && heroStakeQuoteOk(a.quote, a.quote.usd)
      && a.cot === a.quote.cot ? milli(a.quote.cot) : NaN),
  squire: (a, d, act) => {
    if (a.promo && d.from !== PAGE_PROMO.from) return NaN;
    if (a.promo && !(a.promo.pct === PAGE_PROMO.pct && Number.isFinite(a.promo.start) && a.promo.end === a.promo.start + PAGE_PROMO.hours * 3600e3
      && (!Number.isFinite(act?.ts) || (act.ts >= a.promo.start && act.ts < a.promo.end + SQUIRE_PROMO_GRACE_MS)))) return NaN;
    if (a.quote?.cot > 0 && !a.offer) {
      if (fieldsDue(act)) {
        const q = squireQuoteOk(a);
        if (q === false) return NaN;
        if (q === null) return undefined;
      }
      return milli(a.promo ? (a.promo.full === a.quote.cot ? pagePromoPrice(a.quote.cot) : NaN) : a.quote.cot);
    }
    if (!(a.usd?.usd > 0) || a.offer) return undefined;
    if (a.usd.price !== SQUIRE.usd) return NaN;
    const full = squireFullPrice(SQUIRE, 0, a.usd.usd);
    if (a.promo) return a.promo.full === full ? milli(pagePromoPrice(full)) : NaN;
    return milli(full);
  },
  castleBuy: (a, d, act) => {
    const c = Number.isSafeInteger(a.tier) ? AUCTION_CASTLES[a.tier] : undefined;
    if (!c || d.from === 'war') return NaN;
    const full = castleFull(c, d, act);
    if (a.promo) return milli(priced(shopPromoPrice(a.promo, full, d, act, CASTLE_PROMO), d));
    for (const era of CASTLE_PRICE_BEFORE) {
      const old = Number.isFinite(act?.ts) && act.ts < era.cut ? milli(priced(spendBase(era.prices[a.tier]), d)) : null;
      if (old !== null && chargeOf(d) === old) return old;
    }
    return milli(priced(full, d));
  },
  boat: (a, d, act) => {
    const b = typeof a.tier === 'string' && Object.hasOwn(EXPEDITION.boats, a.tier) ? EXPEDITION.boats[a.tier] : undefined;
    if (!b || a.item !== `boat:${a.tier}`) return NaN;
    if (a.promo) return tenthEra(act, d, (k) => milli(priced(shopPromoPrice(a.promo, k * b.price, d, act, BOAT_PROMO), d)));
    const old = Object.hasOwn(BOAT_PRICE_BEFORE, a.tier) && Number.isFinite(act?.ts) && act.ts < BOAT_PRICE_CUT ? milli(priced(spendBase(BOAT_PRICE_BEFORE[a.tier]), d)) : null;
    return old !== null && chargeOf(d) === old ? old : tenthEra(act, d, (k) => milli(k * priced(b.price, d)));
  },
  horseBuy: (a, d) => (typeof a.rarity === 'string' && Object.hasOwn(HORSES, a.rarity) ? milli(priced(HORSES[a.rarity].price, d)) : NaN),
};

function shopPromoPrice(promo, full, d, act, rule) {
  const ok = promo.pct === rule.pct && promo.full === full && d.from === rule.from && Number.isFinite(promo.start)
    && promo.end === promo.start + rule.hours * 3600e3 && (!Number.isFinite(act?.ts) || (act.ts >= promo.start && act.ts < promo.end + SQUIRE_PROMO_GRACE_MS));
  return ok ? (full * (100 - rule.pct)) / 100 : NaN;
}
const BOAT_PRICE_CUT = Date.UTC(2026, 10, 25);
const BOAT_PRICE_BEFORE = Object.freeze({ epic: 100000, legendary: 400000, mythic: 1500000 });
export const CASTLE_PRICE_DROP_FROM = CASTLE_PRICE_DROP_AT;
const CASTLE_ORDER_GRACE_MS = 30 * 60e3;
function castleFull(c, d, act) {
  const at = Number.isFinite(act?.ts) ? act.ts : Infinity;
  const before = castlePriceAt(c, CASTLE_PRICE_DROP_FROM - 1);
  if (at >= CASTLE_PRICE_DROP_FROM && at < CASTLE_PRICE_DROP_FROM + CASTLE_ORDER_GRACE_MS && d.chain?.amount !== undefined
    && chargeOf(d) === milli(priced(before, d))) return before;
  return castlePriceAt(c, at);
}
const CASTLE_PRICE_BEFORE = Object.freeze([
  { cut: Date.UTC(2026, 10, 14), prices: [1800000, 6000000, 13500000, 24000000, 37500000, 54000000] },
  { cut: Date.UTC(2026, 10, 14), prices: [1800000, 4500000, 8000000, 12500000, 18000000, 25000000] },
  { cut: Date.UTC(2026, 10, 18), prices: [1800000, 3600000, 4900000, 6200000, 7600000, 8700000] },
]);

const PAY_POCKET = { wallet: 'bot', chest: 'chest', war: 'warBal' };

const SOLANA_SIG = /^[1-9A-HJ-NP-Za-km-z]{64,88}$/;
const CHARGE_KEYS = ['bot', 'chest', 'war', 'warBal', 'sales'];

function chargeOf(d) {
  const delta = d.delta || {};
  if (Object.entries(delta).some(([k, v]) => v && !CHARGE_KEYS.includes(k))) return NaN;
  const moves = CHARGE_KEYS.map((k) => [k, delta[k] || 0]).filter(([, v]) => v);
  if (d.chain?.lamports !== undefined) return NaN;
  if (d.chain?.amount !== undefined) return d.from === 'wallet' && SOLANA_SIG.test(String(d.chain.sig)) && !moves.length ? d.chain.amount : NaN;
  if (d.from === 'card') {
    const c = d.refs?.cards;
    const n = (v) => Number.isSafeInteger(v) && v >= 0;
    return d.kind === 'summon' && !moves.length && c && n(c.invite) && n(c.stake) && c.invite + c.stake === d.refs.n ? 0 : NaN;
  }
  if (moves.some(([k, v]) => v > 0 || k !== PAY_POCKET[d.from])) return NaN;
  return -moves.reduce((t, [, v]) => t + v, 0);
}

const priceEras = (d) => (d.balance === undefined ? [d, { ...d, atFactor1: true }]
  : PRE_PRICE_FACTOR_BALANCES.has(d.balance) ? [{ ...d, atFactor1: true }] : [d]);

export function priceOk(act, era = eraIn(null, act)) {
  const d = dataOf(act);
  const kind = d.kind ?? act?.kind;
  const rule = Object.hasOwn(PRICES, kind) ? PRICES[kind] : null;
  if (!rule || d.stage !== 'act' || d.v !== 2) return null;
  const charged = chargeOf(d);
  if (era === 'bad') return false;
  if (d.index !== undefined && !(Number.isFinite(act?.ts) && act.ts < FIXED_PRICES_FROM) && d.index?.charge !== 1) return false;
  const eras = era === 'new' ? [d] : era === 'old' ? [{ ...d, atFactor1: true }] : [d, { ...d, atFactor1: true }];
  let unknown = true;
  for (const e of eras) {
    let want;
    try { want = rule(d.refs || {}, e, act); } catch { return false; }
    if (want === undefined) continue;
    unknown = false;
    if (Number.isSafeInteger(want) && charged === want) return true;
  }
  return unknown ? null : false;
}

export const USD_DAY_CACHE_MS = 10 * 60e3;
export const USD_PUBLISH_SLACK_MS = 60e3;

const USD_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const dayAfter = (day) => new Date(Date.parse(`${day}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);

export async function checkUsdRef(usd, ts, getDay, maxDays) {
  const day = typeof usd?.day === 'string' && USD_DAY_RE.test(usd.day) ? usd.day : null;
  if (!day || !Number.isFinite(ts)) return 'bad';
  const age = usdRefAge(day, ts);
  if (!(age >= 0 && age <= maxDays)) return 'bad';
  if (typeof getDay !== 'function') return 'wait';
  const read = async (d) => {
    const r = await getDay(d);
    return r && typeof r === 'object' ? r : null;
  };
  let rec;
  try { rec = await read(day); } catch { return 'wait'; }
  if (!rec) return 'bad';
  const { hash, anchorTx, ...body } = rec;
  if (typeof hash !== 'string' || hash !== usd.hash || rec.day !== day) return 'bad';
  if (toHex(await sha256(utf8(JSON.stringify(body)))) !== hash) return 'bad';
  if (rec.held != null || rec.avgUsd !== usd.usd) return 'bad';
  if (Number(rec.publishedAt) > ts + USD_PUBLISH_SLACK_MS) return 'bad';
  const entryDay = new Date(ts).toISOString().slice(0, 10);
  for (let d = day; d < entryDay;) {
    d = dayAfter(d);
    let next;
    try { next = await read(d); } catch { return 'wait'; }
    const clean = next && next.held == null && Number(next.avgUsd) > 0;
    const inForce = !(Number(next?.publishedAt) > ts - USD_DAY_CACHE_MS);
    if (clean && inForce) return 'bad';
  }
  return 'ok';
}

const GRANT_SCALE = 1000;
const isAmount = (x) => Number.isSafeInteger(x) && x >= 0;

function bolsaPart(fv) {
  if (!fv || typeof fv !== 'object') return NaN;
  const parts = Array.isArray(fv.parts) ? fv.parts : [fv];
  return parts.filter((p) => p?.program === 'bolsa').reduce((t, p) => t + (isAmount(p.amount) ? p.amount : NaN), 0);
}

function grantVoided(x) {
  const fv = dataOf(x).refs?.farmVoid;
  if (fv === undefined) return false;
  const parts = fv && typeof fv === 'object' && Array.isArray(fv.parts) ? fv.parts : [fv];
  return !parts.length || parts.some((p) => p?.program !== 'referral');
}

export const GRANT_CHECKED = new Set(['grantPay', 'grantVoid', 'withdraw', 'withdrawEarly']);

const ACT_CREDIT_KINDS = new Set(['mail', 'passLevel', 'castleBuyback', 'vigilEntry', 'port']);

export const PORT_FROM = PORT.from;

export const PORT_GEAR_FROM = PORT.eras[1].from;

export { PORT_HARD_FROM };

const pickedIds = (ids, n) => Array.isArray(ids) && ids.length === n && ids.every(isId) && new Set(ids).size === n;

function portHorsesWhy(x, r, good, entries) {
  if (!pickedIds(r.horsesIn, good.n)) return 'rule';
  const { faults, rows: span } = horsesHeld(x, entries || [], r.horsesIn, good.rarity);
  if (faults.length && faults.some((f) => f !== 'none')) return faults.includes('gone') ? 'duplicate' : 'rule';
  const ids = new Set(r.horsesIn), rows = span.filter((y) => !hiddenRow(y) && !maskedRow(y) && dataOf(y).stage === 'act');
  const warBreeds = new Set(rows.filter((y) => y.kind === 'horseBreed' && y.ts >= PORT_HARD_FROM && dataOf(y).from === 'war').map((y) => dataOf(y).actionId));
  return rows.some((y) => {
    const g = dataOf(y).refs || {};
    return (y.kind === 'horseBirth' && ids.has(g.horse) && (g.war === true || warBreeds.has(g.send))) || (y.kind === 'marketBuy' && ids.has(g.got) && g.goods?.horse?.war === true);
  }) ? 'rule' : null;
}

function portPiecesWhy(x, r, good, entries) {
  const ids = r.piecesIn, slots = r.slotsIn, jewel = good.kind === 'jewel';
  if (!pickedIds(ids, good.n)) return 'rule';
  if (!Array.isArray(slots) || slots.length !== ids.length || !slots.every((s) => (jewel ? Object.hasOwn(JEWELRY, s) : SET_SLOTS.includes(s)))) return 'rule';
  const span = gearSpan(entries || [], x.seq);
  if (span && !span.all.some((y) => y.seq < x.seq && hiddenRow(y))) {
    const { exits } = span.held ??= gearWithoutOrigin(span.all);
    if (ids.some((id) => (exits.get(id) || []).some((y) => y.proven && y.out < x.seq && y.back > x.seq))) return 'duplicate';
  }
  if (gearPiecesGivenOk(x, entries, (i) => slots[i], { rarity: good.rarity, ...(jewel ? {} : { tier: 0 }) }, ids, true) === false) return 'rule';
  const { rows, told } = spanTold(entries || [], x.seq);
  if (!told) return null;
  const known = new Map(), listings = new Map();
  for (const y of rows) noteRarities(y, known, listings);
  return ids.some((id) => typeof known.get(id) === 'string' && known.get(id) !== good.rarity) ? 'rule' : null;
}

function portWhy(x, d, entries) {
  const r = d.refs;
  if (d.stage !== 'act' || !plainObj(r) || !Number.isFinite(x.ts) || x.ts < PORT_FROM) return 'rule';
  const orders = portOrders(x.ts);
  if (r.ship !== portShip(x.ts) || !Number.isSafeInteger(r.order) || r.order < 0 || r.order >= orders.length) return 'rule';
  const good = orders[r.order];
  if (!plainObj(r.good) || Object.keys(r.good).length !== Object.keys(good).length || Object.keys(good).some((k) => r.good[k] !== good[k])) return 'rule';
  if (d.from !== undefined || d.draw || d.chain || !movesExactly(d, { chest: milli(portPay(x.ts)[r.order]) })) return 'amount';
  const { span } = sinceWipe(entries || [], x.seq, RESET_KINDS);
  if (span.some((y) => y.kind === 'port' && y.redacted !== true && dataOf(y).refs?.ship === r.ship)) return 'duplicate';
  if (good.kind !== 'horse' && r.horsesIn !== undefined) return 'rule';
  if (good.kind === 'gear' || good.kind === 'jewel') return portPiecesWhy(x, r, good, entries);
  if (r.piecesIn !== undefined || r.slotsIn !== undefined) return 'rule';
  return good.kind === 'horse' ? portHorsesWhy(x, r, good, entries) : null;
}
const PORT_WHY = 'goods sold not provable';

export const ARK_CATALOG = Object.freeze({
  crest: { sol: 0.2, credit: 20000 }, crown: { sol: 0.65, credit: 60000 }, throne: { sol: 2, credit: 150000 },
  emperor: { sol: 9.6, credit: 200000 }, emperorhalf: { usd: 350, credit: 10000 }, emperor2: { usd: 700, credit: 20000 },
});

const BEGINNER_USD = Object.freeze({ 1: 25, 2: 50, 3: 75 });
const BEGINNER_CAP = 1;
const NOVICE_USD = Object.freeze({ 1: 70, 2: 175 });
const PASS_SOL = 1;
export const DUNGEON_AUTO_SOL = 0.4;
export const DUNGEON_AUTO_FROM = Date.UTC(2026, 11, 7, 18);
export const DUNGEON_AUTO_DAYS_FROM = Date.UTC(2026, 11, 8, 9);

export const FARM_AUTO_SOL = 0.4;
export const FARM_AUTO_FROM = Date.UTC(2026, 11, 7, 16, 0);
export const FARM_AUTO_DAYS_FROM = Date.UTC(2026, 11, 8, 9, 0);
export const FARM_COOK_HALF_FROM = Date.UTC(2026, 11, 9, 15, 0);
export const FARM_COOK_48_FROM = Date.UTC(2026, 11, 28, 15, 0);

const movesNothing = (d) => !Object.values(plainObj(d.delta) ? d.delta : {}).some((v) => v);

const solPaid = (d, sol) => d.from === 'wallet' && movesNothing(d) && d.chain?.amount === undefined && SOLANA_SIG.test(String(d.chain?.sig))
  && Number.isSafeInteger(d.chain.orderSeq) && d.chain.orderSeq > 0 && d.chain.lamports === Math.round(sol * 1e9);

const quotePaid = (d, usd) => {
  const r = d.refs || {};
  return d.from === 'wallet' && movesNothing(d) && d.chain?.lamports === undefined && SOLANA_SIG.test(String(d.chain?.sig)) && Number.isSafeInteger(r.cot) && r.cot > 0
    && r.quote?.cot === r.cot && heroStakeQuoteOk(r.quote, usd) && d.chain?.amount === milli(r.cot) && r.usd === usd;
};

const SOL_AUCTION_KINDS = new Set(['auctionBid', 'auctionRefund', 'auctionMint']);

export const SEA_HUNT_FROM = Date.UTC(2026, 11, 13, 12, 0);

const GRANT_ACT_KINDS = new Set(['wheel', 'wlPromo', 'pvpArk', 'beginnerArk', 'arkBuy', 'arkOpen', 'offer', 'auctionMint', 'noviceBox', 'passBuy', 'summon', 'dungeonAuto', 'farmAutoBuy', 'cupWeek', 'horseBet', 'duel', 'horseBreed', 'heroStake', 'joust', 'seaHunt', 'pvpReroll']);

function pvpRerollDayWhy(e, d, entries) {
  const r = d.refs || {};
  if (r.paid !== true || !Number.isFinite(e.ts)) return null;
  const { span, whole } = sinceWipe(entries, e.seq, RESET_KINDS);
  let n = 0;
  let told = whole;
  for (const y of span) {
    if (!(e.ts - y.ts < 864e5)) { told = true; break; }
    if (hiddenRow(y) || y.kind === 'accountMoveIn' || y.kind === 'accountMoveOut') return null;
    if (y.kind !== 'pvpReroll') continue;
    if (maskedRow(y) || y.redacted === true) return null;
    const yd = dataOf(y);
    if (yd.stage === 'act' && yd.refs?.paid === true && y.ts <= e.ts) n++;
  }
  if (!told) return null;
  if (n >= PVP.rerolls) return 'bound';
  const cost = PVP.rerollCost[Math.min(n, PVP.rerollCost.length - 1)];
  return [d, { ...d, atFactor1: true }].some((x) => milli(priced(cost, x)) === r.burned) ? null : 'price';
}

function heroStakeChainOk(e, entries) {
  const a = dataOf(e).refs || {};
  const raise = a.prev !== undefined;
  const { span, whole } = sinceWipe(entries || [], e.seq, RESET_KINDS);
  const cancelled = new Set(span.filter((y) => y.kind === 'heroStake' && !hiddenRow(y) && dataOf(y).stage === 'cancel').map((y) => dataOf(y).actionId));
  for (const y of span) {
    if (hiddenRow(y)) return null;
    if (y.kind !== 'heroStake' && y.kind !== 'heroUnstake') continue;
    if (maskedRow(y)) return null;
    const yd = dataOf(y);
    if (yd.stage !== 'act' || (y.kind === 'heroStake' && cancelled.has(yd.actionId))) continue;
    if (y.kind === 'heroUnstake') return !raise;
    const s = yd.refs || {};
    return raise && s.tier === a.prev && s.amount === a.had;
  }
  return whole ? !raise : null;
}

export const HORSE_FEE_FROM = Date.UTC(2026, 10, 28, 17, 0);

export const NOVICE_ONE_FROM = Date.UTC(2026, 11, 4, 14, 0);

export const DUEL_DAY_FROM = Date.UTC(2026, 11, 5);

function lotFallbackOk(item, fb, ts, run) {
  if (fb === undefined) return 0;
  if (!plainObj(fb) || Object.keys(fb).length !== 1) return null;
  if (item?.kind === 'boat' && Object.hasOwn(EXPEDITION.boats, item.tier) && fb.boat === boatLotPrice(item.tier, Number(String(run).split('@')[1]))) return fb.boat;
  if (item?.kind === 'squire' && fb.squire === SQUIRE_LIST_BASE) return fb.squire;
  const castle = item?.kind === 'castle' && Number.isInteger(item.tier) ? AUCTION_CASTLES[item.tier - 1] : undefined;
  if (castle && fb.castle === castlePriceAt(castle, Number.isFinite(ts) ? ts : Infinity)) return fb.castle;
  return null;
}

export function grantActWhy(e, d, entries, era = (x) => stampEra(x, entries)) {
  if (!GRANT_ACT_KINDS.has(e.kind)) return null;
  const r = d.refs || {};
  const earlier = (same) => {
    const { span } = sinceWipe(entries, e.seq);
    const cancelled = (id) => span.some((x) => !hiddenRow(x) && dataOf(x).actionId === id && dataOf(x).stage === 'cancel');
    return span.filter((x) => x.kind === e.kind && !hiddenRow(x) && dataOf(x).stage === 'act' && !cancelled(dataOf(x).actionId) && same(dataOf(x).refs || {})).length;
  };
  const ark = Object.hasOwn(ARK_CATALOG, r.tier) ? ARK_CATALOG[r.tier] : null;
  switch (e.kind) {
    case 'wheel': return !movesNothing(d) ? 'price' : wheelFreeTwin(e, d, entries) || wheelBoughtOk(e, d, entries) === false ? 'bound' : null;
    case 'wlPromo': return !movesNothing(d) ? 'price' : earlier(() => true) ? 'bound' : null;
    case 'pvpReroll': return pvpRerollDayWhy(e, d, entries);
    case 'summon': return d.from === 'card' && summonCardsOk(e, d, entries) === false ? 'bound' : null;
    case 'pvpArk': return !quotePaid(d, PVP_ARK.usd) ? 'price' : earlier(() => true) >= PVP_ARK.cap ? 'bound' : null;
    case 'noviceBox': {
      const usd = Object.hasOwn(NOVICE_USD, r.tier) ? NOVICE_USD[r.tier] : undefined;
      if (!usd || !quotePaid(d, usd)) return 'price';
      return e.ts >= NOVICE_ONE_FROM && earlier((y) => y.tier === r.tier) >= 1 ? 'bound' : null;
    }
    case 'heroStake': return heroStakeChainOk(e, entries) === false ? 'bound' : null;
    case 'joust': {
      if (r.queue === 'join' && Array.isArray(r.squad) && (heroIdsOf(r.squad).length !== r.squad.length || heroesHeldOk(heroIdsOf(r.squad), e.seq, entries) === false)) return 'bound';
      const rows = r.queue === 'join' ? r.squad : r.team;
      return Array.isArray(rows) && !mint200ToldOk(rows.map((x) => [x?.[0], x?.[3] === MINT200.id]), e, entries) ? 'bound' : null;
    }
    case 'horseBreed': {
      if (d.stage !== 'act' || !(e.ts >= HORSE_FEE_FROM) || d.from === undefined) return null;
      const base = priced(Object.hasOwn(HORSE_BREED_FEE, r.rarity) ? HORSE_BREED_FEE[r.rarity] : 0, d);
      const charged = chargeOf(d);
      const fits = (fee) => Array.from({ length: 11 }, (_, k) => milli(fee) * 2 ** k).includes(charged);
      return base > 0 && (chargedBefore(e, TENTH_PRICES_UNTIL, BREED_MS) ? [10 * base, base] : [base]).some(fits) ? null : 'price';
    }
    case 'duel': {
      if (r.match !== undefined || !(e.ts >= DUEL_DAY_FROM)) return null;
      const day = Math.floor(e.ts / 864e5);
      let sure = 0;
      for (const x of sinceWipe(entries, e.seq).span) {
        if (x.kind !== 'duel' || x.redacted === true) continue;
        const y = dataOf(x);
        if (y.stage === 'reveal' && y.refs?.day === day && y.refs.draw !== true) sure++;
      }
      return sure >= DUEL_QUEUE.perDay ? 'bound' : null;
    }
    case 'cupWeek': return earlier((y) => y.week === r.week) >= 1 ? 'bound' : null;
    case 'horseBet': {
      const { span } = sinceWipe(entries, e.seq);
      const day = span.filter((x) => x.kind === 'horseBet' && !hiddenRow(x) && !maskedRow(x) && dataOf(x).stage === 'act' && dataOf(x).refs?.day === r.day);
      const staked = day.reduce((s, x) => s + (Number.isSafeInteger(dataOf(x).refs.amount) ? dataOf(x).refs.amount : 0), 0);
      return day.length + 1 > BET.tickets || staked + (r.amount || 0) > BET.max ? 'bound' : null;
    }
    case 'seaHunt':
      if (!movesNothing(d)) return 'price';
      return !(e.ts >= SEA_HUNT_FROM) || !huntBoatOk(r.boat) || r.event !== huntEvent(e.ts) || !huntOpen(e.ts) || earlier((y) => y.event === r.event) >= 1 || voyageBoatHeldOk(e, entries) === false ? 'bound' : null;
    case 'beginnerArk': {
      const usd = Number.isInteger(r.tier) && Object.hasOwn(BEGINNER_USD, r.tier) ? BEGINNER_USD[r.tier] : undefined;
      return !usd || !quotePaid(d, usd) ? 'price' : earlier((y) => y.tier === r.tier) >= BEGINNER_CAP ? 'bound' : null;
    }
    case 'arkBuy':
      if (!ark) return 'price';
      if (ark.usd) return quotePaid(d, ark.usd) ? null : 'price';
      return d.from === 'wallet' && movesNothing(d) && d.chain?.amount === undefined && r.sol === ark.sol && d.chain?.lamports === Math.round(ark.sol * 1e9)
        && SOLANA_SIG.test(String(d.chain.sig)) && Number.isSafeInteger(d.chain.orderSeq) && d.chain.orderSeq > 0
        && (r.investLamports === undefined || r.investLamports === d.chain.lamports) ? null : 'price';
    case 'arkOpen': {
      const sq = r.fallback?.squire;
      if (!ark || r.credit !== ark.credit || (sq !== undefined && sq !== 0 && sq !== SQUIRE_LIST_BASE)) return 'price';
      if (sq !== undefined) {
        const items = Array.isArray(r.items) ? r.items : [];
        if (kitItemsOk('arkOpen', r.tier, r.items, e.ts) === false) return 'price';
        const worth = items.filter((it) => it?.kind === 'squire').map((it) => (Number.isSafeInteger(it.fallback) && it.fallback >= 0 ? it.fallback : SQUIRE_LIST_BASE));
        if (!worth.includes(sq)) return 'price';
      }
      const want = milli(ark.credit + (sq || 0));
      const delta = plainObj(d.delta) ? d.delta : {};
      if ((delta.warBal || 0) !== want || !Object.entries(delta).every(([k, v]) => !v || k === 'warBal')) return 'price';
      { const b = arkOpenBound(e, r, entries); return b === 'untold' ? 'untold' : b ? 'bound' : null; }
    }
    case 'offer': {
      const p = PROMOS.find((x) => x.id === r.offer);
      const cur = p?.steps?.[r.step];
      const v1 = Number.isFinite(e.ts) && e.ts < OFFER_USD_FROM ? OFFER_V1[r.offer]?.[r.step] : undefined;
      const step = cur && v1 !== undefined ? { ...cur, ...v1 } : cur;
      if (!step) return null;
      if (earlier((y) => y.offer === r.offer) >= p.limit || (p.first && earlier(() => true))) return 'bound';
      if (offerStepOk(e, r, p, entries) === false) return 'bound';
      if (step.sol) return solPaid(d, step.sol) ? null : 'price';
      if (step.usd) return quotePaid(d, step.usd) && r.price === r.cot ? null : 'price';
      if (r.usd !== undefined) return 'price';
      const charged = chargeOf(d);
      const er = era(e);
      if (er === 'bad') return 'stamp';
      return (er === 'new' ? [d] : er === 'old' ? [{ ...d, atFactor1: true }] : priceEras(d)).some((x) => { const want = priced(step.price, x); return r.price === want && charged === milli(want); }) ? null : 'price';
    }
    case 'passBuy': return solPaid(d, PASS_SOL) ? null : 'price';
    case 'dungeonAuto': return !solPaid(d, DUNGEON_AUTO_SOL) || (Number.isFinite(e.ts) && e.ts < DUNGEON_AUTO_FROM) ? 'price'
      : (Number.isFinite(e.ts) && e.ts >= DUNGEON_AUTO_DAYS_FROM) ? null : earlier(() => true) ? 'bound' : null;
    case 'farmAutoBuy': return !solPaid(d, FARM_AUTO_SOL) || (Number.isFinite(e.ts) && e.ts < FARM_AUTO_FROM) ? 'price'
      : !(Number.isFinite(e.ts) && e.ts >= FARM_AUTO_DAYS_FROM) && earlier(() => true) ? 'bound' : null;
    case 'auctionMint': {
      if (r.item === undefined) return null;
      const back = plainObj(r.item) ? lotFallbackOk(r.item, r.fallback, e.ts, r.run) : null;
      if (back === null || r.letter !== undefined) return 'price';
      const delta = plainObj(d.delta) ? d.delta : {};
      return (delta.warBal || 0) === milli(back) && Object.entries(delta).every(([k, v]) => !v || k === 'warBal' || v < 0) ? null : 'price';
    }
    default: return null;
  }
}

export { OFFER_USD_FROM };

const v1 = (...xs) => xs.map((x) => (typeof x === 'object' ? { ...x, usd: undefined } : { price: x, usd: undefined }));
export const OFFER_V1 = Object.freeze({
  welcome_satchel: v1(39600),
  raven_flock: v1(74000),
  verdant_coffer: v1(51600),
  azure_coffer: v1(111600),
  four_banners: v1(1676000),
  oath_ladder: v1(46800, 134800, 290400, 618800, 1528000),
  season_steps: v1(9500, 18000, 25500, 32000, 37500, { sol: 0.275, price: 1100000 }, { sol: 0.74, price: 2960000 }),
});

export function offerStepOk(e, r, p, entries) {
  const last = p.steps.length - 1;
  if (!Number.isInteger(r.step)) return false;
  if (!last) return r.step === 0;
  const back = (entries || []).filter((x) => x.seq < e.seq).sort((a, b) => b.seq - a.seq);
  let n = 0;
  let next = e.seq;
  for (const x of back) {
    if (x.seq !== next - 1) return null;
    next = x.seq;
    if (x.kind === 'account_reset') return r.step === Math.min(n, last);
    if (x.kind !== 'offer') continue;
    if (hiddenRow(x) || maskedRow(x)) return null;
    const y = dataOf(x);
    if (y.stage === 'act' && y.refs?.offer === r.offer) n += 1;
  }
  return next === 1 ? r.step === Math.min(n, last) : null;
}

function arkOpenBound(e, r, entries) {
  const readable = (x) => x.seq < e.seq && !hiddenRow(x) && !maskedRow(x) && dataOf(x).stage === 'act';
  if (entries.some((x) => x.kind === 'arkOpen' && readable(x) && dataOf(x).refs?.ark === r.ark)) return true;
  const buy = entries.find((x) => x.kind === 'arkBuy' && readable(x) && dataOf(x).actionId === r.ark);
  if (buy) return dataOf(buy).refs?.tier !== r.tier || r.buyHash !== buy.hash;
  return entries.some((x) => x.seq < e.seq && (x.kind === 'arkOpen' || x.kind === 'arkBuy') && maskedRow(x)) ? 'untold' : false;
}

const wheelFrees = (r) => (Array.isArray(r?.spins) ? r.spins.filter((p) => p === false).length : r?.paid === false ? 1 : 0);

export function wheelFreeTwin(e, d, entries) {
  const r = d.refs || {};
  const free = wheelFrees(r);
  if (Array.isArray(r.spins) && (free > 1 || (free === 1 && r.spins[0] !== false))) return true;
  if (!free) return false;
  const day = Math.floor(e.ts / 864e5);
  let next = e.seq;
  for (const x of (entries || []).filter((y) => y.seq < e.seq).sort((a, b) => b.seq - a.seq)) {
    if (x.seq !== next - 1 || x.kind === 'account_reset') return false;
    next = x.seq;
    if (Math.floor(x.ts / 864e5) !== day) {
      if (!(x.ts >= day * 864e5 - 3600e3)) return false;
      continue;
    }
    if (x.kind !== 'wheel' || hiddenRow(x) || maskedRow(x)) continue;
    const y = dataOf(x);
    if (y.stage === 'act' && wheelFrees(y.refs) > 0) return true;
  }
  return false;
}

function sinceFresh(entries, seq) {
  const out = [];
  let next = seq;
  for (const x of (entries || []).filter((y) => y.seq < seq).sort((a, b) => b.seq - a.seq)) {
    if (x.seq !== next - 1) return null;
    if (x.kind === 'account_reset') return out.reverse();
    out.push(x);
    next = x.seq;
  }
  return next === 1 ? out.reverse() : null;
}

const wheelPaids = (r) => (Array.isArray(r?.spins) ? r.spins.filter((p) => p === true).length : r?.paid === true ? 1 : r?.paid === false ? 0 : null);
const kitSpins = (items) => (Array.isArray(items) ? items.reduce((t, it) => t + (it?.kind === 'spins' && Number.isSafeInteger(it.n) && it.n > 0 ? it.n : 0), 0) : 0);
const ARK_BUY_DELIVERED_UNTIL = Date.parse('2026-11-16T12:35:18Z') + 24 * 3600e3;

export function wheelBoughtOk(e, d, entries) {
  const take = wheelPaids(d.refs);
  if (take === 0) return true;
  if (take === null) return null;
  const span = sinceFresh(entries, e.seq);
  if (!span) return null;
  let left = 0;
  for (const x of span) {
    if (x.kind !== 'spinBuy' && x.kind !== 'arkOpen' && x.kind !== 'arkBuy' && x.kind !== 'wheel') continue;
    if (hiddenRow(x) || maskedRow(x)) return null;
    const y = dataOf(x);
    if (y.stage !== 'act') continue;
    const r = y.refs || {};
    if (x.kind === 'spinBuy') {
      if (!Number.isSafeInteger(r.n) || r.n < 0) return null;
      if (priceOk(x) === true) left += r.n;
    } else if (x.kind === 'arkOpen') left += kitSpins(r.items);
    else if (x.kind === 'arkBuy') {
      if (kitSpins(r.items) && !(x.ts >= ARK_BUY_DELIVERED_UNTIL)) return null;
    } else {
      const n = wheelPaids(r);
      if (n === null) return null;
      left -= n;
    }
  }
  return take <= left;
}

const wholeCount = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : null);
const CARDS_LEDGER_FROM = Date.parse('2026-11-11T09:06:38Z') + 24 * 3600e3;

const CARD_CREDIT_KINDS = new Set(['inviteCommission', 'inviteMilestone', 'stake', 'unstake', 'stakeMove', 'stakeYield']);
export function summonCardsOk(e, d, entries) {
  const c = d.refs?.cards;
  const n = wholeCount(d.refs?.n);
  if (!c || n === null) return false;
  const span = sinceFresh(entries, e.seq);
  if (!span) return null;
  const first = span[0] || e;
  if (first.seq === 1 && !(first.ts >= CARDS_LEDGER_FROM)) return null;
  let cards = 0;
  let stake = 0;
  for (const x of span) {
    const card = x.kind === 'summon' || CARD_CREDIT_KINDS.has(x.kind) || x.kind === 'accountMoveOut';
    if (x.kind === 'accountMoveIn') return null;
    if (!card) continue;
    if (hiddenRow(x) || maskedRow(x)) return null;
    const y = dataOf(x);
    const r = y.refs || {};
    if (x.kind === 'accountMoveOut') {
      const k = r.yield?.cards === undefined ? 0 : wholeCount(r.yield.cards);
      if (k === null) return null;
      cards += k;
      stake += k;
      continue;
    }
    if (y.stage !== 'act') continue;
    if (x.kind === 'summon') {
      if (y.from !== 'card') continue;
      const m = wholeCount(r.n);
      if (m === null || m > cards) return null;
      const inv = Math.min(m, cards - stake);
      cards -= m;
      stake -= m - inv;
      continue;
    }
    const k = r.cards === undefined ? 0 : wholeCount(r.cards);
    if (k === null) return null;
    cards += k;
    if (x.kind !== 'inviteCommission' && x.kind !== 'inviteMilestone') stake += k;
  }
  const inv = Math.min(n, cards - stake);
  return n <= cards && c.invite === inv && c.stake === n - inv && (c.left === undefined || c.left === cards - n);
}

export function chainSigReused(e, d, entries) {
  const sig = d.chain?.sig;
  if (d.stage !== 'act' || typeof sig !== 'string' || !SOLANA_SIG.test(sig)) return false;
  return (entries || []).some((x) => x.seq < e.seq && !hiddenRow(x) && !maskedRow(x) && dataOf(x).stage === 'act' && dataOf(x).actionId !== d.actionId
    && dataOf(x).chain?.sig === sig && (x.kind === 'migrate') === (e.kind === 'migrate'));
}

export function actionIdReused(e, d, entries) {
  if (d.stage !== 'act' || typeof d.actionId !== 'string' || !d.actionId || e.kind === 'heroDeath') return false;
  const sameCommit = (x) => {
    if (x.ts !== e.ts) return false;
    const between = entries.filter((y) => y.seq > x.seq && y.seq < e.seq);
    const readable = between.filter((y) => !hiddenRow(y) && !maskedRow(y));
    if (readable.some((y) => dataOf(y).actionId !== d.actionId)) return false;
    return readable.length === e.seq - x.seq - 1 ? true : null;
  };
  let unknown = false;
  for (const x of entries || []) {
    if (!(x.seq < e.seq && x.kind === e.kind && !hiddenRow(x) && !maskedRow(x) && dataOf(x).stage === 'act' && dataOf(x).actionId === d.actionId)) continue;
    const same = sameCommit(x);
    if (same === false) return true;
    if (same === null) unknown = true;
  }
  return unknown ? null : false;
}

export async function checkGrant(e, d, opts = {}, entries = []) {
  const g = await grantRule(e, d, opts, entries);
  return g === 'ok' && d.kind === 'grantPay' && grantPayHistoryOk(e, entries) === null ? null : g;
}

export function grantPayHistoryOk(e, entries) {
  const { span, whole, wipe } = sinceWipe(entries || [], e.seq, RESET_KINDS);
  const G = RECRUIT_GRANT;
  const DAY = 864e5;
  const r = dataOf(e).refs || {};
  const unread = (x) => hiddenRow(x) || (maskedRow(x) && (GRANT_CHECKED.has(x.kind) || x.kind === 'grantJoin' || x.kind === 'dailyChest'));
  const joins = span.filter((x) => x.kind === 'grantJoin' && !hiddenRow(x));
  if (joins.length > 1) return false;
  const join = joins[0];
  if (!join) return whole && wipe?.kind !== 'accountMoveIn' && !span.some(unread) ? false : null;
  if (maskedRow(join)) return null;
  const after = span.filter((x) => x.seq > join.seq);
  if (after.some((x) => !unread(x) && grantVoided(x))) return false;
  const opens = (k) => join.ts + (G.firstAfterDays + k * G.cycleDays) * DAY;
  if (!(e.ts >= opens(r.cycle) && e.ts < opens(r.cycle + 1))) return false;
  const open = after.some(unread);
  if (r.farmVoid !== undefined) return open ? null : true;
  const day = Math.floor(e.ts / DAY);
  const prevPay = after.filter((x) => x.seq < e.seq && x.kind === 'grantPay' && !unread(x) && dataOf(x).refs?.farmVoid === undefined).reduce((m, x) => Math.max(m, x.ts), -Infinity);
  const since = Number.isFinite(prevPay) ? Math.floor(prevPay / DAY) : -Infinity;
  const inWindow = (x) => Math.floor(x.ts / DAY) > Math.max(day - G.windowDays, since) && Math.floor(x.ts / DAY) <= day;
  const settled = new Set((entries || []).filter((x) => x.kind === 'dailyChest' && !hiddenRow(x) && (dataOf(x).stage === 'reveal' || dataOf(x).stage === 'cancel')).map((x) => dataOf(x).actionId));
  const chests = after.filter((x) => x.kind === 'dailyChest' && !unread(x) && dataOf(x).stage === 'act' && inWindow(x));
  if (chests.some((x) => !settled.has(dataOf(x).actionId))) return null;
  const days = new Set(chests.map((x) => Math.floor(x.ts / DAY)));
  if (after.some((x) => unread(x) && inWindow(x))) return null;
  if (!(days.size >= G.activeDays && r.activeDays === days.size)) return false;
  return open ? null : true;
}

async function grantRule(e, d, opts = {}, entries = []) {
  const r = d.refs || {};
  const chest = (n) => creditsExactly({ entry: e }, { chest: n });
  if (d.kind === 'grantVoid') {
    const fv = r.farmVoid;
    return fv?.program === 'bolsa' && isAmount(fv.amount) && chest(-fv.amount) ? 'ok' : 'bad';
  }
  if (d.kind === 'withdraw' || d.kind === 'withdrawEarly') {
    if (r.farmVoid === undefined) return null;
    const part = bolsaPart(r.farmVoid);
    if (r.from === 'sales') return isAmount(part) && isAmount(r.amount) && creditsExactly({ entry: e }, { chest: -part, sales: -r.amount }) ? 'ok' : 'bad';
    return isAmount(part) && isAmount(r.amount) && chest(-(r.amount + part)) ? 'ok' : 'bad';
  }
  if (d.kind !== 'grantPay') return null;
  if (!(Number.isSafeInteger(r.cycle) && r.cycle >= 0 && r.cycle < RECRUIT_GRANT.months)) return 'bad';
  if (entries.some((x) => x.seq < e.seq && x.kind === 'grantPay' && (dataOf(x).refs?.cycle === r.cycle || dataOf(x).actionId === d.actionId))) return 'bad';
  const hist = grantPayHistoryOk(e, entries);
  if (hist === false) return 'bad';
  if (r.farmVoid !== undefined) {
    const fv = r.farmVoid;
    const ok = fv?.program === 'bolsa' && isAmount(fv.amount) && r.amount === 0 && isAmount(r.released) && r.released <= fv.amount;
    return ok && chest(-(fv.amount - r.released)) ? 'ok' : 'bad';
  }
  const p = r.price || {};
  const px = p.usd;
  if (!(typeof px === 'number' && Number.isFinite(px) && px > 0) || !(r.amount > 0) || !isAmount(r.amount) || !isAmount(r.chestLeft)) return 'bad';
  if (r.amount !== payAmount(px, r.chestLeft + r.amount, GRANT_SCALE, 1)) return 'bad';
  if (r.usdCents !== usdCentsOf(r.amount, px, GRANT_SCALE) || r.usdMonth !== RECRUIT_GRANT.usdMonth) return 'bad';
  if (!chest(r.amount)) return 'bad';
  if (p.src === 'beta') return opts.mainnet !== true && px === RECRUIT_GRANT.betaUsdPx && p.day === undefined && p.dayHash === undefined ? 'ok' : 'bad';
  if (p.src !== 'index') return 'bad';
  const s = await checkUsdRef({ usd: px, day: p.day, hash: p.dayHash }, e.ts, opts.usdDay, RECRUIT_GRANT.priceMaxAgeDays);
  return s === 'bad' ? 'usdRef' : s;
}

export const checkSquireUsd = (usd, ts, getDay) => checkUsdRef(usd, ts, getDay, SQUIRE_USD_MAX_DAYS);

const passDrawCount = (items) => Math.max(1, (items || []).reduce((t, it) => t + (it.kind === 'summon' || it.kind === 'herobox' ? (it.n || 1) * 3 : 0), 0));

const itemsPaid = (items, d) => {
  const coins = (Array.isArray(items) ? items : []).reduce((t, it) => t + (it?.kind === 'chest' ? milli(Number(it.n) || 0) : 0), 0);
  return creditsExactly({ entry: { data: d || {} } }, coins ? { chest: coins } : {});
};

export const STATIC_RULES = {
  login: {
    check: (r, d, x, entries) => {
      if (!itemsPaid(r.items, d)) return false;
      if (!(Number.isSafeInteger(r.day) && r.day >= 1 && r.day <= LOGIN.length && json(LOGIN[r.day - 1]) === json(r.items))) return false;
      return !x || !entries || loginStreakOk(r.day, x, entries) !== false;
    },
  },
  first: {
    check: (r, d, x, entries) => {
      if (!itemsPaid(r.items, d)) return false;
      const f = FIRSTS.find((y) => y.id === r.first);
      const old = beforeJoustCut(x?.ts) && FIRSTS_BEFORE_CRY1260[r.first];
      if (!f || (json(f.items) !== json(r.items) && !(old && json(old) === json(r.items)))) return false;
      if (!x || !entries) return true;
      const { span, whole } = sinceWipe(entries, x.seq);
      const firsts = span.filter((y) => y.kind === 'first');
      if (firsts.some((y) => !hiddenRow(y) && dataOf(y).refs?.first === r.first)) return false;
      return whole && !firsts.some(hiddenRow) ? true : null;
    },
  },
  gearUpgradeSlotFix: {
    check: (r, d, x, entries) => (d?.stage === 'admin' && d.actionId === null ? gearUpSlotFixOk(r, x, entries) : false),
  },
  huntLive: {
    check: (r, d, x, entries) => {
      if (!(r.prev !== undefined && checkLive(r, PVP.share))) return false;
      if (!x || !entries) return true;
      const chain = huntLiveChainOk(x, r, entries);
      if (chain === false) return false;
      const cap = huntLiveCapOk(x, r, entries);
      return cap === false ? false : chain === null || cap === null ? null : true;
    },
  },
  marketSale: {
    check: (r, d, x, entries) => {
      const own = STATIC_RULES.marketSale.roi(r, d, x);
      const list = x && entries ? saleListOk(x, r, entries) : true;
      return own === false || list === false ? false : own === null || list === null ? null : true;
    },
    roi: (r, d, x) => (!(Number.isSafeInteger(x?.ts) && r.tax === Math.round(taxOf(r.price / 1000, x.ts) * 1000)) ? false : r.salesFree !== undefined
    ? r.walletBuy === undefined && Number.isSafeInteger(r.salesFree) && r.salesFree > 0 && Number.isSafeInteger(r.roiPass) && r.roiPass >= 0 && Number.isSafeInteger(r.price)
      && Number.isSafeInteger(r.tax) && r.tax >= 0 && r.salesFree === Math.min(r.price - r.tax, r.roiPass)
    : r.roiIn === undefined ? null : Number.isSafeInteger(r.roiIn) && Number.isSafeInteger(r.roiPass) && r.roiPass >= 0 && Number.isSafeInteger(r.price) && Number.isSafeInteger(r.tax) && r.tax >= 0 && r.roiIn === Math.min(r.price - r.tax, r.roiPass)),
  },
  marketBuy: {
    check: (r, d, x) => {
      const ended = d?.from === 'wallet' && Number.isSafeInteger(x?.ts) && !marketSpentAt(x.ts);
      if (ended || r.noInvest !== undefined) {
        return ended && r.noInvest === true && r.roiInv === 0 && (r.inviteLink === undefined || r.inviteLink === true)
          && [r.p2p, r.salesOff, r.roiRecycled, r.roiOut].every((v) => v === undefined) && r.roiPass === 0
          && Number.isSafeInteger(r.price) && r.price > 0 && r.roiTax === Math.round(taxOf(r.price / 1000, x.ts) * 1000);
      }
      if (r.inviteLink !== undefined && (r.inviteLink !== true || r.roiInv === undefined)) return false;
      if (r.p2p !== undefined && (r.p2p !== true || r.roiInv === undefined || r.inviteLink !== undefined
        || !Number.isSafeInteger(r.salesOff) || r.salesOff < 0)) return false;
      if (r.p2p === undefined && r.salesOff !== undefined) return false;
      if (r.roiRecycled !== undefined && (r.p2p !== true || !Number.isSafeInteger(r.roiRecycled) || r.roiRecycled < 0)) return false;
      if (r.roiOut === undefined) return null;
      if (r.roiInv !== undefined) {
        const ts = x?.ts;
        const inv = r.inviteLink === true ? 0 : r.p2p === true ? r.price - r.salesOff - (r.roiRecycled || 0) : r.price;
        return d?.from === 'wallet' && Number.isSafeInteger(r.price) && r.price > 0 && r.roiInv === inv && r.roiInv >= 0
          && Number.isSafeInteger(ts) && r.roiTax === Math.round(taxOf(r.price / 1000, ts) * 1000)
          && Number.isSafeInteger(r.roiPass) && r.roiPass >= 0 && r.roiOut === Math.max(0, Math.min(r.price - r.roiTax, r.roiPass));
      }
      return Number.isSafeInteger(r.roiOut) && r.roiOut > 0 && r.roiOut === r.price && (r.roiPass === undefined || (Number.isSafeInteger(r.roiPass) && r.roiPass >= 0));
    },
  },
};

function rewardTwin(e, d, entries) {
  if ((e.kind !== 'first' && e.kind !== 'login') || !(e.ts >= TWINS_FROM)) return false;
  const day = (t) => new Date(t).toISOString().slice(0, 10);
  if (e.kind === 'first' && d.refs?.first === undefined) return false;
  return sinceWipe(entries, e.seq).span.some((x) => x.kind === e.kind && x.redacted !== true && Number.isFinite(x.ts)
    && (e.kind === 'first' ? dataOf(x).refs?.first === d.refs.first : day(x.ts) === day(e.ts)));
}

const movesExactly = (d, want) => creditsExactly({ entry: { data: d || {} } }, want);

export const MARKET_CHAIN_AMOUNT_FROM = Date.UTC(2026, 10, 15);

export const STATIC_PAID = {
  schoolPay: (r, d) => Number.isSafeInteger(r.due) && r.due > 0 && Number.isSafeInteger(r.chest) && r.chest >= 0
    && roiBoundsOk({ ...r, earned: r.due }) && roiCutOk({ ...r, earned: r.due, war: 0 }) && r.chest + (r.roiCut || 0) === r.due
    && movesExactly(d, { chest: r.chest, warBal: r.roiVault || 0 }),
  marketSale:(r, d, opts = {}) => Number.isSafeInteger(r.price) && Number.isSafeInteger(r.tax)
    && (movesExactly(d, { chest: r.price - r.tax }) || movesExactly(d, { sales: r.price - r.tax }) || (opts.mainnet !== true && movesExactly(d, { bot: r.price - r.tax }))),
  marketBuy: (r, d, opts = {}, x = null) => {
    if (!Number.isSafeInteger(r.price) || r.price < 1000 || r.price % 1000 !== 0) return false;
    if (d?.chain && d.chain.amount === undefined && x && !(Number.isFinite(x.ts) && x.ts < MARKET_CHAIN_AMOUNT_FROM)) return false;
    if (d?.chain) {
      return d.from === 'wallet' && SOLANA_SIG.test(String(d.chain.sig)) && Number.isSafeInteger(d.chain.orderSeq) && d.chain.orderSeq > 0 && movesExactly(d, {})
        && (d.chain.amount === undefined || d.chain.amount === r.price);
    }
    const key = d?.from === 'chest' ? 'chest' : d?.from === 'wallet' && opts.mainnet !== true ? 'bot' : null;
    return !!key && movesExactly(d, { [key]: -r.price });
  },
  huntLive: (r, d) => Number.isSafeInteger(r.chest) && Number.isSafeInteger(r.war) && r.chest >= 0 && r.war >= 0
    && movesExactly(d, { chest: r.chest, war: r.war, warBal: r.roiVault || 0 }),
  gearUpgradeSlotFix: (r, d) => movesExactly(d, {}),
};

function schoolPayWhy(x, d) {
  if (d.stage !== 'pay' || d.actionId !== null) return 'rule';
  if (!rev2212(x)) return null;
  const r = d.refs;
  if (!plainObj(r) || typeof r.offer !== 'string' || !r.offer) return 'rule';
  return STATIC_PAID.schoolPay(r, d) ? null : 'amount';
}

const isNum = (x) => Number.isSafeInteger(x);
const isStr = (x) => typeof x === 'string';
const plainObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
export const INERT_KINDS = {
  create: { data: ['acct'], check: (d, e, opts) => e.seq === 1 && isStr(d.acct) && /^[0-9a-f]{40}$/.test(d.acct) && (!opts.acct || d.acct === opts.acct) },
  equip: {
    v2: true, stage: 'act', refs: ['piece', 'slot', 'rarity', 'forge', 'on', 'off', 'until', 'pieces', 'power', 'held'],
    check: (r) => (r.held === undefined || isStr(r.held) || isNum(r.held)) && (r.pieces === undefined || (Array.isArray(r.pieces) && r.pieces.every((p) => plainObj(p) && Object.keys(p).every((k) => ['piece', 'slot', 'rarity', 'forge', 'prev'].includes(k))))),
  },
  mount: { v2: true, stage: 'act', refs: ['horse', 'rarity', 'on', 'off'] },
  medal: { v2: true, stage: 'act', refs: ['medal', 'pin'] },
  dungeonAutoSet: {
    v2: true, stage: 'act', refs: ['on', 'path', 'pool'],
    check: (r) => typeof r.on === 'boolean' && isStr(r.path) && Array.isArray(r.pool) && r.pool.every(isStr),
  },
  castleLife: {
    v2: true, stage: 'life', refs: ['rows'],
    check: (r) => Array.isArray(r.rows) && r.rows.length > 0 && r.rows.every((x) => Array.isArray(x) && x.length === 2 && isStr(x[0]) && Number.isSafeInteger(x[1]) && x[1] > 0),
  },
  village: {
    v2: true, stage: 'act', refs: ['layout'],
    check: (r) => {
      const pair = (m) => Array.isArray(m) && m.length === 2 && m.every(Number.isInteger);
      const turns = (m) => plainObj(m) && Object.values(m).every((s) => Number.isInteger(s) && s >= 1 && s <= 3);
      return plainObj(r.layout) && Object.entries(r.layout).every(([k, m]) => (k === 'roads' || k === 'cleared' ? Array.isArray(m) && m.every(pair) : k === 'turns' ? turns(m) : pair(m)));
    },
  },
  cosmetic: { v2: true, stage: 'act', refs: ['wear'], check: (r) => plainObj(r.wear) && Object.values(r.wear).every((x) => isStr(x) || isNum(x)) },
  pvpDefense: { v2: true, stage: 'cancel', refs: [] },
  nick: { data: ['nick', 'from', 'key'] },
  invite_bind: { data: ['inviter', 'code'] },
  invite_join: { data: ['invitee'] },
  social_link: { data: ['net', 'ref', 'member', 'via'] },
  social_link_refused: { data: ['net', 'ref', 'reason', 'via'] },
  social_relink: { data: ['net', 'from', 'to', 'member'] },
  social_member: { data: ['member', 'by'] },
  social_x_refresh: { data: ['followers'] },
  social_tag: { data: ['tag'] },
  social_patron: { data: ['patron'] },
};

const noDelta = (x) => x === undefined || (plainObj(x) && Object.values(x).every((n) => n === 0));

export function roiFixOk(r, acct, cx) {
  const keys = ['event', 'acct', 'recycled', 'cut', 'invBefore', 'invAfter', 'cvBefore', 'cvAfter', 'hash', 'readAt'];
  if (!plainObj(r) || !Object.keys(r).every((k) => keys.includes(k))) return false;
  const whole = (x) => isNum(x) && x >= 0;
  const cvOk = (x) => x === null || whole(x);
  if (!isStr(r.acct) || !/^[0-9a-f]{40}$/.test(r.acct) || (acct && r.acct !== acct)) return false;
  if (![r.recycled, r.cut, r.invBefore, r.invAfter].every(whole)) return false;
  if (r.cut > r.recycled || r.cut > r.invBefore || r.invAfter !== r.invBefore - r.cut) return false;
  if (!isStr(r.hash) || !/^[0-9a-f]{64}$/.test(r.hash)) return false;
  if (!(r.readAt === null || whole(r.readAt))) return false;
  if (!(cvOk(r.cvBefore) && cvOk(r.cvAfter) && !(r.cvBefore !== null && r.cvAfter === null))) return false;
  if (r.cvBefore === null) return r.cvAfter === null;
  if (!plainObj(cx)) return true;
  const exact = ['it', 'iv', 'd'].every((k) => Number.isFinite(cx[k]));
  if (exact) return r.cvAfter === cvAfterCutOf(r.cvBefore, cx, r.cut);
  return r.cvAfter >= cvAfterCutOf(r.cvBefore, cx, r.cut, { it: 0, iv: 0 });
}

export function roiRebaseOk(r) {
  const keys = ['event', 'ref', 'px', 'src', 'before', 'after', 'booked', 'usd', 'cutBack', 'reinvBack', 'arkRate', 'arkLamports'];
  const conv = ['inv', 'solT', 'ms', 'out', 'mb'];
  if (!plainObj(r) || !Object.keys(r).every((k) => keys.includes(k))) return false;
  const whole = (x) => isNum(x) && x >= 0;
  if (!isStr(r.ref) || !/^roi-rebase-[a-z0-9-]{4,40}$/.test(r.ref)) return false;
  if (!(typeof r.px === 'number' && Number.isFinite(r.px) && r.px > 0)) return false;
  if (!(r.src === null || plainObj(r.src))) return false;
  if (!whole(r.cutBack) || !whole(r.reinvBack) || !plainObj(r.before) || !plainObj(r.after)) return false;
  if (!whole(r.before.cv) || r.after.cv !== 0) return false;
  if (r.arkRate !== ARK_REBASE_TOK_PER_SOL || !whole(r.arkLamports) || !whole(r.before.arkT)) return false;
  const inUsd = r.booked !== null;
  if (inUsd ? !(plainObj(r.booked) && plainObj(r.usd)) : r.usd !== null) return false;
  let ark = Math.round((r.arkLamports / 1e9) * r.arkRate * 1000);
  if (inUsd) {
    const u = r.usd.arkT;
    if (!whole(r.booked.arkT) || !(typeof u === 'number' && Number.isFinite(u) && u >= 0)) return false;
    if (r.arkLamports > 0 && !(r.before.arkT > r.booked.arkT)) return false;
    ark += Math.round((u / r.px) * 1000);
  }
  if (r.after.arkT !== ark) return false;
  for (const k of conv) {
    if (!whole(r.before[k]) || !whole(r.after[k])) return false;
    let c = 0;
    if (inUsd) {
      const u = r.usd[k];
      if (!whole(r.booked[k]) || !(typeof u === 'number' && Number.isFinite(u) && u >= 0)) return false;
      c = Math.round((u / r.px) * 1000) - r.booked[k];
    }
    if (r.after[k] !== Math.max(0, r.before[k] + c + (k === 'inv' ? r.cutBack + r.reinvBack : 0))) return false;
  }
  return true;
}

export function roiFixUndoOk(r) {
  const keys = ['event', 'ref', 'recycled', 'cut', 'back', 'invBefore', 'invAfter', 'ratioBefore', 'ratioAfter', 'cappedBefore', 'cappedAfter'];
  if (!plainObj(r) || !Object.keys(r).every((k) => keys.includes(k))) return false;
  const whole = (x) => isNum(x) && x >= 0;
  const ratio = (x) => x === null || (typeof x === 'number' && Number.isFinite(x) && x >= 0);
  if (!isStr(r.ref) || !/^roi-fix-undo-[a-z0-9-]{4,40}$/.test(r.ref)) return false;
  if (![r.recycled, r.cut, r.back, r.invBefore, r.invAfter].every(whole)) return false;
  if (!(r.back > 0) || r.back !== r.cut || r.cut > r.recycled || r.invAfter !== r.invBefore + r.back) return false;
  return ratio(r.ratioBefore) && ratio(r.ratioAfter) && typeof r.cappedBefore === 'boolean' && typeof r.cappedAfter === 'boolean';
}

export const ROI_FIX_CV_UNDO_FROM = Date.UTC(2026, 11, 18, 0, 0);

export function roiFixCvUndoOk(r, fix) {
  const keys = ['event', 'ref', 'fixSeq', 'cvBefore', 'cvAfter', 'back', 'ratioBefore', 'ratioAfter', 'cappedBefore', 'cappedAfter'];
  if (!plainObj(r) || !Object.keys(r).every((k) => keys.includes(k))) return false;
  const whole = (x) => isNum(x) && x >= 0;
  const ratio = (x) => x === null || (typeof x === 'number' && Number.isFinite(x) && x >= 0);
  if (!isStr(r.ref) || !/^roi-fix-cv-undo-[a-z0-9-]{4,40}$/.test(r.ref)) return false;
  if (![r.fixSeq, r.cvBefore, r.cvAfter, r.back].every(whole)) return false;
  if (!(r.back > 0) || r.cvAfter !== r.cvBefore - r.back) return false;
  if (!(ratio(r.ratioBefore) && ratio(r.ratioAfter) && typeof r.cappedBefore === 'boolean' && typeof r.cappedAfter === 'boolean')) return false;
  if (fix === undefined) return true;
  return plainObj(fix) && fix.cvBefore === r.cvAfter && fix.cvAfter === r.cvBefore;
}

const fixRefsAt = (x, seq, entries) => {
  const y = (entries || []).find((z) => z.seq === seq);
  if (!y || y.redacted === true) return undefined;
  const d = dataOf(y);
  return y.seq < x.seq && y.kind === 'roiUsd' && d.refs?.event === 'roiFix' ? d.refs : null;
};

const switchCxBefore = (x, entries) => {
  const sw = (entries || []).filter((y) => y.seq < x.seq && y.kind === 'roiUsd' && y.redacted !== true && dataOf(y).refs?.event === 'roiCot');
  return sw.length ? dataOf(sw[sw.length - 1]).refs.cx : undefined;
};

export function inertEntry(e, d, opts = {}) {
  const k = Object.hasOwn(INERT_KINDS, e.kind) ? INERT_KINDS[e.kind] : null;
  if (!k || !plainObj(d) || d.draw !== undefined || !noDelta(d.delta)) return false;
  const keys = Object.keys(d);
  if (keys.includes('acc') && !isNum(d.acc)) return false;
  if (k.v2) {
    const top = ['v', 'kind', 'actionId', 'stage', 'delta', 'refs', 'rules', 'balance', 'acc'];
    if (d.v !== 2 || d.kind !== e.kind || d.stage !== k.stage || !plainObj(d.delta) || !plainObj(d.refs)) return false;
    if (!keys.every((x) => top.includes(x)) || !Object.keys(d.refs).every((x) => k.refs.includes(x))) return false;
    return !k.check || k.check(d.refs, e, opts) === true;
  }
  if (!keys.every((x) => x === 'acc' || k.data.includes(x))) return false;
  return !k.check || k.check(d, e, opts) === true;
}

const heroTotal = (rolls) => (Array.isArray(rolls) ? rolls.reduce((t, x) => t + x[1], 0) : NaN);

const huntCount = (r) => 1 + (Array.isArray(r.dropRolls) ? Math.max(0, ...r.dropRolls.map((x) => (Number.isSafeInteger(x?.[2]) ? x[2] : 0))) : 0);

export const HUNT_ENGINE_FROM = Date.UTC(2026, 10, 14);

const huntIndexes = new WeakMap();
function huntIndex(entries) {
  const had = huntIndexes.get(entries);
  if (had && had.n === entries.length) return had;
  const ix = { n: entries.length, complete: entries.some((x) => x.seq === 1), acts: new Map(), reveals: new Map(), revealRows: new Map(), ticks: new Map(), redacted: [], lastTo: new Map() };
  let lastTo = null;
  for (const x of [...entries].sort((a, b) => a.seq - b.seq)) {
    if (x.kind === 'account_reset' || x.kind === 'accountMoveIn') lastTo = null;
    if (x.redacted === true) ix.redacted.push(x.seq);
    if (x.redacted === true && (x.data == null || x.data === 'null')) continue;
    const d = dataOf(x);
    const r = d.refs || {};
    if (d.stage === 'act' && d.actionId && !ix.acts.has(d.actionId)) ix.acts.set(d.actionId, x);
    if (x.kind === 'hunt' && d.stage === 'reveal' && d.actionId && !ix.reveals.has(d.actionId)) {
      ix.reveals.set(d.actionId, x.seq);
      ix.revealRows.set(d.actionId, x);
    }
    if (x.kind === 'huntLive' && x.redacted !== true) {
      if (!ix.ticks.has(r.seg)) ix.ticks.set(r.seg, []);
      ix.ticks.get(r.seg).push(x);
    }
    if ((x.kind === 'hunt' || x.kind === 'away') && x.redacted !== true && d.stage === 'reveal' && Number.isFinite(r.from) && Number.isFinite(r.to)) {
      ix.lastTo.set(x.seq, lastTo);
      lastTo = Math.max(r.to, lastTo ?? -Infinity);
    }
  }
  huntIndexes.set(entries, ix);
  return ix;
}

const lastTick = (ix, seg, seq) => (ix.ticks.get(seg) || []).filter((y) => y.seq < seq).at(-1) || null;

function huntLiveChainOk(x, r, entries) {
  if (!(Number.isFinite(r.at) && r.at >= r.from && r.at <= x.ts + 1)) return false;
  const ix = huntIndex(entries);
  const act = ix.acts.get(r.seg);
  if (act ? act.kind !== 'hunt' : ix.complete) return false;
  if (act && (act.seq > x.seq || !(r.at < (dataOf(act).refs?.to ?? Infinity)) || ix.reveals.get(r.seg) < x.seq)) return false;
  const prev = lastTick(ix, r.seg, x.seq);
  if (prev) {
    const p = dataOf(prev).refs || {};
    return r.prev === p.gross && r.from === p.at;
  }
  if (!act || act.seq > x.seq) return true;
  if (ix.redacted.some((s) => s > act.seq && s < x.seq)) return null;
  const from0 = dataOf(act).refs?.from;
  return r.prev === 0 && (from0 === undefined || r.from === from0);
}

const tickCaps = new WeakMap();
function huntLiveCapOk(x, r, entries) {
  const ix = huntIndex(entries);
  const rev = ix.revealRows.get(r.seg);
  if (!rev || rev.redacted === true || rev.seq < x.seq) return null;
  const rr = dataOf(rev).refs || {};
  const shown = (ix.ticks.get(r.seg) || []).filter((y) => y.seq < rev.seq);
  if (shown.at(-1) === x && !ix.redacted.some((s) => s > x.seq && s < rev.seq) && !(rr.live && rr.live.gross === r.gross)) return false;
  if (!tickCaps.has(rev)) {
    let cap = null;
    if (rr.forgiven === undefined && rr.engine !== undefined) {
      try { cap = replayHour(rr.engine, rr.fight).gross; } catch { cap = null; }
    }
    tickCaps.set(rev, cap);
  }
  const cap = tickCaps.get(rev);
  return cap === null ? null : r.gross <= cap;
}

function huntSpanOk(rev, r, entries) {
  const ix = huntIndex(entries);
  const act = ix.acts.get(dataOf(rev).actionId);
  if (act && act.kind === rev.kind && act.redacted !== true) {
    const a = dataOf(act).refs || {};
    if (a.from !== r.from || a.to !== r.to) return false;
    if (rev.kind === 'hunt' && !(act.ts >= r.from && act.ts < r.to && r.to === Math.floor(act.ts / 3600e3) * 3600e3 + 3600e3)) return false;
    if (rev.kind === 'away' && !(act.ts >= r.to)) return false;
  }
  if (Number.isFinite(r.from) && Number.isFinite(r.to)) {
    const before = ix.lastTo.get(rev.seq);
    if (before != null && r.from < before) return false;
    if (rev.kind === 'hunt' && r.to - r.from > 3600e3) return false;
    if (rev.kind === 'away' && r.to - r.from > AWAY_MAX_S * 1000) return false;
  }
  if (rev.kind !== 'hunt') return true;
  const last = lastTick(ix, dataOf(rev).actionId, rev.seq);
  if (!last) return true;
  return !!r.live && r.live.gross === dataOf(last).refs?.gross;
}

export function huntDropsOk(kind, r) {
  const rows = Array.isArray(r?.dropRolls) ? r.dropRolls : [];
  const drops = Array.isArray(r?.drops) ? r.drops : [];
  if (kind === 'away') return !rows.length && !drops.length && !(r?.waves > 0);
  if (kind !== 'hunt') return true;
  if (r.waves !== undefined && !(Number.isSafeInteger(r.waves) && r.waves >= 0)) return false;
  if (!Number.isFinite(r.fieldSec)) return rows.length || drops.length ? null : true;
  const most = Math.floor((r.fieldSec + WAVE_SLOT + 0.5) / WAVE_SLOT);
  const waves = r.waves ?? most;
  if (waves > most) return false;
  const boss = rows.filter((x) => x?.[1] === 'boss').length;
  const chests = rows.filter((x) => x?.[1] === 'wave').length;
  return boss <= Math.floor((waves + WAVES - 1) / WAVES) && chests <= Math.floor((waves + WAVE_CHEST_EVERY - 1) / WAVE_CHEST_EVERY);
}

const HOLD_SLACK_MS = 60e3;
const SQUIRE_NEVER = new Set(['marketSale', 'nick', 'nickChange', 'accountMoveOut']);
function squireMove(kind, d, r) {
  if (d.stage === 'refusal' || SQUIRE_NEVER.has(kind) || kind === 'squireRefund' || kind === 'dailyChest') return 0;
  if (kind === 'marketList') return r.item === 'squire' ? -1 : 0;
  if (kind === 'marketBuy' || kind === 'marketCancel') return r.item === 'squire' ? 1 : 0;
  if (kind === 'squire') return d.stage === 'act' ? 1 : 0;
  if (kind === 'noviceBox') return r.squire === true ? 1 : 0;
  if (kind === 'adminAdjust') return r.event === 'warDebit' && r.squire != null ? 1 : 0;
  if (Number.isFinite(r.fallback?.squire)) return 0;
  let item = false;
  const walk = (v) => { if (item) return; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (v.kind === 'squire') item = true; else Object.values(v).forEach(walk); } };
  walk(r);
  return item ? 1 : 0;
}
const CASTLE_ITEM_KINDS = new Set(['arkOpen', 'auctionMint']);
const heroIdsOf = (v) => (Array.isArray(v) ? v.map((x) => (Array.isArray(x) ? x[0] : x && typeof x === 'object' ? x.id : x)).filter((x) => typeof x === 'string') : []);
const holdIndexes = new WeakMap();
function holdIndex(entries) {
  const had = holdIndexes.get(entries);
  if (had && had.n === entries.length) return had;
  const ix = { n: entries.length, seqs: [], resets: [], unknown: [], squire: [], castle: [], lots: [], heroes: new Map(), near: [] };
  const listed = new Map();
  const castleListed = new Map();
  const jobParty = new Map();
  const hero = (id, x, n, more) => {
    if (!ix.heroes.has(id)) ix.heroes.set(id, []);
    ix.heroes.get(id).push({ seq: x.seq, ts: x.ts, n, ...(n > 0 ? { ...more, ...(x.redacted === true ? { masked: true } : {}) } : {}) });
  };
  const keyOf = (v, id) => {
    const y = Array.isArray(v) ? v.find((z) => (Array.isArray(z) ? z[0] : z?.id) === id) : null;
    const key = Array.isArray(y) ? y[1] : y && typeof y === 'object' ? y.key : undefined;
    return typeof key === 'string' && Object.hasOwn(HEROES, key) ? { key } : {};
  };
  const walk = (v, f) => { if (Array.isArray(v)) v.forEach((y) => walk(y, f)); else if (v && typeof v === 'object') { f(v); Object.values(v).forEach((y) => walk(y, f)); } };
  let credited = -Infinity;
  let maybe = -Infinity;
  for (const x of [...entries].sort((a, b) => a.seq - b.seq)) {
    ix.seqs.push(x.seq);
    if (x.kind === 'account_reset') { ix.resets.push(x.seq); continue; }
    if (x.kind === 'accountMoveIn') { ix.unknown.push(x.seq); continue; }
    if (x.redacted === true && (x.data == null || x.data === 'null')) { ix.unknown.push(x.seq); continue; }
    if (x.kind === 'huntLive') {
      maybe = Math.max(maybe, x.ts);
      if (x.redacted !== true) credited = Math.max(credited, x.ts);
      continue;
    }
    let d;
    try { d = dataOf(x); } catch { ix.unknown.push(x.seq); continue; }
    const r = d.refs || {};
    for (const id of heroIdsOf(r.trialDismissed)) hero(id, x, -1);
    if (x.kind === 'hunt' || x.kind === 'away') continue;
    const text = typeof x.data === 'string' ? x.data : JSON.stringify(x.data);
    ix.near.push({ seq: x.seq, ts: Math.max(x.ts, credited), may: Math.max(x.ts, maybe), kind: x.kind, text, masked: x.redacted === true });
    const sq = squireMove(x.kind, d, r);
    if (sq !== 0) ix.squire.push({ seq: x.seq, ts: x.ts, n: sq });
    if (x.kind === 'castleBuy' && Number.isInteger(r.tier) && (x.redacted === true || priceOk(x) !== false)) ix.castle.push({ seq: x.seq, ts: x.ts, tiers: [r.tier], n: 1 });
    else if (x.kind === 'castleBuyback' && Number.isInteger(r.tier)) ix.castle.push({ seq: x.seq, ts: x.ts, tiers: [r.tier], n: -1 });
    else if (x.kind === 'castleMerge') {
      for (const tier of CASTLE_MERGE.from) ix.castle.push({ seq: x.seq, ts: x.ts, tiers: [tier], n: -1 });
      ix.castle.push({ seq: x.seq, ts: x.ts, tiers: [CASTLE_MERGE.to], n: 1 });
    }
    else if (x.kind === 'marketList' && r.item === 'castle') {
      ix.castle.push({ seq: x.seq, ts: x.ts, tiers: [r.goods?.tier], n: -1 });
      castleListed.set(r.listing, x.redacted === true ? undefined : r.goods?.tier);
    }
    else if (x.kind === 'marketCancel' && r.item === 'castle') {
      const tier = castleListed.get(r.listing);
      ix.castle.push({ seq: x.seq, ts: x.ts, ...(Number.isInteger(tier) ? { tiers: [tier] } : { tiers: [], unknown: true }), n: 1 });
    }
    else if (CASTLE_ITEM_KINDS.has(x.kind) && !(x.kind === 'auctionMint' && Number.isFinite(r.fallback?.castle))) walk(r, (v) => { if (v.kind === 'castle' && Number.isInteger(v.tier)) ix.castle.push({ seq: x.seq, ts: x.ts, tiers: [v.tier, v.tier - 1], n: 1 }); });
    const lotMask = x.redacted === true ? { masked: true } : {};
    if (x.kind === 'stake' && (lotMask.masked || chargeOf(d) === milli(r.amount))) ix.lots.push({ seq: x.seq, ts: x.ts, add: { id: r.lot, pool: r.pool, amount: r.amount }, ...lotMask });
    else if (x.kind === 'unstake') ix.lots.push({ seq: x.seq, ts: x.ts, remove: Array.isArray(r.lots) ? r.lots : [], ...lotMask });
    else if (x.kind === 'stakeMove') ix.lots.push({ seq: x.seq, ts: x.ts, move: Array.isArray(r.lots) ? r.lots : [], pool: r.pool, ...lotMask });
    if (x.kind === 'fusion' && d.stage === 'act') heroIdsOf(r.heroesIn).forEach((id) => hero(id, x, -1));
    else if (x.kind === 'farmWorker' && d.stage === 'act') heroIdsOf(r.heroesIn).forEach((id) => hero(id, x, -1));
    else if (x.kind === 'fusion') {
      const out = Array.isArray(r.heroesOut) ? r.heroesOut : [];
      out.forEach((id, i) => { if (typeof id === 'string') hero(id, x, 1, keyOf([[id, r.results?.[i]?.key]], id)); });
    }
    else if (x.kind === 'trialDismiss' || x.kind === 'heroDeath') heroIdsOf(r.heroes).forEach((id) => hero(id, x, -1));
    else if (x.kind === 'school') {
      if (r.step === 'offer' && typeof r.heroId === 'string') hero(r.heroId, x, -1);
      else if ((r.step === 'cancel' || r.step === 'back') && typeof r.heroId === 'string') hero(r.heroId, x, 1, keyOf([[r.heroId, r.key]], r.heroId));
      else if (r.step === 'rent' && typeof r.got === 'string') hero(r.got, x, 1, { ...keyOf([[r.got, r.key]], r.got), school: { lid: r.offer, pct: r.pct, until: r.until } });
      else if ((r.step === 'return' || r.step === 'end') && typeof r.got === 'string') hero(r.got, x, -1);
    }
    else if ((x.kind === 'dungeonSend' || x.kind === 'voyageSend') && d.stage === 'act') {
      const ids = heroIdsOf(r.party);
      jobParty.set(`${x.kind}:${r[JOB_OF[x.kind]]}`, ids);
      ids.forEach((id) => hero(id, x, -1));
    } else if ((x.kind === 'dungeonCollect' || x.kind === 'voyageCollect') && d.stage === 'act') {
      (Array.isArray(r.party) ? heroIdsOf(r.party) : jobParty.get(`${SEND_OF[x.kind]}:${r[JOB_OF[x.kind]]}`) || []).forEach((id) => hero(id, x, 1));
    }
    else if (x.kind === 'marketList' && r.item === 'hero') {
      const id = r.goods?.hero?.id;
      if (typeof id === 'string') { hero(id, x, -1); listed.set(r.listing, id); }
    } else if (x.kind === 'marketCancel') {
      if (listed.has(r.listing)) {
        const id = listed.get(r.listing);
        const prev = (ix.heroes.get(id) || []).filter((g) => g.n > 0).at(-1);
        hero(id, x, 1, prev ? { ...(prev.key ? { key: prev.key } : {}), ...(prev.box ? { box: true } : {}), ...(prev.masked ? { masked: true } : {}) } : {});
      }
    } else if (x.kind === 'accountMoveOut') {
      heroIdsOf(r.heroes).forEach((id) => hero(id, x, -1));
    } else {
      heroIdsOf(r.heroes).forEach((id) => hero(id, x, 1, keyOf(r.heroes, id)));
      heroIdsOf(r.heroesBack).forEach((id) => hero(id, x, 1, keyOf(r.heroesBack, id)));
      if (x.kind === 'adminAdjust' || x.kind === 'fusionRevert') heroIdsOf(r.heroesOut).forEach((id) => hero(id, x, -1));
      if (r.hero && typeof r.hero === 'object' && typeof r.hero.id === 'string') hero(r.hero.id, x, 1, keyOf([r.hero], r.hero.id));
      if (x.kind === 'dragonBox' && typeof r.hero === 'string') hero(r.hero, x, 1, { box: true });
      if (typeof r.got === 'string') hero(r.got, x, 1);
    }
  }
  ix.near.sort((a, b) => a.ts - b.ts);
  holdIndexes.set(entries, ix);
  return ix;
}

function holdFrom(ix, seq) {
  const start = ix.resets.filter((s) => s < seq).at(-1) ?? 1;
  const at = (v) => {
    let lo = 0;
    let hi = ix.seqs.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (ix.seqs[m] < v) lo = m + 1; else hi = m; }
    return lo;
  };
  const lo = at(start);
  const hi = at(seq);
  if (ix.seqs[lo] !== start || hi - lo !== seq - start || ix.seqs[hi - 1] !== seq - 1) return undefined;
  return ix.unknown.some((s) => s > start && s < seq) ? undefined : start;
}

export function castleMergeHeldOk(e, entries) {
  const ix = holdIndex(entries);
  const start = holdFrom(ix, e.seq);
  if (start === undefined) return null;
  const had = ix.castle.filter((x) => x.seq > start && x.seq < e.seq);
  if (had.some((x) => x.unknown)) return null;
  return castlesHeld(had, new Map(CASTLE_MERGE.from.map((tier) => [tier, 1])), (x) => x.n);
}

function castlesHeld(rows, need, val) {
  const two = rows.filter((x) => x.tiers.length > 1 && val(x) > 0).map((x) => Math.max(...x.tiers)).sort((a, b) => a - b);
  const takes = rows.filter((x) => x.tiers.length === 1 && val(x) < 0).map((x) => x.tiers[0]).filter(Number.isInteger);
  for (const tier of [...new Set([...need.keys(), ...takes])].sort((a, b) => a - b)) {
    let short = (need.get(tier) || 0) - rows.reduce((t, x) => (x.tiers.length === 1 && x.tiers[0] === tier ? t + val(x) : t), 0);
    if (!need.has(tier)) short = Math.min(short, rows.filter((x) => x.tiers.length > 1 && val(x) > 0 && x.tiers.includes(tier)).length);
    for (let i = 0; i < two.length && short > 0;) {
      if (two[i] === tier || two[i] - 1 === tier) { two.splice(i, 1); short--; } else i++;
    }
    if (short > 0) return false;
  }
  return true;
}

export function fusionTierOk(act, entries) {
  const a = dataOf(act).refs || {};
  const ids = heroIdsOf(a.heroesIn);
  if (!ids.length) return null;
  const want = refTier(a);
  const tierOf = heroTiers(act, entries);
  if (!tierOf) return null;
  let told = true;
  for (const id of ids) {
    const t = tierOf(id);
    if (t === undefined) told = false;
    else if (t !== want) return false;
  }
  return told ? true : null;
}

function heroTiers(act, entries, buys = false) {
  const ix = holdIndex(entries);
  const start = holdFrom(ix, act.seq);
  if (start === undefined) return null;
  const { bySeq, adjusts, fusions } = tierRows(entries);
  const textOf = (x) => (typeof x.data === 'string' ? x.data : JSON.stringify(x.data));
  const fixes = adjusts.filter((x) => x.seq > start && x.seq < act.seq).map((x) => ({ seq: x.seq, text: textOf(x) }));
  const fusionActs = new Map();
  for (const y of fusions) {
    if (y.seq <= start || y.seq >= act.seq) continue;
    const yd = dataOf(y);
    if (yd.stage !== 'act' || typeof yd.actionId !== 'string') continue;
    fusionActs.set(yd.actionId, fusionActs.has(yd.actionId) || y.redacted === true ? null : y);
  }
  return (id) => {
    const give = lastMintGive(ix, bySeq, id, start, act.seq, buys);
    const x = give && bySeq.get(give.seq);
    if (!x || x.redacted === true) return undefined;
    if (fixes.some((f) => f.seq > x.seq && f.text.includes(`"${id}"`))) return undefined;
    const d = dataOf(x);
    let mint;
    if (x.kind === 'summon' && d.stage === 'reveal') mint = refTier(d.refs);
    else if (x.kind === 'fusion' && d.stage === 'reveal') {
      const made = fusionActs.get(d.actionId);
      if (!made || made.seq > x.seq) return undefined;
      mint = refTier(dataOf(made).refs);
    } else if (x.kind === 'marketBuy' && d.refs?.got === id && d.refs.goods?.hero && typeof d.refs.goods.hero === 'object') mint = refTier(d.refs.goods.hero);
    else return undefined;
    return mint || (Number.isFinite(act.ts) && act.ts >= MINT_TIER.convertAt ? MINT_TIER.id : 0);
  };
}

const tierRowLists = new WeakMap();
function tierRows(entries) {
  const had = tierRowLists.get(entries);
  if (had && had.n === entries.length) return had;
  const out = {
    n: entries.length,
    bySeq: new Map(entries.map((x) => [x.seq, x])),
    adjusts: entries.filter((x) => x.kind === 'adminAdjust'),
    fusions: entries.filter((x) => x.kind === 'fusion'),
  };
  tierRowLists.set(entries, out);
  return out;
}

function mint200ToldOk(rows, act, entries) {
  if (!act || !(act.ts >= MINT200_FROM) || !rows.length) return true;
  const tierOf = heroTiers(act, entries || [], true);
  return !tierOf || rows.every(([id, small]) => { const t = tierOf(id); return t === undefined || (t === MINT200.id) === small; });
}

export function fusionHeldOk(act, entries) {
  const ids = heroIdsOf(dataOf(act).refs?.heroesIn);
  if (!ids.length) return null;
  const ix = holdIndex(entries);
  const start = holdFrom(ix, act.seq);
  if (start === undefined) return null;
  for (const id of ids) {
    let give = 0;
    let take = 0;
    for (const x of ix.heroes.get(id) || []) {
      if (x.seq <= start || x.seq >= act.seq) continue;
      if (x.n > 0) give = x.seq;
      else take = x.seq;
    }
    if (!(give > take)) return false;
  }
  return true;
}

export function fusionInputsOk(act, entries) {
  const a = dataOf(act).refs || {};
  const ids = a.heroesIn;
  if (!Number.isSafeInteger(a.fusions) || a.fusions < 1 || !Array.isArray(ids) || ids.length !== FUSION.size * a.fusions
    || !ids.every((id) => typeof id === 'string' && id) || new Set(ids).size !== ids.length) return false;
  const keys = heroKeysOf(ids, act.seq, entries);
  if (keys.some((k) => k !== null && HEROES[k].rarity !== a.rarity)) return false;
  return keys.includes(null) ? null : true;
}

function heroKeysOf(ids, seq, entries) {
  const ix = holdIndex(entries);
  const start = holdFrom(ix, seq);
  if (start === undefined) return ids.map(() => null);
  const textOf = (x) => (typeof x.data === 'string' ? x.data : JSON.stringify(x.data));
  const fixes = entries.filter((x) => x.kind === 'adminAdjust' && x.seq > start && x.seq < seq).map((x) => ({ seq: x.seq, text: textOf(x) }));
  const kindAt = new Map(entries.map((x) => [x.seq, x.kind]));
  return ids.map((id) => {
    const gives = (ix.heroes.get(id) || []).filter((x) => x.n > 0 && x.seq > start && x.seq < seq);
    const i = gives.findLastIndex((x) => typeof x.key === 'string');
    const give = gives[i];
    if (!give || give.masked || fixes.some((f) => f.seq > give.seq && f.text.includes(`"${id}"`))
      || gives.slice(i + 1).some((x) => x.masked || x.box || kindAt.get(x.seq) === 'marketBuy')) return null;
    return give.key;
  });
}

const HERO_SINCE_KINDS = new Set(['summon', 'fusion', 'trialMint', 'offer', 'claim', 'claimGrant', ...REWARD_KINDS, 'marketBuy', 'marketCancel', 'dungeonCollect', 'voyageCollect']);
const seqKindMaps = new WeakMap();
function seqKinds(entries) {
  const had = seqKindMaps.get(entries);
  if (had && had.n === entries.length) return had.map;
  const map = new Map(entries.map((x) => [x.seq, x.kind]));
  seqKindMaps.set(entries, { n: entries.length, map });
  return map;
}

export function legsHeldOk(rev, r, entries, boxKeys = null) {
  const legs = r.engine?.legs;
  if (!Array.isArray(legs) || !legs.length) return true;
  const ix = holdIndex(entries);
  const start = holdFrom(ix, rev.seq);
  const told = start !== undefined;
  const mine = (x) => x.seq > (start ?? 0) && x.seq < rev.seq;
  const gone = (x, from) => mine(x) && x.ts <= from - HOLD_SLACK_MS;
  const kinds = seqKinds(entries);
  const lateGive = (x) => rev.kind === 'away' || ['adminAdjust', 'marketBuy', 'marketCancel'].includes(kinds.get(x.seq));
  const given = (x, leg) => mine(x) && (x.ts <= leg.from + HOLD_SLACK_MS || lateGive(x)
    || (Number.isFinite(leg.from) && Number.isFinite(leg.to) && leg.to <= leg.from));
  const within = (x, leg) => rev.kind !== 'away' && mine(x) && Number.isFinite(leg.from) && Number.isFinite(leg.to)
    && x.ts > leg.from + HOLD_SLACK_MS && x.ts < leg.to - HOLD_SLACK_MS && kinds.get(x.seq) !== 'hunt' && kinds.get(x.seq) !== 'away';
  let unsure = false;
  for (const leg of legs) {
    if (!leg) continue;
    if (leg.squire === true) {
      if (!told) unsure = true;
      else if (!(ix.squire.reduce((t, x) => t + (x.n > 0 ? (given(x, leg) ? 1 : 0) : (gone(x, leg.from) ? -1 : 0)), 0) > 0)) return false;
      else if (ix.squire.some((x) => x.n < 0 && within(x, leg))) return false;
    }
    const castles = [leg.castle, leg.castle2].filter((i) => Number.isInteger(i) && i >= 0);
    if (castles.length && !told) unsure = true;
    else if (castles.length) {
      const need = new Map();
      for (const tier of castles) need.set(tier, (need.get(tier) || 0) + 1);
      const held = castlesHeld(ix.castle, need, (x) => (x.n > 0 ? (given(x, leg) ? 1 : 0) : gone(x, leg.from) ? -1 : 0));
      if (!held && ix.castle.some((x) => x.unknown && given(x, leg))) unsure = true;
      else if (!held) return false;
      for (const tier of need.keys()) if (ix.castle.some((x) => x.n < 0 && x.tiers?.includes(tier) && within(x, leg))) return false;
    }
    const lots = Array.isArray(leg.lots) ? leg.lots : [];
    if (lots.length) {
      if (!told || ix.lots.some((x) => x.masked && mine(x))) unsure = true;
      else {
        const held = new Map();
        for (const x of ix.lots) {
          if (!mine(x)) continue;
          if (x.add) held.set(x.add.id, { ...x.add, ts: x.ts, farm: x.add.pool === 'farm' });
          for (const id of x.move || []) {
            const l = held.get(id);
            if (!l) continue;
            if (x.pool === 'farm' ? given(x, leg) : gone(x, leg.from)) l.farm = x.pool === 'farm';
            if (within(x, leg)) l.cut = true;
          }
          if (x.remove && gone(x, leg.from)) for (const id of x.remove) held.delete(id);
        }
        const pool = [...held.values()].filter((l) => l.farm && !l.cut);
        for (const l of lots) {
          const i = pool.findIndex((p) => p.amount === l?.amount && Number.isFinite(l?.at) && Math.abs(p.ts - l.at) <= HOLD_SLACK_MS);
          if (i < 0) return false;
          pool.splice(i, 1);
        }
      }
    }
    if (!told) {
      if (Array.isArray(leg.heroes) && leg.heroes.length) unsure = true;
    } else {
      for (const h of leg.heroes || []) {
        let give = 0;
        let take = 0;
        let last = null;
        let later = false;
        let src = null;
        let recruit = false;
        for (const x of ix.heroes.get(h?.id) || []) {
          if (x.n > 0 && mine(x)) {
            give = x.seq;
            src = x;
            if (kinds.get(x.seq) === 'trialMint') recruit = true;
            if (x.ts < leg.to) last = x;
            else if (x.ts >= leg.to + HOLD_SLACK_MS && HERO_SINCE_KINDS.has(kinds.get(x.seq))) later = true;
          } else if (x.n < 0 && gone(x, leg.from)) take = x.seq;
          else if (x.n < 0 && within(x, leg)) return false;
        }
        if (!(give > take)) return false;
        if (src.masked) unsure = true;
        else if (typesDue(rev.ts)) {
          if (recruit ? h.trial !== true : h.trial) return false;
          const sc = src.school;
          if (sc ? !(h.school && h.school.lid === sc.lid && h.school.pct === sc.pct && h.school.until === sc.until) : h.school !== undefined) return false;
        }
        const want = src.box ? boxKeys?.get(src.seq) : src.key;
        if (src.box && typeof want !== 'string') unsure = true;
        else if (want !== undefined && h.key !== want) return false;
        if (!(h.since >= leg.to) && (last ? HERO_SINCE_KINDS.has(kinds.get(last.seq)) && last.ts > leg.from + HOLD_SLACK_MS && !(h.since >= last.ts - HOLD_SLACK_MS) : later)) return false;
      }
    }
  }
  return unsure ? null : true;
}

const ENERGY_KINDS = new Set(['level', 'farmEat', 'dungeonCollect', 'voyageCollect', 'mail', 'adminAdjust', 'fusionRevert']);
const ENERGY_EPS = 1e-9;
function energyBefore(rev, legs, ix, start, entries) {
  const left = new Map();
  const want = new Set(legs.flatMap((l) => (Array.isArray(l?.heroes) ? l.heroes.map((h) => h?.id) : [])));
  const rows = revealRows(entries);
  let lo = 0;
  for (let hi = rows.length; lo < hi;) { const m = (lo + hi) >> 1; if (rows[m].seq < rev.seq) lo = m + 1; else hi = m; }
  for (let i = lo - 1; i >= 0 && rows[i].seq > start; i--) {
    for (const id of want) if (!(ix.heroes.get(id)?.[0]?.seq <= rows[i].seq)) want.delete(id);
    if (!want.size) break;
    if (rows[i].redacted === true) return { left, masked: true };
    const list = dataOf(rows[i]).refs?.engine?.legs;
    for (const leg of Array.isArray(list) ? [...list].reverse() : []) {
      if (!Array.isArray(leg?.heroes) || !leg.heroes.some((h) => want.has(h?.id))) continue;
      const end = new Map();
      legEnergyAfter(leg, end, ENERGY_EPS);
      for (const h of leg.heroes) if (want.delete(h?.id) && end.has(h.id)) left.set(h.id, end.get(h.id));
    }
  }
  return { left, masked: false };
}

function legsChainOk(rev, r, entries) {
  const legs = r.engine?.legs;
  if (!Array.isArray(legs) || !legs.some((l) => Array.isArray(l?.heroes) && l.heroes.length)) return true;
  const ix = holdIndex(entries);
  const start = holdFrom(ix, rev.seq);
  if (start === undefined) return null;
  const { left, masked } = energyBefore(rev, legs, ix, start, entries);
  let unsure = masked;
  for (const b of legEnergyBreaks(legs, left)) {
    const named = (k) => ix.near.some((x) => ENERGY_KINDS.has(x.kind) && (k === 'may' || !x.masked) && x.seq < rev.seq && x[k] >= b.since - 1e3 && (b.eps || x[k] <= b.at + HOLD_SLACK_MS) && x.text.includes(JSON.stringify(b.id)));
    if (named('ts')) continue;
    if (!named('may')) return false;
    unsure = true;
  }
  return unsure ? null : true;
}

const LIFE_RESET_KINDS = new Set(['account_reset', 'accountMoveIn']);
const lifeIndexes = new WeakMap();
const lifeRowOk = (x, at, limit) => Array.isArray(x) && (x.length === 2 || (x.length === 3 && Number.isFinite(x[2]) && x[2] > 0 && x[2] <= at - DEATH_FROM + TS_BACK_SLACK_MS))
  && (x[0] === null || Number.isFinite(x[0])) && Number.isFinite(x[1]) && x[1] >= 0 && x[1] <= limit;
function lifeIndex(entries) {
  const had = lifeIndexes.get(entries);
  if (had && had.n === entries.length) return had;
  const ix = holdIndex(entries);
  const kindAt = new Map(entries.map((y) => [y.seq, y.kind]));
  const mints = new Map();
  for (const [id, gives] of ix.heroes) {
    const g = gives[0];
    if (!g || g.n <= 0 || g.masked || !LIFE_MINT_KINDS.has(kindAt.get(g.seq))) continue;
    if (!mints.has(g.seq)) mints.set(g.seq, []);
    mints.get(g.seq).push([id, g.key]);
  }
  const bad = new Set();
  const acts = new Map();
  const life = new Map();
  const expect = new Map();
  const claims = new Map();
  const fusedBy = new Map();
  const tiers = new Map();
  const heroAt = (id, key) => ({ key, mint: tiers.get(id) });
  const tierFits = (h, was) => (!was && !tiers.has(h?.id)) || (tiers.get(h.id) === MINT200.id) === isMint200(h);
  const repairs = new Map();
  const fail = (seq) => acts.set(seq, false);
  const pauses = new Map();
  let hidden = 0;
  const pausedFits = (id, p) => !pauses.has(id) || (pauses.get(id).off === undefined && pauses.get(id).paused === (p ?? 0));
  const switched = (w, at) => {
    const s = pauses.get(w.id);
    const rec = Number.isFinite(w.paused) && w.paused > 0 ? w.paused : 0;
    if (!w.on) { pauses.set(w.id, { paused: s ? s.paused : rec, off: at }); return; }
    const gave = s && s.off !== undefined ? pausedOf(s, at) : null;
    const least = gave === null ? s?.paused ?? 0 : Math.max(s.paused, gave - TS_BACK_SLACK_MS);
    const most = (gave ?? Math.max(0, at - DEATH_FROM)) + TS_BACK_SLACK_MS;
    pauses.set(w.id, { paused: Math.min(Math.max(rec, least), most) });
  };
  const net = (farmed, id, key, at, use = false) => {
    const list = repairs.get(id);
    if (!list) return farmed;
    const done = list.filter((ts) => ts <= at);
    if (use && done.length) repairs.set(id, list.filter((ts) => ts > at));
    return Math.max(0, farmed - done.reduce((sum, ts) => sum + repairCotOf(heroAt(id, key), ts), 0));
  };
  const backs = new Map();
  const corrected = new Set();
  const early = new Set();
  const bySeq = new Map(entries.map((x) => [x.seq, x]));
  const givenBack = (x, id) => {
    for (let seq = x.seq + 1; ; seq++) {
      const y = bySeq.get(seq);
      if (!y || y.redacted === true) return null;
      if (y.kind !== 'castleLife' && y.kind !== 'trialDismiss') return 0;
      let d;
      try { d = dataOf(y); } catch { return null; }
      if (d?.actionId !== dataOf(x).actionId) return 0;
      if (y.kind === 'castleLife') return (Array.isArray(d.refs?.rows) ? d.refs.rows : []).find((w) => Array.isArray(w) && w[0] === id && Number.isSafeInteger(w[1]) && w[1] > 0)?.[1] ?? 0;
    }
  };
  let unread = false;
  const reveals = new Set(revealRows(entries));
  const same = (a, b) => bornOf(a) === bornOf(b);
  const effBorn = (b) => Math.max(DEATH_FROM, bornOf(b) ?? -Infinity);
  const bornFits = (b, was) => (was.bornMax !== undefined ? effBorn(b) <= effBorn(was.bornMax) : same(b, was.born));
  const repairPaid = (r, ids, at) => {
    if (!ids.length || ids.length !== r.ids.length || r.heroes !== ids.length || !(Number.isFinite(r.potions) && r.potions > 0)) return false;
    let cost = 0;
    let untold = 0;
    for (const id of ids) {
      const key = (life.get(id) ?? expect.get(id))?.key;
      const n = typeof key === 'string' && Object.hasOwn(HEROES, key) ? repairPotions(heroAt(id, key), at) : undefined;
      if (Number.isFinite(n)) cost += n;
      else untold++;
    }
    const least = at >= REPAIR_TEN_FROM ? REPAIR_TEN.mint200.common : 0.1;
    return untold ? r.potions >= potRound(cost + least * untold) - 1e-6 : Math.abs(r.potions - potRound(cost)) < 1e-6;
  };
  for (const x of [...entries].sort((a, b) => a.seq - b.seq)) {
    if (LIFE_RESET_KINDS.has(x.kind) || (x.redacted === true && (reveals.has(x) || x.kind === 'repair'))) {
      life.clear(); expect.clear(); claims.clear(); repairs.clear();
      if (LIFE_RESET_KINDS.has(x.kind)) { tiers.clear(); pauses.clear(); }
      if (LIFE_RESET_KINDS.has(x.kind)) { backs.clear(); corrected.clear(); early.clear(); unread = false; } else unread = true;
      continue;
    }
    if (x.redacted === true) { if (x.kind === 'hunt') { pauses.clear(); hidden = x.seq; } if (x.kind === 'hunt' || x.kind === 'away') unread = true; continue; }
    if (Number.isFinite(x.ts)) for (const [id, key] of mints.get(x.seq) || []) if (!life.has(id) && !expect.has(id)) {
      expect.set(id, { farmed: 0, born: x.ts, bornMax: x.ts + MINT_BORN_SLACK_MS, key });
      pauses.set(id, { paused: 0 });
    }
    let d;
    try { d = dataOf(x); } catch { continue; }
    const r = d?.refs || {};
    if (smallBars(x)) for (const [id] of mints.get(x.seq) || []) tiers.set(id, MINT200.id);
    if (x.kind === 'hunt' && d.stage === 'act' && typeof r.power?.id === 'string' && Number.isFinite(x.ts)) { switched(r.power, x.ts); continue; }
    if (x.kind === 'repair' && d.stage === 'act') {
      if (x.ts >= DEATH_FROM && Array.isArray(r.ids)) {
        const ids = [...new Set(r.ids)];
        if (!repairPaid(r, ids, x.ts)) { fail(x.seq); continue; }
        for (const id of ids) repairs.set(id, [...(repairs.get(id) || []), x.ts]);
      }
      continue;
    }
    if (x.kind === 'marketList' && d.stage === 'act' && r.item === 'hero') {
      const g = r.goods?.hero;
      const was = g && typeof g === 'object' && typeof g.id === 'string' ? life.get(g.id) ?? expect.get(g.id) : undefined;
      if (was && (farmedOf(g) < net(was.farmed, g.id, was.key, x.ts) - 1e-6 || !bornFits(g.born, was))) fail(x.seq);
      if (g && typeof g === 'object' && !(tierFits(g, was) && pausedFits(g.id, g.paused))) fail(x.seq);
      continue;
    }
    if (x.kind === 'fusion' && d.stage === 'act') {
      const ins = Array.isArray(r.heroesIn) ? r.heroesIn : [];
      if (r.lives === undefined) { if (Number.isFinite(x.ts) && x.ts >= DEATH_FROM) fail(x.seq); continue; }
      if (!Array.isArray(r.lives) || r.lives.length !== ins.length || !r.lives.every((v) => lifeRowOk(v, x.ts, deathFarmOf(r)))) { fail(x.seq); continue; }
      ins.forEach((id, i) => {
        const [born, farmed, paused] = r.lives[i];
        const was = life.get(id) ?? expect.get(id);
        if (!pausedFits(id, paused)) fail(x.seq);
        if (tiers.has(id) && !tierFits({ id, mint: r.mint }, was)) fail(x.seq);
        if (was && (farmed < net(was.farmed, id, was.key, x.ts) - 1e-6 || !bornFits(born, was))) fail(x.seq);
        claims.set(id, { farmed, born, at: x.ts, seq: x.seq });
      });
      if (typeof d.actionId === 'string') fusedBy.set(d.actionId, { ins, lives: r.lives, mint: refTier(r) });
      continue;
    }
    if (x.kind === 'fusion' && d.stage === 'reveal') {
      const f = fusedBy.get(d.actionId);
      if (f && Array.isArray(r.heroesOut)) r.heroesOut.forEach((id, j) => {
        if (typeof id !== 'string') return;
        const made = inheritLife(f.lives.slice(j * FUSION.size, (j + 1) * FUSION.size), deathFarmOf(f));
        expect.set(id, { ...made, key: r.results?.[j]?.key });
        pauses.set(id, { paused: made.paused ?? 0 });
        tiers.set(id, f.mint);
      });
      continue;
    }
    if (x.kind === 'marketBuy' && r.item === 'hero' && typeof r.got === 'string' && r.goods?.hero && typeof r.goods.hero === 'object') {
      if (!(Number.isFinite(x.ts) && effBorn(r.goods.hero.born) <= effBorn(x.ts))) fail(x.seq);
      expect.set(r.got, { farmed: farmedOf(r.goods.hero), born: bornOf(r.goods.hero.born), key: r.goods.hero.key });
      tiers.set(r.got, refTier(r.goods.hero));
      pauses.set(r.got, { paused: pausedOf(r.goods.hero, 0) });
      continue;
    }
    if (x.kind === 'heroDeath') {
      const ids = Array.isArray(r.heroes) ? r.heroes : [];
      const rows = Array.isArray(r.dead) ? r.dead : [];
      let told = true;
      if (!ids.length || rows.length !== ids.length || !(Number.isFinite(x.ts) && x.ts >= DEATH_FROM)) fail(x.seq);
      else rows.forEach((row, i) => {
        const [id, key, , why, farmed] = Array.isArray(row) ? row : [];
        if (id !== ids[i] || !Object.hasOwn(HEROES, key) || !Number.isFinite(farmed)) { fail(x.seq); return; }
        const was = life.get(id) ?? expect.get(id);
        if (!was) { told = false; return; }
        const left = net(was.farmed, id, key, x.ts);
        const pause = pauses.get(id) ?? { paused: was.paused };
        const ok = Math.abs(farmed - left) <= 1e-6 && (was.key === undefined || was.key === key)
          && (why === 'farm' ? left >= deathFarmOf(heroAt(id, key)) - 1e-6 : why === 'days' && left < deathFarmOf(heroAt(id, key)) && x.ts >= diesAt({ key, born: was.born, ...pause }, x.ts));
        if (!ok) fail(x.seq);
        else if (why === 'days' && !(was.seq > hidden || (pauses.has(id) && (pause.paused > 0 || pause.off !== undefined || was.born >= DEATH_FROM)))) told = false;
      });
      if (!told && !acts.has(x.seq)) acts.set(x.seq, null);
      for (const id of ids) { life.delete(id); expect.delete(id); repairs.delete(id); tiers.delete(id); pauses.delete(id); }
      continue;
    }
    if (x.kind === 'castleLife') {
      const rows = Array.isArray(r.rows) ? r.rows : [];
      const told = !unread && holdFrom(ix, x.seq) !== undefined;
      if (d.stage !== 'life' || !rows.length || !(x.ts >= CASTLE_LIFE_FROM)) fail(x.seq);
      else for (const row of rows) {
        const [id, milli] = Array.isArray(row) ? row : [];
        if (typeof id !== 'string' || corrected.has(id) || !Number.isSafeInteger(milli) || !(milli > 0)
          || (told && milli !== lifeBackMilli(backs.get(id) || 0))) { fail(x.seq); continue; }
        corrected.add(id);
        const was = life.get(id) ?? expect.get(id);
        if (was && !early.has(id)) bookLifeBack(was, milli);
      }
      if (!told && !acts.has(x.seq)) acts.set(x.seq, null);
      continue;
    }
    if (!reveals.has(x)) continue;
    for (const leg of r.engine?.legs || []) {
      if (!(leg?.to > DEATH_FROM) || !Array.isArray(leg.heroes)) continue;
      const list = leg.heroes.map((h) => ({ ...h }));
      for (const h of list) {
        const was = life.get(h?.id) ?? expect.get(h?.id);
        let left = net(was?.farmed ?? 0, h?.id, h?.key, leg.from, true);
        if (was && leg.from >= CASTLE_LIFE_FROM && r.engine.legs.some((l) => l?.to === CASTLE_LIFE_FROM) && farmedOf(h) < left - 1e-6 && !corrected.has(h.id) && !early.has(h.id)) {
          const most = unread || holdFrom(ix, x.seq) === undefined ? Infinity : lifeBackMilli(backs.get(h.id) || 0);
          const milli = Math.min(givenBack(x, h.id) ?? Infinity, most);
          if (milli > 0) { early.add(h.id); left = milli === Infinity ? farmedOf(h) : Math.max(0, left - milli / 1000); }
        }
        if ((was && (farmedOf(h) < left - 1e-6 || !bornFits(h.born, was))) || !tierFits(h, was)) bad.add(x.seq);
        const s = pauses.get(h?.id);
        if (s && ((h.paused ?? 0) > s.paused || leg.to > s.off + TS_BACK_SLACK_MS)) bad.add(x.seq);
        else if (leg.to > s?.off) s.off = leg.to;
      }
      const before = list.map(farmedOf);
      try { runLeg(leg, [...list]); } catch { bad.add(x.seq); unread = true; continue; }
      for (const [i, h] of list.entries()) {
        if (h.trial) continue;
        const back = lifeBackOf(leg, farmedOf(h) - before[i]);
        if (back) backs.set(h.id, (backs.get(h.id) || 0) + back);
        life.set(h.id, { farmed: farmedOf(h), born: h.born, key: h.key, paused: h.paused, seq: x.seq });
        if (isMint200(h)) tiers.set(h.id, h.mint);
        expect.delete(h.id);
        const c = claims.get(h.id);
        if (c && leg.to <= c.at && (net(farmedOf(h), h.id, h.key, c.at) > c.farmed + 1e-6 || !same(h.born, c.born))) fail(c.seq);
      }
    }
  }
  const out = { n: entries.length, bad, acts };
  lifeIndexes.set(entries, out);
  return out;
}
export const legsLifeOk = (rev, entries) => !lifeIndex(entries).bad.has(rev.seq);
export const lifeActOk = (e, entries) => { const v = lifeIndex(entries).acts.get(e.seq); return v === undefined ? true : v; };

const revealRowLists = new WeakMap();
function revealRows(entries) {
  const had = revealRowLists.get(entries);
  if (had && had.n === entries.length) return had.rows;
  const rows = entries.filter((x) => (x.kind === 'hunt' || x.kind === 'away') && !(x.data == null || x.data === 'null') && (() => {
    try { return dataOf(x).stage === 'reveal'; } catch { return false; }
  })()).sort((a, b) => a.seq - b.seq);
  revealRowLists.set(entries, { n: entries.length, rows });
  return rows;
}

const MINT_GIVE_KINDS = new Set(['summon', 'fusion', 'trialMint', 'mail', 'mailBox', 'offer', 'claim', 'claimGrant', 'dragonBox', ...REWARD_KINDS]);
function lastMintGive(ix, bySeq, id, start, seq, buys = false) {
  let give;
  const makes = (kind) => MINT_GIVE_KINDS.has(kind) || (buys && kind === 'marketBuy');
  for (const x of ix.heroes.get(id) || []) if (x.n > 0 && x.seq > start && x.seq < seq && makes(bySeq.get(x.seq)?.kind)) give = x;
  return give;
}
const FRESH_HERO_KINDS = new Set(['summon', 'offer', 'fusion', ...REWARD_KINDS]);
const freshIdsOf = (kind, r) => heroIdsOf(kind === 'fusion' ? r?.heroesOut : r?.heroes);
export function freshHeroIdsOk(rev, entries) {
  if (!rev || !FRESH_HERO_KINDS.has(rev.kind) || !Array.isArray(entries) || !Number.isSafeInteger(rev.seq)) return true;
  const d = dataOf(rev);
  if (d.stage !== 'reveal') return true;
  const ids = freshIdsOf(rev.kind, d.refs);
  if (!ids.length) return true;
  if (new Set(ids).size !== ids.length) return false;
  const from = sinceWipe(entries, rev.seq).wipe?.seq ?? 0;
  const ix = holdIndex(entries);
  return !ids.some((id) => (ix.heroes.get(id) || []).some((x) => x.n > 0 && x.masked !== true && x.seq > from && x.seq < rev.seq));
}
const LIFE_MINT_KINDS = new Set([...MINT_GIVE_KINDS].filter((k) => k !== 'fusion' && k !== 'trialMint'));
const MINT_BORN_SLACK_MS = 600e3;
const LEVEL_FIX_KINDS = new Set(['adminAdjust', 'fusionRevert', 'accountMoveIn']);
const levelIndexes = new WeakMap();
function levelIndex(entries) {
  const had = levelIndexes.get(entries);
  if (had && had.n === entries.length) return had;
  const lx = { n: entries.length, bySeq: new Map(), levels: new Map(), masked: [], fixes: [] };
  for (const x of entries) {
    lx.bySeq.set(x.seq, x);
    if (x.kind === 'level') {
      if (x.redacted === true) { lx.masked.push(x.seq); continue; }
      const r = dataOf(x).refs || {};
      if (typeof r.hero !== 'string' || !Number.isSafeInteger(r.level)) continue;
      if (!lx.levels.has(r.hero)) lx.levels.set(r.hero, []);
      lx.levels.get(r.hero).push({ seq: x.seq, level: r.level, ts: x.ts });
    } else if (LEVEL_FIX_KINDS.has(x.kind)) lx.fixes.push({ seq: x.seq, text: x.redacted === true ? null : (typeof x.data === 'string' ? x.data : JSON.stringify(x.data)) });
  }
  levelIndexes.set(entries, lx);
  return lx;
}
function heroLevelBound(ix, entries, start, seq, id, until = Infinity) {
  const lx = levelIndex(entries);
  const give = lastMintGive(ix, lx.bySeq, id, start, seq);
  if (!give) return null;
  const first = lx.bySeq.get(give.seq);
  if (!first || first.redacted === true || !MINT_GIVE_KINDS.has(first.kind)) return null;
  const fr = dataOf(first).refs || {};
  let most = 1;
  if (fr.hero && typeof fr.hero === 'object' && fr.hero.id === id && fr.hero.level !== undefined) {
    if (!Number.isSafeInteger(fr.hero.level)) return null;
    most = fr.hero.level;
  }
  const after = (s) => s > first.seq && s < seq;
  if (lx.masked.some(after)) return null;
  const tag = JSON.stringify(id);
  if (lx.fixes.some((f) => after(f.seq) && (f.text === null || f.text.includes(tag)))) return null;
  for (const l of lx.levels.get(id) || []) if (after(l.seq) && l.ts <= until) most = Math.max(most, l.level);
  return most;
}

const LIVE_LEG_MAX_MS = 3600e3 + AWAY_MIN_PAY_S * 1000;
function legStateAt(l) {
  if (!Number.isFinite(l?.from)) return null;
  if (l.live !== true || !Number.isFinite(l.to) || l.to - l.from > LIVE_LEG_MAX_MS) return l.from;
  return l.to > l.from ? l.to : Infinity;
}

export function legLevelsOk(rev, r, entries) {
  const legs = r?.engine?.legs;
  if (!Array.isArray(legs) || !legs.length) return true;
  const ix = holdIndex(entries);
  const start = holdFrom(ix, rev.seq);
  if (start === undefined) return true;
  const bound = new Map();
  for (const leg of legs) {
    const until = legStateAt(leg) ?? Infinity;
    for (const h of leg?.heroes || []) {
      if (typeof h?.id !== 'string' || !Number.isSafeInteger(h.level)) continue;
      const key = `${h.id}@${until}`;
      if (!bound.has(key)) bound.set(key, heroLevelBound(ix, entries, start, rev.seq, h.id, until));
      const b = bound.get(key);
      if (b !== null && h.level > b) return false;
    }
  }
  return true;
}

export function withdrawIdReused(e, entries) {
  const isW = (x) => x.kind === 'withdraw' || x.kind === 'withdrawEarly';
  if (!isW(e) || hiddenRow(e) || maskedRow(e)) return false;
  const id = dataOf(e).actionId;
  if (typeof id !== 'string' || !id) return false;
  return (entries || []).some((x) => x.seq < e.seq && isW(x) && !hiddenRow(x) && !maskedRow(x) && dataOf(x).actionId === id);
}

export function legsHoldOk(rev, r, entries) {
  const legs = (r?.engine?.legs || []).filter((l) => l?.holdFarm !== undefined && Number.isFinite(l.from) && !(Array.isArray(l.heroes) && !l.heroes.length));
  if (!legs.length) return true;
  const { span, wipe, whole } = sinceWipe(entries || [], rev.seq, RESET_KINDS);
  if (!whole || span.some(hiddenRow)) return true;
  const back = new Set(span.filter((x) => x.kind === 'withdrawRefund').map((x) => dataOf(x).refs?.withdrawal).filter((id) => typeof id === 'string'));
  const rows = span.filter((x) => x.kind === 'withdraw' || x.kind === 'withdrawEarly')
    .map((x) => ({ t: x.ts, status: back.has(dataOf(x).actionId) ? 'refunded' : 'pending' }));
  const born = (wipe ?? span.find((x) => x.seq === 1))?.ts;
  return legs.every((l) => holdFarmAt(l.from, holdStartOf(rows.filter((w) => w.t <= l.from), [{ since: Number.isFinite(born) ? born : 0 }])));
}

export function legsHorseOk(rev, r, entries) {
  const legs = (r?.engine?.legs || []).filter((l) => Number.isFinite(l?.from) && Array.isArray(l.heroes) && l.heroes.some((h) => h?.horseFarm !== undefined));
  if (!legs.length) return true;
  const { span, wipe, whole } = sinceWipe(entries || [], rev.seq);
  if (!whole || wipe?.kind === 'accountMoveIn' || span.some((x) => hiddenRow(x) || (maskedRow(x) && x.kind === 'mount'))) return true;
  const all = span.filter((x) => !hiddenRow(x)).sort((a, b) => a.seq - b.seq);
  const mounted = new Set(all.filter((x) => x.kind === 'mount').map((x) => dataOf(x).refs?.horse).filter(isId));
  const cancelled = new Set(all.filter((x) => dataOf(x).stage === 'cancel').map((x) => dataOf(x).actionId));
  return legs.every((l) => {
    const rides = new Map();
    const held = new Map();
    const listings = new Map();
    let idless = false;
    const states = [];
    const note = () => states.push(new Map([...rides].map(([k, v]) => [k, horseFarmOf(v, l.from)])));
    const apply = (x) => {
      const d = dataOf(x);
      const m = d.refs || {};
      if (x.kind !== 'mount') {
        for (const id of horsesTaken(x, d, m, listings)) { held.delete(id); for (const [k, v] of rides) if (v.horse === id) rides.delete(k); }
        return;
      }
      for (const [k, v] of rides) if (v.horse === m.horse) rides.delete(k);
      if (m.on === undefined || m.on === 'hero') return;
      if (held.has(m.horse)) rides.set(m.on, { horse: m.horse, rarity: held.get(m.horse) ?? m.rarity });
      else if (idless) rides.set(m.on, { horse: m.horse, rarity: m.rarity });
      else rides.delete(m.on);
    };
    const to = legStateAt(l);
    let inside = false;
    for (const x of all) {
      const d = dataOf(x);
      const m = d.refs || {};
      if (d.stage === 'act' && cancelled.has(d.actionId)) continue;
      if (maskedRow(x)) {
        let text;
        try { text = JSON.stringify(m); } catch { text = ''; }
        for (const id of mounted) if (!text || text.includes(JSON.stringify(id))) held.set(id, held.get(id));
        continue;
      }
      if (Object.keys(HORSES).some((rarity) => horseIdlessOrigin(x, m, rarity))) idless = true;
      for (const [id, rarity] of horsesGiven(x, d, m, listings)) held.set(id, typeof rarity === 'string' ? rarity : undefined);
      const rideChange = (x.kind === 'mount' && d.stage === 'act') || (x.kind !== 'mount' && horsesTakenKinds.has(x.kind));
      if (!rideChange) continue;
      if (!(x.ts <= to)) { if (x.kind !== 'mount') horsesTaken(x, d, m, listings); continue; }
      if (x.ts <= l.from) { apply(x); if (inside) note(); continue; }
      if (!inside) { note(); inside = true; }
      apply(x);
      note();
    }
    if (!inside) note();
    return states.some((farms) => l.heroes.every((h) => h?.horseFarm === undefined || farms.get(h.id) === h.horseFarm));
  });
}

function gearGiven(x, d, r, listings) {
  const isAct = d.stage === 'act';
  if ((x.kind === 'dungeonCollect' || x.kind === 'forgeCollect') && isAct) return r.piece?.id != null ? [[r.piece.id, r.piece.rarity]] : [];
  if (x.kind === 'gearFusion' && d.stage === 'reveal') return Array.isArray(r.piecesOut) ? r.piecesOut.map((id, i) => [id, r.results?.[i]?.rarity]) : [];
  if (x.kind === 'gearUpgradeCollect' && isAct) return r.pieceOut != null ? [[r.pieceOut, r.rarity]] : [];
  if (x.kind === 'marketList' && isAct && r.item === 'gear' && r.goods?.item?.id != null) listings.set(r.listing, [r.goods.item.id, r.goods.item.rarity]);
  if (x.kind === 'marketBuy' && isAct) return r.item === 'gear' && r.got != null ? [[r.got, r.goods?.item?.rarity]] : [];
  if (x.kind === 'marketCancel' && isAct) return r.item === 'gear' && listings.has(r.listing) ? [listings.get(r.listing)] : [];
  const gear = r.granted?.gear;
  if (!Array.isArray(gear)) return [];
  if (r.item && typeof r.item === 'object') return r.item.kind === 'gear' ? gear.map((id) => [id, r.item.rarity]) : [];
  const items = (Array.isArray(r.items) ? r.items : []).filter((it) => it?.kind === 'gear');
  const whole = gear.length === items.length * SET_SLOTS.length;
  return gear.map((id, i) => [id, whole ? items[Math.floor(i / SET_SLOTS.length)]?.rarity : undefined]);
}

function equipRarityForged(span) {
  const known = new Map();
  const listings = new Map();
  for (const x of [...span].sort((a, b) => a.seq - b.seq)) {
    const d = dataOf(x);
    const r = d.refs || {};
    if (x.kind === 'equip') {
      if (d.stage !== 'act' || r.on === undefined) continue;
      for (const p of Array.isArray(r.pieces) ? r.pieces : [r]) {
        const want = known.get(p?.piece);
        if (p?.off === undefined && typeof want === 'string' && p.rarity !== want) return x.seq;
      }
      continue;
    }
    noteRarities(x, known, listings);
  }
  return Infinity;
}

function noteRarities(x, known, listings) {
  if (x.kind === 'equip' || x.kind === 'gearRepair') return;
  const d = dataOf(x);
  const r = d.refs || {};
  const named = (v) => {
    if (Array.isArray(v)) v.forEach(named);
    else if (v && typeof v === 'object') Object.values(v).forEach(named);
    else if (known.has(v)) known.set(v, null);
  };
  named(r);
  if (maskedRow(x)) return;
  for (const [id, rarity] of gearGiven(x, d, r, listings)) known.set(id, typeof rarity === 'string' ? rarity : null);
}

function gearTaken(x, d, r) {
  if (x.kind === 'marketList' && d.stage === 'act' && r.item === 'gear' && r.goods?.item?.id != null) return [[r.goods.item.id, r.goods.item.slot, r.goods.item.rarity]];
  if ((x.kind === 'gearFusion' || x.kind === 'gearUpgrade') && d.stage === 'act' && Array.isArray(r.piecesIn)) return r.piecesIn.map((id, i) => [id, r.slotsIn?.[i] ?? r.slot, r.rarity]);
  if (x.kind === 'port' && d.stage === 'act' && Array.isArray(r.piecesIn)) return r.piecesIn.map((id, i) => [id, r.slotsIn?.[i], r.good?.rarity]);
  if (x.kind === 'adminAdjust' && Array.isArray(r.gearOut)) return r.gearOut.map((id) => [id]);
  if (x.kind === 'gearUpgradeRevert' && Array.isArray(r.piecesOut)) return r.piecesOut.map((id) => [id]);
  return [];
}

function mercsStripped(x, d, r) {
  if (d.stage !== 'act') return [];
  if (x.kind === 'marketList' && r.item === 'hero' && r.goods?.hero?.id != null) return [r.goods.hero.id];
  if (x.kind === 'fusion' && Array.isArray(r.heroesIn)) return r.heroesIn;
  if (x.kind === 'school' && r.step === 'offer' && r.heroId != null) return [r.heroId];
  return [];
}

const STRIP_SLACK_MS = 2000;

const GEAR_BACK_KINDS = new Set(['marketCancel', 'gearUpgradeRevert', 'adminAdjust']);
function gearWithoutOrigin(span) {
  const bare = new Set();
  const given = new Set();
  const gone = new Set();
  const byPass = new Set();
  const passed = new Map();
  const listings = new Map();
  const exits = new Map();
  const open = new Map();
  const returned = (id, x) => { if (open.has(id)) open.get(id).back = x.seq; open.delete(id); };
  for (const x of [...span].sort((a, b) => a.seq - b.seq)) {
    const d = dataOf(x);
    const r = d.refs || {};
    if (open.size && maskedRow(x)) { if (GEAR_BACK_KINDS.has(x.kind)) for (const id of [...open.keys()]) returned(id, x); }
    else if (open.size && d.stage !== 'act' && d.stage !== 'reveal') for (const [, id] of JSON.stringify(r).matchAll(/"([^"]*)"/g)) returned(id, x);
    for (const [id, slot, rarity] of gearTaken(x, d, r)) {
      const k = `${slot}:${rarity}`;
      if (!given.delete(id) && !gone.has(id) && passed.get(k) > 0) { passed.set(k, passed.get(k) - 1); byPass.add(id); }
      gone.add(id);
      if (open.get(id)?.proven) continue;
      returned(id, x);
      open.set(id, { out: x.seq, back: Infinity, proven: !maskedRow(x) });
      exits.set(id, [...(exits.get(id) || []), open.get(id)]);
    }
    const back = x.kind === 'gearUpgradeRevert' && Array.isArray(r.piecesBack) ? r.piecesBack.map((p) => [p?.id]) : [];
    for (const [id] of [...gearGiven(x, d, r, listings), ...back]) {
      returned(id, x);
      if (maskedRow(x) && gone.has(id)) continue;
      given.add(id);
      gone.delete(id);
    }
    if (d.stage !== 'act') continue;
    if (x.kind === 'passLevel') {
      for (const it of Array.isArray(r.items) ? r.items : []) {
        const k = `${it?.slot}:${it?.rarity}`;
        if (it?.kind === 'gear') passed.set(k, (passed.get(k) || 0) + (Number.isSafeInteger(it.n) && it.n > 0 ? it.n : 1));
      }
      for (const p of Array.isArray(r.pieces) ? r.pieces : []) {
        const k = `${p?.slot}:${p?.rarity}`;
        if (!isId(p?.id) || !(passed.get(k) > 0)) continue;
        passed.set(k, passed.get(k) - 1);
        given.add(p.id);
      }
    } else if (x.kind === 'equip' && r.on !== undefined) {
      for (const p of Array.isArray(r.pieces) ? r.pieces : [r]) {
        const k = `${p?.slot}:${p?.rarity}`;
        if (given.has(p?.piece)) continue;
        if (gone.has(p?.piece) || !(passed.get(k) > 0)) { bare.add(p); continue; }
        passed.set(k, passed.get(k) - 1);
        given.add(p.piece);
      }
    }
  }
  return { bare, exits, byPass };
}

const gearSpans = new WeakMap();
function gearSpan(entries, seq) {
  let had = gearSpans.get(entries);
  if (had?.n !== entries.length) {
    const gear = (x) => x.kind === 'equip' || x.kind === 'gearRepair';
    const spans = [{ from: entries.some((x) => x.seq === 1) ? 1 : Infinity, movedIn: false, all: [] }];
    for (const x of [...entries].sort((a, b) => a.seq - b.seq)) {
      if (WIPE_KINDS.has(x.kind)) spans.push({ from: x.seq, movedIn: x.kind === 'accountMoveIn', all: [] });
      else spans.at(-1).all.push(x);
    }
    for (const s of spans) {
      s.blind = s.all.find((x) => hiddenRow(x) || (maskedRow(x) && gear(x)));
      s.rows = s.all.filter((x) => {
        const d = dataOf(x);
        return gear(x) ? d.stage === 'act' : gearTaken(x, d, d.refs || {}).length || mercsStripped(x, d, d.refs || {}).length;
      });
    }
    had = { n: entries.length, spans };
    gearSpans.set(entries, had);
  }
  return had.spans.filter((s) => s.from < seq).at(-1);
}

function wearBook() {
  const life = new Map();
  const wearFrom = (ts) => Math.max(ts, GEAR_WEAR_FROM);
  const startWear = (id, ts) => {
    const w = life.get(id);
    if (id != null) life.set(id, { left: w?.left ?? SET_LIFE_MS, on: wearFrom(ts), filled: w?.on === undefined ? w?.filled : undefined });
  };
  const stopWear = (id, ts) => {
    const w = life.get(id);
    if (w?.on !== undefined) life.set(id, { left: Math.max(0, w.left - Math.max(0, wearFrom(ts) - w.on)), filled: w.filled });
  };
  const fillWear = (id, ts) => {
    if (id != null) life.set(id, life.get(id)?.on !== undefined ? { left: SET_LIFE_MS, on: wearFrom(ts), filled: true } : { left: SET_LIFE_MS, filled: true });
  };
  return { life, wearFrom, startWear, stopWear, fillWear };
}

function gearRepairHeldOk(act, entries) {
  const list = dataOf(act).refs?.pieces;
  if (!Array.isArray(list)) return true;
  const sw = sinceWipe(entries || [], act.seq);
  const span = sw.span.sort((a, b) => a.seq - b.seq);
  const blind = Math.max(0, ...span.filter((x) => hiddenRow(x) || maskedRow(x)).map((x) => x.seq));
  const out = new Map();
  const filledAt = new Map();
  const fresh = sw.whole && sw.wipe?.kind !== 'accountMoveIn';
  const equippedAt = new Map();
  const told = new Map();
  let hid = 0;
  const listings = new Map();
  const { life, wearFrom, startWear, stopWear, fillWear } = wearBook();
  for (const x of span) {
    if (hiddenRow(x) || maskedRow(x)) { hid = x.seq; continue; }
    const d = dataOf(x);
    const r = d.refs || {};
    for (const [id] of gearGiven(x, d, r, listings)) out.delete(id);
    if (x.kind === 'marketList' && d.stage === 'act' && r.item === 'gear' && r.goods?.item?.id != null) { out.set(r.goods.item.id, x.seq); continue; }
    if ((x.kind === 'gearFusion' || x.kind === 'port') && d.stage === 'act' && Array.isArray(r.piecesIn)) { for (const id of r.piecesIn) out.set(id, x.seq); continue; }
    if (x.kind !== 'marketSale') for (const id of out.keys()) if (JSON.stringify(r).includes(JSON.stringify(id))) out.delete(id);
    if (d.stage !== 'act') continue;
    if (x.kind === 'gearRepair') {
      for (const p of Array.isArray(r.pieces) ? r.pieces : []) {
        const from = equippedAt.get(p?.piece) ?? (fresh ? 0 : null);
        told.set(p?.piece, from !== null && hid <= from);
        fillWear(p?.piece, x.ts);
        filledAt.set(p?.piece, x.seq);
      }
    } else if (x.kind === 'equip') {
      for (const p of Array.isArray(r.pieces) ? r.pieces : [r]) {
        equippedAt.set(p?.piece, x.seq);
        if ((p?.off ?? r.off) !== undefined) stopWear(p?.piece, x.ts);
        else if (r.on !== undefined) startWear(p?.piece, x.ts);
      }
    }
  }
  return list.every((p) => {
    const piece = p?.piece;
    if (out.get(piece) > blind) return false;
    const w = life.get(piece);
    if (!w?.filled || !(filledAt.get(piece) > blind) || !told.get(piece)) return true;
    const least = w.on !== undefined ? w.left - Math.max(0, wearFrom(act.ts) - w.on) : w.left;
    return least * 100 <= GEAR_LIFE_MS * GEAR_REPAIR.atPct;
  });
}

export function legsGearOk(rev, r, entries, told = false) {
  const legs = (r?.engine?.legs || []).filter((l) => Number.isFinite(l?.from) && Array.isArray(l.heroes) && l.heroes.some((h) => h?.gearFarm !== undefined));
  if (!legs.length) return true;
  const span = gearSpan(entries || [], rev.seq);
  if (!span || span.movedIn) return true;
  if (span.blind?.seq < rev.seq) return !told || hiddenRow(span.blind);
  if (!told && (span.forged ??= equipRarityForged(span.all)) < rev.seq) return false;
  const rows = span.rows.filter((x) => x.seq < rev.seq);
  const { bare, exits } = span.held ??= gearWithoutOrigin(span.all);
  const start = holdFrom(holdIndex(entries), rev.seq) === undefined ? undefined : huntIndex(entries).acts.get(dataOf(rev).actionId)?.seq;
  const left = (id, x, l) => start !== undefined && (exits.get(id) || []).some((y) => (told || y.proven) && (y.out < start
    ? start < y.back && (x.seq < y.back || (told && x.ts > l.from))
    : told && y.out < rev.seq));
  return legs.every((l) => {
    const worn = new Map();
    const { life, startWear, stopWear, fillWear } = wearBook();
    const states = [];
    const note = () => {
      const sets = new Map();
      for (const [m, slots] of worn) {
        const set = setRarityOf(SET_SLOTS.map((s) => slots.get(s)?.rarity));
        if (!set || SET_SLOTS.some((s) => slots.get(s).bare)) continue;
        const bound = Math.min(...SET_SLOTS.map((s) => { const w = life.get(slots.get(s).piece); return (w?.on ?? GEAR_WEAR_FROM) + (w?.left ?? SET_LIFE_MS); }));
        sets.set(m, [GEAR_SET_FARM[set], bound]);
      }
      states.push(sets);
    };
    const apply = (x) => {
      const refs = dataOf(x).refs || {};
      if (x.kind === 'gearRepair') {
        for (const p of Array.isArray(refs.pieces) ? refs.pieces : []) fillWear(p?.piece, x.ts);
        return;
      }
      if (x.kind !== 'equip') {
        for (const [id] of told ? gearTaken(x, dataOf(x), refs) : []) for (const slots of worn.values()) for (const [s, w] of slots) if (w.piece === id) slots.delete(s);
        if (!(told && maskedRow(x))) {
          for (const m of mercsStripped(x, dataOf(x), refs)) {
            for (const w of worn.get(m)?.values() || []) stopWear(w.piece, x.ts - STRIP_SLACK_MS);
            worn.delete(m);
          }
        }
        return;
      }
      for (const p of Array.isArray(refs.pieces) ? refs.pieces : [refs]) {
        const off = p?.off ?? refs.off;
        if (off !== undefined) {
          stopWear(worn.get(off)?.get(p?.slot)?.piece ?? p?.piece, x.ts);
          worn.get(off)?.delete(p?.slot);
        } else if (refs.on !== undefined) {
          const prev = worn.get(refs.on)?.get(p?.slot)?.piece;
          if (prev !== p?.piece) stopWear(prev, x.ts);
          if (life.get(p?.piece)?.on === undefined || prev !== p?.piece) startWear(p?.piece, x.ts);
          if (p?.piece != null) for (const slots of worn.values()) for (const [s, w] of slots) if (w.piece === p.piece) slots.delete(s);
          if (refs.on !== 'hero') (worn.get(refs.on) || worn.set(refs.on, new Map()).get(refs.on)).set(p?.slot, { rarity: p?.rarity, piece: p?.piece, bare: (told && bare.has(p)) || left(p?.piece, x, l) });
        }
      }
    };
    const to = legStateAt(l);
    let inside = false;
    for (const x of rows) {
      if (!(x.ts <= to)) continue;
      if (x.ts > l.from && !inside) { note(); inside = true; }
      apply(x);
      if (inside) note();
    }
    if (!inside) note();
    return states.some((sets) => l.heroes.every((h) => h?.gearFarm === undefined
      || (sets.get(h.id)?.[0] === h.gearFarm && !(h.gearUntil > sets.get(h.id)[1]))));
  });
}

export const AWAY_DAYS_FROM = Date.UTC(2026, 10, 30, 19);
const DAY_MS = 86400e3;

export function legsCutOk(kind, r) {
  const legs = r?.engine?.legs;
  if (!Array.isArray(legs)) return true;
  const cut = MINT_TIER.convertAt;
  const days = kind === 'away' && r.to >= AWAY_DAYS_FROM;
  for (const l of legs) {
    if (!l || !Number.isFinite(l.from) || !Number.isFinite(l.to)) continue;
    if (l.from < cut && cut < l.to) return false;
    if (l.from < FARM_DAYS_FROM && FARM_DAYS_FROM < l.to) return false;
    if (l.from < CASTLE_LIFE_FROM && CASTLE_LIFE_FROM < l.to) return false;
    if (days && Math.floor(l.from / DAY_MS) * DAY_MS + DAY_MS < l.to) return false;
  }
  return true;
}

export function legsFillOk(r) {
  const legs = r?.engine?.legs;
  if (!Array.isArray(legs) || !legs.length) return true;
  return legs.every((l, i) => l?.from === (i ? legs[i - 1]?.to : r.from)) && legs.at(-1)?.to === r.to;
}

export const LEG_FIELDS_FROM = Object.freeze({
  squireRest: Date.UTC(2026, 10, 21, 18, 18, 34, 763),
  castleRarity: Date.UTC(2026, 10, 28, 21, 17, 20, 344),
  shieldFarm: Date.UTC(2026, 11, 1, 19, 41, 20, 373),
});

export function legFieldMissing(leg) {
  if (!leg || !Number.isFinite(leg.from)) return null;
  for (const [k, cut] of Object.entries(LEG_FIELDS_FROM)) if (leg.from > cut && leg[k] !== true) return k;
  return null;
}

async function huntCheck(u, r, info, draw, ctx, kind) {
  if (r.engine === undefined && !(legacyOk(ctx) && draw && roundTime(draw.round, info) < HUNT_ENGINE_FROM)) return false;
  if (!legacyOk(ctx) && (r.fixed !== true || (r.engine?.legs || []).some((l) => l?.farmDays === undefined || isFarmDaysTable0(l.farmDays) || (l?.castle >= 0 && l.castleBonus === undefined)))) return false;
  const unit = (v) => Number.isFinite(v) && v > 0 && v <= 1;
  if (!legacyOk(ctx) && ((r.engine?.legs || []).some((l) => !(l?.realm && unit(l.realm.emission) && unit(l.realm.index))) || (r.live && r.live.floor !== HUNT_MULT))) return false;
  if (!legacyOk(ctx) && (r.engine?.legs || []).some(legFieldMissing)) return false;
  if (Array.isArray(r.drops) && r.drops.length && r.dropRolls === undefined) return false;
  if ((r.engine?.legs || []).some((l) => l?.oilUntil > 0)) return false;
  if ((r.engine?.legs || []).some((l) => legHeroesBad(l?.heroes, l?.from))) return false;
  if (!legsCutOk(kind ?? ctx?.entry?.kind, r)) return false;
  if (!legacyOk(ctx) && !legsFillOk(r)) return false;
  if (Array.isArray(r.dropRolls) && !r.dropRolls.filter((x) => x?.[1] === 'wave').every((x, i) => x[2] === i + 1)) return false;
  if (ctx?.entry && ctx.entries && !huntSpanOk(ctx.entry, r, ctx.entries)) return false;
  const actionId = ctx?.entry ? dataOf(ctx.entry).actionId ?? null : null;
  if (r.mult !== (r.fixed === true ? HUNT_MULT : spreadOf(u[0])) || splitWhy(r, PVP.share, actionId, ctx?.entry?.ts)) return false;
  const forgivenLate = r.forgiven !== undefined && r.forgivenWhy !== 'liveAhead';
  if (forgivenLate && Number.isFinite(ctx?.entry?.ts) && !(ctx.entry.ts < FORGIVE_REVEAL_UNTIL)) return false;
  if (r.gross !== undefined && r.earned !== Math.max(0, Math.floor(r.gross * r.mult * 1000))) return false;
  if (r.engine !== undefined && !checkHour(r, PVP.share, actionId, ctx?.entry?.ts).ok) return false;
  const drops = huntDropsOk(kind ?? ctx?.entry?.kind, r);
  if (drops === false) return false;
  const legsHeld = ctx?.entry && ctx.entries ? legsHeldOk(ctx.entry, r, ctx.entries, await dragonBoxKeys(ctx.entries, ctx.acct)) : true;
  const chain = ctx?.entry && ctx.entries ? legsChainOk(ctx.entry, r, ctx.entries) : true;
  const held = legsHeld === false || chain === false ? false : legsHeld === null || chain === null ? null : true;
  if (held === false) return false;
  if (ctx?.entry && ctx.entries && !legLevelsOk(ctx.entry, r, ctx.entries)) return false;
  if (ctx?.entry && ctx.entries && !legsHoldOk(ctx.entry, r, ctx.entries)) return false;
  if (ctx?.entry && ctx.entries && !legsHorseOk(ctx.entry, r, ctx.entries)) return false;
  if (ctx?.entry && ctx.entries && !legsLifeOk(ctx.entry, ctx.entries)) return false;
  if (ctx?.entry && ctx.entries && !legsGearOk(ctx.entry, r, ctx.entries)) return false;
  const gearTold = !(ctx?.entry && ctx.entries) || legsGearOk(ctx.entry, r, ctx.entries, true);
  if (r.dropRolls !== undefined) {
    if (!Array.isArray(r.dropRolls) || json(r.dropRolls.map((x) => x[0])) !== json(r.drops)) return false;
    for (const [, kind, k, items] of r.dropRolls) {
      const want = kind === 'boss' && k === null ? dropItems('boss') : kind === 'wave' && Number.isSafeInteger(k) && k >= 1 ? dropItems('wave', () => u[k]) : null;
      if (!want || json(want) !== json(items)) return false;
    }
  }
  if (fightRepeated(r.fight)) return false;
  let unread = false;
  for (const f of r.fight || []) {
    const p = await fightPaid(f, r, info, ctx?.context, ctx?.anchor);
    if (p === false) return false;
    if (p === null) unread = true;
  }
  return unread || drops === null || held === null || !gearTold || (forgivenLate && !Number.isFinite(ctx?.entry?.ts)) ? null : true;
}

async function fightPaid(f, r, info, read, anchor) {
  if (!f || !Number.isSafeInteger(f.day) || f.round !== fightRound(f.day, info) || f.end <= r.from || f.start >= r.to) return false;
  if (!Number.isSafeInteger(f.quarters) || f.quarters < 0 || !(f.bonus >= 0) || (f.locked && f.bonus !== 0)) return false;
  if (!(await verifyRound({ round: f.round, randomness: f.randomness, signature: f.signature }, info))) return false;
  let d;
  try { d = dailyFight(f.day, f.randomness, f.secret, info); } catch { return false; }
  if (d.commit !== f.commit || d.seed !== f.seed || d.start !== f.start || d.end !== f.end) return false;
  let rec;
  try { rec = typeof read === 'function' ? await read('fightCommit', { day: f.day }) : null; } catch { rec = null; }
  if (!rec || typeof rec !== 'object') return null;
  const c = dataOf(rec);
  if (!(await verifyChain([rec], { realm: true })).ok || !fightCommitBound(rec, info)) return false;
  if (c.day !== f.day || c.commit !== f.commit) return false;
  let p;
  try { p = await read('fightCommitProof', { seq: rec.seq }); } catch { p = null; }
  if (!p || typeof p !== 'object' || p.error) return null;
  const to = p.leaf?.seqTo;
  let run = [rec];
  if (Number.isSafeInteger(to) && to > rec.seq) {
    let more;
    try { more = await read('realmRange', { from: rec.seq + 1, to }); } catch { more = null; }
    if (!Array.isArray(more) || more.length !== to - rec.seq) return null;
    run = [rec, ...more];
  }
  const m = await checkProof({ ...p, seq: rec.seq }, run, rec.seq, REALM_ACCT);
  if (m.status === 'wait') return null;
  if (m.status !== 'ok' && run.length > 1) return null;
  if (m.status !== 'ok' || epochCloses(m.epoch) > roundTime(c.round, info)) return false;
  if (typeof anchor !== 'function') return null;
  const a = await anchor(m, rec).catch(() => null);
  if (a?.status === 'bad' || a?.status === 'missing') return false;
  return a?.status === 'ok' ? true : null;
}

export const REALM_ACCT = '0'.repeat(40);

const lootPaid = (r, amount, ctx) => {
  const delta = ctx?.entry ? dataOf(ctx.entry).delta || {} : {};
  const cut = r.roiCut || 0;
  const vault = r.roiVault || 0;
  return r.to === 'chest' && Number.isSafeInteger(r.paid) && r.paid >= 0 && cut >= 0 && vault >= 0 && vault <= cut
    && r.paid + cut === amount && (delta.chest || 0) === r.paid && (delta.warBal || 0) === vault
    && (cut > 0 || (r.roiPct === undefined && r.roiVault === undefined));
};

const noChestPay = (ctx) => !((ctx?.entry ? dataOf(ctx.entry).delta || {} : {}).chest);

export const RAID_INPUTS_FROM = Date.UTC(2026, 10, 13);
const legacyRaid = (draw, ctx) => legacyOk(ctx) && !!draw && roundTime(draw.round, ctx?.info) < RAID_INPUTS_FROM;

const HEX64 = /^[0-9a-f]{64}$/;
const strList = (x) => Array.isArray(x) && x.every((t) => typeof t === 'string');

function sealedListOk(u, a, r, ctx) {
  if (a.v !== 2 || r.v !== 2 || !HEX64.test(a.commit) || !HEX64.test(r.commit) || typeof r.list !== 'string') return false;
  if (a.pool !== undefined || a.same !== undefined || a.poolHash !== undefined || r.pool !== undefined || r.same !== undefined) return false;
  if (!strList(r.rows) || r.rows.some((t, i) => i > 0 && !(r.rows[i - 1] < t))) return false;
  const seq = ctx?.entry?.seq ?? -Infinity;
  const opens = (ctx?.entries || []).filter((x) => x.kind === 'pvpReroll' && x.seq > seq && dataOf(x).refs?.open?.list === r.list);
  if (opens.length > 1) return false;
  if (!opens.length || opens[0].redacted === true) return null;
  const d = dataOf(opens[0]);
  const o = d.refs.open;
  if (d.stage !== 'reveal' || typeof o.salt !== 'string' || !HEX64.test(o.salt) || !strList(o.pool) || new Set(o.pool).size !== o.pool.length) return false;
  if (!(Number.isSafeInteger(o.same) && o.same >= 0 && o.same <= o.pool.length)) return false;
  if (listCommit(LIST_SEAL, r.list, o.salt, { same: o.same, pool: o.pool }) !== a.commit) return false;
  const picked = pickSplit([...o.pool], o.same, u, PVP.list);
  const split = splitFlags(picked, o.pool, o.same);
  if (json(split) !== json(o.split) || json([...picked].sort()) !== json(r.rows)) return false;
  return listCommit(SPLIT_SEAL, r.list, o.salt, { same: o.same, pool: o.pool, split }) === r.commit;
}

const legacyOk = (ctx) => ctx?.mainnet !== true;

export const RAID_ACT_INPUTS_FROM = Date.UTC(2026, 10, 17, 1, 46);
const raidActInputs = (draw, ctx) => !legacyOk(ctx) || (!!draw && roundTime(draw.round, ctx?.info) >= RAID_ACT_INPUTS_FROM);

export const FREE_RAID_UNTIL = Date.UTC(2026, 10, 18, 18, 0);
const freeRaidOk = (draw, ctx) => legacyOk(ctx) && !!draw && roundTime(draw.round, ctx?.info) < FREE_RAID_UNTIL;

export const RAID_CAP_FROM = Date.UTC(2026, 10, 29, 15, 10);
export const DEF_RETURN_UNTIL = Date.UTC(2026, 10, 29, 15, 10);
const DEF_RETURN_PCT_BEFORE = 0.1;
const wholeMilli = (v) => Number.isSafeInteger(v) && v >= 0;

function raidLootOk(r, draw, ctx) {
  if (!wholeMilli(r.take) || !wholeMilli(r.lootLeft) || !wholeMilli(r.chest) || r.take > r.lootLeft) return false;
  return !(!!draw && roundTime(draw.round, ctx?.info) >= RAID_CAP_FROM && r.lootLeft > milli(Math.max(...Object.values(PVP.rarityCap))));
}

function defenseTakeOk(r, draw, ctx) {
  const take = r.take ?? 0;
  const ret = r.ret ?? 0;
  if (!wholeMilli(take) || !wholeMilli(ret) || (r.held ? take !== 0 : (!(take <= r.raidTake) || ret !== 0))) return false;
  if (ret > Math.floor(r.chest * DEF_RETURN_PCT_BEFORE)) return false;
  return ret === 0 || (!!draw && roundTime(draw.round, ctx?.info) < DEF_RETURN_UNTIL);
}

export function luckRulesAt(ts, round, info = QUICKNET) {
  const rt = roundTime(round, info);
  const t = Number.isFinite(ts) ? ts : rt;
  const out = FIELD_LUCK_RULES.filter((L) => t >= L.since && t < L.until && rt < L.until);
  if (t >= FIELD_LUCK_SINCE && rt >= FIELD_LUCK_SINCE - FIELD_LUCK_ROUND_GAP_MS) out.push(FIELD_LUCK);
  return out;
}

export const FIELD_LUCK_ROUND_GAP_MS = 90e3;

const countedFlatOf = (ctx) => (PRE_PRICE_FACTOR_BALANCES.has(dataOf(ctx?.entry || {}).balance) ? indexOnly(PVP_COUNTED_FLAT_BASE) : undefined);

const raidReplay = (r, draw, ctx) => (r.round !== draw.round ? []
  : luckRulesAt(ctx?.entry?.ts, draw.round, ctx?.info || QUICKNET).map((rule) => resolveRaid({ battle: r.battle, round: r.round, att: r.att, dfd: r.dfd, free: r.free, chest: r.chest, lootLeft: r.lootLeft, revenge: r.revenge }, draw.randomness, { rule, countedFlat: countedFlatOf(ctx) })));

const luckMatches = (o, r) => (o.luck ? o.luck.roll === r.roll && o.luck.up === r.upset && (r.u === undefined || o.luck.u === r.u)
  : r.roll === undefined && r.u === undefined);

const countedMatches = (o, r, ctx) => (r.countedMin === undefined ? o.counted === r.counted
  : Number.isFinite(r.countedMin) && r.countedMin > 0 && r.countedMin <= (r.chest / 1000) * PVP.counted * 1000
    && r.countedMin >= Math.min((r.chest / 1000) * PVP.counted * 1000, milli(Math.min(COUNTED_FLAT_MIN, PVP.countedFlat))) - 1e-6
    && r.counted === (o.won && o.take >= r.countedMin)
    && (!fieldsDue(ctx?.entry) || (typeof r.countedFlat === 'number' && r.countedFlat > 0
      && r.countedMin === Math.min((r.chest / 1000) * PVP.counted, r.countedFlat) * 1000)));

const COUNTED_FLAT_MIN = 400;

export const COLLECTIVE = new Set(['lotteryDraw', 'vigilPrize', 'bossPrize', 'dragonBox']);

const COLLECTIVE_KEY = {
  lotteryDraw: (r) => (Number.isSafeInteger(r.day) ? String(r.day) : null),
  bossPrize: (r) => (typeof r.event === 'string' && r.event ? r.event : null),
  vigilPrize: (r) => (typeof r.fight === 'string' && r.fight ? r.fight : null),
  dragonBox: (r) => (typeof r.fight === 'string' && r.fight && typeof r.box === 'string' && r.box ? `${r.fight}|${r.box}` : null),
};

export function collectiveTwin(rev, entries) {
  const keyOf = Object.hasOwn(COLLECTIVE_KEY, rev.kind) ? COLLECTIVE_KEY[rev.kind] : null;
  const key = keyOf ? keyOf(dataOf(rev).refs || {}) : null;
  if (key === null) return false;
  return entries.some((x) => x !== rev && x.seq !== rev.seq && x.kind === rev.kind && keyOf(dataOf(x).refs || {}) === key);
}

export function letterTwin(e, d, entries) {
  if (!((e.kind === 'mail' && d.stage === 'act') || (e.kind === 'mailBox' && d.stage === 'reveal'))) return false;
  const letter = d.refs?.letter;
  if (typeof letter !== 'string' || !letter) return true;
  return entries.some((x) => x !== e && x.seq !== e.seq && x.kind === e.kind && dataOf(x).stage === d.stage && dataOf(x).refs?.letter === letter);
}

export function achievementTwin(act, entries) {
  const claimed = (r) => (Array.isArray(r.claims) ? r.claims.map((c) => json(Array.isArray(c) ? [c[0], c[1]] : c)) : r.id !== undefined ? [json([r.id, r.tier])] : []);
  const releasedOf = (r) => (Array.isArray(r.released) ? r.released.map(json) : []);
  const from = Math.max(0, ...entries.filter((x) => x.seq < act.seq && (x.kind === 'account_reset' || x.kind === 'accountMoveIn')).map((x) => x.seq));
  const before = entries.filter((x) => x.kind === 'achievement' && x.seq > from && x.seq < act.seq && x.redacted !== true && dataOf(x).stage === 'act');
  const was = new Set(before.flatMap((x) => claimed(dataOf(x).refs || {})));
  const out = new Set(before.flatMap((x) => releasedOf(dataOf(x).refs || {})));
  const r = dataOf(act).refs || {};
  return claimed(r).some((k) => was.has(k)) || releasedOf(r).some((k) => out.has(k));
}

export function releasedHeld(released, ctx) {
  const at = (ctx?.act || ctx?.entry)?.seq;
  if (!Array.isArray(ctx?.entries) || !Number.isSafeInteger(at)) return false;
  const from = Math.max(0, ...ctx.entries.filter((x) => x.seq < at && (x.kind === 'account_reset' || x.kind === 'accountMoveIn')).map((x) => x.seq));
  const before = ctx.entries.filter((x) => x.kind === 'achievement' && x.seq > from && x.seq < at).sort((p, q) => p.seq - q.seq);
  const owed = new Set();
  let masked = false;
  for (const x of before) {
    if (x.redacted === true) { masked = true; continue; }
    const d = dataOf(x);
    if (d.stage !== 'act') continue;
    const r = d.refs || {};
    if (Array.isArray(r.released)) for (const y of r.released) owed.delete(json(y));
    if (Array.isArray(r.held)) for (const y of r.held) owed.add(json(y));
    if (r.held === true) owed.add(json([r.id, r.tier]));
  }
  if (released.every((x) => owed.has(json(x)))) return true;
  return masked ? null : false;
}


const NEVER_MASKED_KEYS = new Set(['rules', 'hash', 'prev', 'seal', 'seeds', 'beacons', 'round', 'randomness', 'chain',
  'headHash', 'prevHash', 'root', 'rh', 'commit', 'reveal', 'secret', 'proof', 'leaf', 'entry', 'entryHash', 'requestHash']);
const DELTA_MASKED_KIND = /^(withdraw|withdrawEarly|withdrawRefund)$/;
const isMaskText = (x) => x === 'hidden' || /(?:^|[^0-9a-f])hidden(?![0-9a-f])/.test(x) || /^.*:\*{8}:\d+$/.test(x);
const showsMaskText = (v) => (typeof v === 'string' ? isMaskText(v)
  : Array.isArray(v) ? v.some(showsMaskText) : v && typeof v === 'object' ? Object.values(v).some(showsMaskText) : false);

export function maskFits(kind, d) {
  if (/^wallet_swap_/.test(kind)) return false;
  const deltaOk = DELTA_MASKED_KIND.test(kind);
  const walk = (v, key, parent) => {
    if (Array.isArray(v)) return v.every((x) => walk(x, key, parent));
    if (v && typeof v === 'object') return Object.entries(v).every(([k, x]) => walk(x, k, key));
    if (typeof v !== 'string' || !isMaskText(v)) return true;
    return !NEVER_MASKED_KEYS.has(key) && !(parent === 'delta' && !deltaOk);
  };
  return walk(d, undefined, undefined);
}

export function withdrawRefundOk(x, entries) {
  const r = dataOf(x).refs || {};
  const before = (entries || []).filter((y) => y.seq < x.seq);
  const twin = before.filter((y) => y.kind === 'withdrawRefund' && dataOf(y).refs?.withdrawal === r.withdrawal);
  if (twin.some((y) => y.redacted !== true)) return false;
  const req = before.find((y) => (y.kind === 'withdraw' || y.kind === 'withdrawEarly') && y.redacted !== true && dataOf(y).actionId === r.withdrawal && dataOf(y).stage === 'act');
  if (!req) {
    const masked = before.some((y) => (y.kind === 'withdraw' || y.kind === 'withdrawEarly') && y.redacted === true);
    return before.some((y) => y.seq === 1) && !masked && !before.some((y) => y.kind === 'accountMoveIn') ? false : null;
  }
  const q = dataOf(req).refs || {};
  const pocket = q.from === 'sales' ? 'sales' : 'chest';
  if (r.amount !== q.amount || r.nonce !== q.nonce || r.lotsHash !== q.lotsHash || (r.from === 'sales') !== (q.from === 'sales')
    || !movesExactly(dataOf(x), { [pocket]: q.amount })) return false;
  return twin.length ? null : true;
}


const REFUND_POCKETS = ['warBal', 'chest', 'bot'];

const debitsOf = (od) => Object.fromEntries(REFUND_POCKETS.filter((k) => Number(od?.delta?.[k]) < 0).map((k) => [k, -od.delta[k]]));

const sumOf = (o) => Object.values(o).reduce((t, n) => t + n, 0);

function namedOrigin(entries, seq, hash, kind, actionId) {
  const o = Number.isSafeInteger(seq) ? entries.find((x) => x.seq === seq) : undefined;
  if (!o || hiddenRow(o) || maskedRow(o)) return 'untold';
  return o.hash === hash && o.kind === kind && dataOf(o).actionId === actionId ? o : 'rule';
}

function breedBackTo(paid, amount) {
  const out = {};
  let left = amount;
  for (const k of REFUND_POCKETS) {
    if (!(left > 0) || !(paid[k] > 0)) continue;
    out[k] = Math.min(left, paid[k]);
    left -= out[k];
  }
  return out;
}

export function pvpRankWhy(e, entries) {
  const d = dataOf(e);
  const r = d.refs;
  if (d.stage !== 'prize' || !plainObj(r) || !Number.isSafeInteger(r.day) || !Number.isSafeInteger(r.prize) || r.prize <= 0
    || r.pay !== 'pvpRank' || r.to !== 'chest' || !Number.isFinite(e.ts) || r.day >= Math.floor(e.ts / DAY_MS)) return 'rule';
  if (r.withheld !== undefined) {
    if (r.paid !== 0 || r.roiCut !== undefined || r.roiPct !== undefined || r.roiVault !== undefined) return 'rule';
    if (!movesExactly(d, {})) return 'amount';
  } else if (!lootPaid(r, r.prize, { entry: e }) || !movesExactly(d, { chest: r.paid, warBal: r.roiVault || 0 })) return 'amount';
  const { span, whole } = sinceWipe(entries, e.seq, RESET_KINDS);
  const rows = span.filter((x) => x.kind === 'pvpRank');
  if (rows.some((x) => !hiddenRow(x) && !maskedRow(x) && dataOf(x).refs?.day === r.day)) return 'duplicate';
  return whole && !rows.some((x) => hiddenRow(x) || maskedRow(x)) ? null : 'untold';
}

export function trialReleaseWhy(e, entries) {
  const d = dataOf(e);
  const r = d.refs;
  if (d.stage !== 'release' || !plainObj(r) || ![r.spent, r.released, r.left].every(Number.isSafeInteger) || r.spent <= 0 || r.released <= 0 || r.left < 0) return 'rule';
  if (releaseOf({ chest: r.left + r.released }, r.spent, 1) !== r.released) return 'rule';
  if (!movesExactly(d, { chest: r.released })) return 'amount';
  const { span, whole } = sinceWipe(entries, e.seq, RESET_KINDS);
  const cap = whole && !span.some((x) => x.ts < PRICE_FACTOR_FROM) ? TRIAL.chestCap : TRIAL_CAP_FACTOR1;
  if (r.left + r.released > cap * 1000) return 'rule';
  const prev = span.find((x) => x.kind === 'trialRelease');
  if (prev && (hiddenRow(prev) || maskedRow(prev))) return 'untold';
  if (prev) {
    const between = span.slice(0, span.indexOf(prev));
    if (between.some((x) => hiddenRow(x) || maskedRow(x))) return 'untold';
    const paid = between.filter((x) => x.kind === 'grantPay').reduce((t, x) => {
      const g = dataOf(x).refs || {};
      return t + (g.farmVoid ? g.released : g.amount);
    }, 0);
    if (!(r.left + r.released <= dataOf(prev).refs?.left - paid)) return 'rule';
  }
  if (!prev && !whole) return 'untold';
  const act = entries.find((x) => x.seq === e.seq - 1);
  if (!act || hiddenRow(act) || maskedRow(act) || typeof d.actionId !== 'string') return 'untold';
  const ad = dataOf(act);
  return ad.actionId === d.actionId && ad.stage === 'act' && ad.from === 'wallet' && chargeOf(ad) === r.spent ? null : 'untold';
}

export function inviteCommissionWhy(d) {
  const r = d.refs;
  const int0 = (n) => Number.isSafeInteger(n) && n >= 0;
  if (d.stage !== 'act' || !plainObj(r)) return 'rule';
  if (r.weekly !== undefined) {
    if (!int0(r.weekly) || !Array.isArray(r.items) || !r.items.length || !r.items.every((x) => plainObj(x) && int0(x.amount))
      || r.items.reduce((t, x) => t + x.amount, 0) !== r.weekly) return 'rule';
    return movesExactly(d, { chest: r.weekly }) ? 'untold' : 'amount';
  }
  if (r.released !== undefined) {
    const due = r.due ?? 0;
    if (!int0(r.released) || !int0(due) || due > r.released) return 'rule';
    return movesExactly(d, { chest: r.released - due }) ? 'untold' : 'amount';
  }
  if (r.void !== undefined) {
    if (!int0(r.taken)) return 'rule';
    return movesExactly(d, { chest: -r.taken }) ? 'untold' : 'amount';
  }
  if (r.forfeit !== undefined || r.held !== undefined) return movesExactly(d, {}) ? 'untold' : 'amount';
  if (r.spend === undefined) return 'rule';
  return Object.entries(plainObj(d.delta) ? d.delta : {}).every(([k, v]) => !v || (k === 'chest' && Number.isSafeInteger(v) && v > 0)) ? 'untold' : 'amount';
}

export const GAPS_A_REFUND_KINDS = new Set(['bossRefund', 'vigilRefund', 'orderRefund', 'auctionRefund', 'squireRefund', 'breedRefund', 'boatRefund', 'horseRefund', 'trainRefund']);

export function refundWhy(e, entries) {
  const d = dataOf(e);
  const r = d.refs;
  if (!plainObj(r)) return 'rule';
  const before = entries.filter((x) => x.seq < e.seq).sort((a, b) => b.seq - a.seq);
  const unread = (x) => hiddenRow(x) || maskedRow(x);
  const twin = (same) => {
    const rows = before.filter((x) => x.kind === e.kind);
    if (rows.some((x) => !unread(x) && same(dataOf(x).refs || {}, dataOf(x)))) return 'duplicate';
    return rows.some(unread) ? 'untold' : null;
  };
  switch (e.kind) {
    case 'bossRefund': {
      if (d.stage !== 'refund' || typeof d.actionId !== 'string' || !d.actionId || r.entry !== d.actionId) return 'rule';
      const t = twin((_, xd) => xd.actionId === d.actionId);
      if (t === 'duplicate') return t;
      const o = before.find((x) => x.kind === 'bossEntry' && !unread(x) && dataOf(x).actionId === d.actionId && dataOf(x).stage === 'act');
      if (!o) return 'untold';
      const od = dataOf(o);
      if (!Number.isSafeInteger(od.refs?.entry) || od.refs.entry < 0) return 'untold';
      const key = od.chain || od.delta?.chest ? 'chest' : od.delta?.warBal ? 'warBal' : 'bot';
      return movesExactly(d, od.refs.entry ? { [key]: od.refs.entry } : {}) ? t || 'untold' : 'amount';
    }
    case 'vigilRefund': {
      if (d.stage !== 'refund' || r.fight === undefined || r.fight === null) return 'rule';
      for (const x of before) {
        if (x.kind !== 'vigilEntry' && x.kind !== 'vigilRefund') continue;
        if (unread(x)) return 'untold';
        const xd = dataOf(x);
        if (xd.refs?.fight !== r.fight) continue;
        if (x.kind === 'vigilRefund') return 'duplicate';
        if (xd.stage !== 'act') continue;
        if (xd.refs.hero !== r.hero) return 'rule';
        const paid = xd.refs.paid;
        if (!Number.isSafeInteger(paid) || paid < 0) return 'untold';
        const key = xd.chain ? 'chest' : PAY_POCKET[xd.from];
        if (paid && !key) return 'untold';
        return movesExactly(d, paid ? { [key]: paid } : {}) ? 'untold' : 'amount';
      }
      return 'untold';
    }
    case 'orderRefund': {
      if (d.stage !== 'refund' || typeof r.order !== 'string' || !r.order) return 'rule';
      if (r.lamports !== undefined) {
        if (!movesExactly(d, {})) return 'amount';
      } else {
        if (!Number.isSafeInteger(r.amount) || r.amount <= 0) return 'rule';
        if (!movesExactly(d, { chest: r.amount })) return 'amount';
      }
      return twin((xr) => xr.order === r.order) || 'untold';
    }
    case 'auctionRefund': {
      if (d.stage !== 'refund' || typeof r.run !== 'string' || !r.run) return 'rule';
      let bid = null;
      for (const x of before) {
        if (x.kind !== 'auctionBid' && x.kind !== 'auctionRefund') continue;
        if (unread(x)) return 'untold';
        const xd = dataOf(x);
        if (xd.refs?.run !== r.run || xd.refs?.sol !== undefined) continue;
        if (x.kind === 'auctionRefund') return 'duplicate';
        if (xd.stage === 'act') { bid = xd; break; }
      }
      const burn = r.burn ?? 0;
      if (!Number.isSafeInteger(burn) || burn < 0 || (burn && r.expired !== true)) return 'rule';
      const delta = plainObj(d.delta) ? d.delta : {};
      if (Object.entries(delta).some(([k, v]) => v && (!(k === 'bot' || k === 'chest') || !Number.isSafeInteger(v) || v < 0))) return 'amount';
      if (!bid) return 'untold';
      const hold = bid.refs?.held;
      if (!Number.isSafeInteger(hold) || hold < 0) return 'untold';
      if (burn > hold) return 'rule';
      return Object.values(delta).reduce((t, v) => t + (v || 0), 0) === hold - burn ? 'untold' : 'amount';
    }
    case 'squireRefund': {
      if (d.stage !== 'refund' || typeof r.actionId !== 'string' || !r.actionId) return 'rule';
      const t = twin((xr) => xr.actionId === r.actionId);
      if (t === 'duplicate') return t;
      const o = namedOrigin(entries, r.seq, r.of, 'squire', r.actionId);
      if (typeof o === 'string') return o;
      const od = dataOf(o);
      const key = od.chain ? undefined : REFUND_POCKETS.find((k) => Number(od.delta?.[k]) < 0);
      if (!key) return 'rule';
      const paid = -od.delta[key];
      if (r.paid !== paid || !Number.isSafeInteger(r.base) || r.base <= 0 || r.excess !== paid - r.base || !(r.excess > 0)) return 'rule';
      return movesExactly(d, { [key]: r.excess }) ? t || 'untold' : 'amount';
    }
    case 'breedRefund': {
      if (d.stage !== 'refund' || !Array.isArray(r.breeds) || !r.breeds.length) return 'rule';
      const ids = r.breeds.map((b) => b?.actionId);
      if (new Set(ids).size !== ids.length) return 'duplicate';
      const t = twin((xr) => Array.isArray(xr.breeds) && xr.breeds.some((b) => ids.includes(b?.actionId)));
      if (t === 'duplicate') return t;
      const want = {};
      let sum = 0;
      let untold = !!t;
      for (const b of r.breeds) {
        if (!plainObj(b) || typeof b.actionId !== 'string' || !b.actionId) return 'rule';
        const o = namedOrigin(entries, b.seq, b.of, 'horseBreed', b.actionId);
        if (o === 'rule') return o;
        if (o === 'untold') { untold = true; continue; }
        const od = dataOf(o);
        if (od.stage !== 'act' || od.refs?.rarity !== b.rarity) return 'rule';
        let paid;
        if (od.chain) {
          if (b.onchain !== true || !Number.isSafeInteger(od.chain.amount) || od.chain.amount <= 0 || Object.keys(debitsOf(od)).length) return 'rule';
          paid = { chest: od.chain.amount };
        } else {
          if (b.onchain !== undefined) return 'rule';
          paid = debitsOf(od);
        }
        const total = sumOf(paid);
        if (b.paid !== total || !Number.isSafeInteger(b.fee) || b.fee <= 0 || b.refund !== total - b.fee || !(b.refund > 0)) return 'rule';
        for (const [k, n] of Object.entries(breedBackTo(paid, b.refund))) want[k] = (want[k] || 0) + n;
        sum += b.refund;
      }
      if (untold) return 'untold';
      if (r.refund !== sum) return 'rule';
      return movesExactly(d, want) ? 'untold' : 'amount';
    }
    case 'boatRefund':
    case 'horseRefund': {
      if (d.stage !== 'refund') return 'rule';
      const boat = e.kind === 'boatRefund';
      const items = boat ? [r] : r.horses;
      if (!Array.isArray(items) || !items.length) return 'rule';
      const ids = items.map((b) => b?.actionId);
      if (new Set(ids).size !== ids.length) return 'duplicate';
      const t = twin((xr) => (boat ? ids.includes(xr.actionId) : Array.isArray(xr.horses) && xr.horses.some((h) => ids.includes(h?.actionId))));
      if (t === 'duplicate') return t;
      const want = {};
      let untold = !!t;
      for (const b of items) {
        if (!plainObj(b) || typeof b.actionId !== 'string' || !b.actionId) return 'rule';
        const o = namedOrigin(entries, b.seq, b.of, boat ? 'boat' : 'horseBuy', b.actionId);
        if (o === 'rule') return o;
        if (o === 'untold') { untold = true; continue; }
        const od = dataOf(o);
        if (od.chain || (boat ? od.refs?.tier !== b.tier : od.refs?.horse !== b.horse)) return 'rule';
        const paid = debitsOf(od);
        if (b.paid !== sumOf(paid)) return 'rule';
        for (const [k, n] of Object.entries(paid)) want[k] = (want[k] || 0) + n;
      }
      if (untold) return 'untold';
      if (!boat && r.paid !== sumOf(want)) return 'rule';
      return movesExactly(d, want) ? 'untold' : 'amount';
    }
    case 'trainRefund':
      if (d.stage !== 'admin') return 'rule';
      return movesExactly(d, {}) ? 'untold' : 'amount';
    default:
      return 'untold';
  }
}

const refundOf = (id, entries) => (entries || []).find((y) => y.kind === 'withdrawRefund' && y.redacted !== true && dataOf(y).refs?.withdrawal === id) || null;

export function raidOnceOk(act, entries) {
  const ad = act ? dataOf(act) : null;
  if (!ad) return true;
  return !(entries || []).some((x) => {
    if (x === act || x.kind !== 'pvpRaid' || x.redacted === true) return false;
    const xd = dataOf(x);
    return xd.stage === 'act' && xd.actionId !== ad.actionId && ((ad.refs?.battle !== undefined && xd.refs?.battle === ad.refs.battle)
      || (Number.isSafeInteger(ad.draw?.round) && xd.draw?.round === ad.draw.round));
  });
}

export const NO_REVENGE_FROM = Date.UTC(2026, 11, 2);

const revengeOk = (a, r, ctx) => legacyOk(ctx) || !(a.revenge || r.revenge) || ctx.act?.ts < NO_REVENGE_FROM;

export function joustDayOk(act, entries) {
  const d = act ? dataOf(act) : null;
  if (!d || act.kind !== 'joust' || d.stage !== 'act' || d.refs?.match !== undefined || d.refs?.team !== undefined || d.refs?.redeem !== undefined || !Number.isFinite(act.ts)) return true;
  const day = joustDay(act.ts);
  const auto = d.refs?.auto !== undefined;
  let sure = 0;
  let unsure = 0;
  let autos = 0;
  for (const x of sinceWipe(entries || [], act.seq).span) {
    if (x.kind !== 'joust' || !Number.isFinite(x.ts) || joustDay(x.ts) !== day) continue;
    if (x.redacted === true) { unsure++; continue; }
    const xd = dataOf(x);
    if (xd.stage === 'reveal' && xd.refs?.cancelled !== true) sure++;
    if (auto && x.seq < act.seq && xd.stage === 'act' && xd.refs?.auto !== undefined) autos++;
  }
  if (auto) return autos >= JOUST_DAILY.perDay ? false : autos + unsure >= JOUST_DAILY.perDay ? null : true;
  if (sure >= JOUST.perDay) return false;
  return sure + unsure >= JOUST.perDay ? null : true;
}

const RAID_DAY_FROM = Date.UTC(2026, 10, 12);

export function raidDayOk(act, entries) {
  const d = act ? dataOf(act) : null;
  if (!d || act.kind !== 'pvpRaid' || d.stage !== 'act' || d.refs?.revenge === true || !Number.isFinite(act.ts) || act.ts < RAID_DAY_FROM) return true;
  const day = joustDay(act.ts);
  let sure = 0;
  let bought = 0;
  let unsure = false;
  for (const x of sinceWipe(entries || [], act.seq).span) {
    if (!Number.isFinite(x.ts) || joustDay(x.ts) !== day) continue;
    if (x.kind === 'adminAdjust') { unsure = true; continue; }
    if (x.kind !== 'pvpRaid' && x.kind !== 'pvpRaidBuy') continue;
    if (x.redacted === true) { unsure = true; continue; }
    const xd = dataOf(x);
    if (xd.stage !== 'act') continue;
    if (x.kind === 'pvpRaidBuy') bought++;
    else if (xd.refs?.revenge !== true) sure++;
  }
  if (sure < PVP.attacks + bought) return true;
  return unsure ? null : false;
}

const BREED_MS = HORSE_BREED.hours * 3600e3;

export function horseBreedActOk(act, entries, info = QUICKNET) {
  const d = act ? dataOf(act) : null;
  const a = d?.refs || {};
  if (!d || !(a.start === act.ts && a.end === a.start + BREED_MS && d.draw?.round === drawRound(a.end, info))) return false;
  const span = sinceWipe(entries || [], act.seq).span;
  let gen = 0;
  let told = 0;
  for (const id of [a.a, a.b]) {
    const src = span.find((y) => (y.kind === 'horseBuy' || y.kind === 'horseBirth') && dataOf(y).stage === 'act' && dataOf(y).refs?.horse === id);
    if (!src || src.redacted === true) continue;
    const s = dataOf(src).refs;
    if (s.rarity !== a.rarity) return false;
    const g = src.kind === 'horseBirth' ? s.gen : 0;
    if (!(Number.isSafeInteger(g) && g >= 0)) return false;
    gen = Math.max(gen, g);
    told++;
  }
  return told === 2 ? a.gen === gen + 1 : !(a.gen < gen + 1);
}

export function saleListOk(x, r, entries) {
  if (!x || !Array.isArray(entries)) return null;
  const before = entries.filter((y) => y.seq < x.seq);
  const same = (y, kind) => y.kind === kind && dataOf(y).refs?.listing === r.listing;
  if (before.some((y) => same(y, 'marketSale') && y.redacted !== true)) return false;
  const list = before.find((y) => same(y, 'marketList') && y.redacted !== true && dataOf(y).stage === 'act');
  const unsure = before.some((y) => (y.kind === 'marketList' || y.kind === 'marketCancel' || y.kind === 'marketSale') && y.redacted === true);
  if (!list) return before.some((y) => y.seq === 1) && !unsure && !before.some((y) => y.kind === 'accountMoveIn') ? false : null;
  if (dataOf(list).refs?.price !== r.price) return false;
  if (before.some((y) => same(y, 'marketCancel') && y.redacted !== true && y.seq > list.seq && dataOf(y).stage === 'act')) return false;
  return unsure ? null : true;
}

const RECORD_KINDS = new Set(['lotteryDraw', 'vigilPrize', 'bossPrize', 'horseBet', 'cupWeek', 'seaHunt']);

const actionShaped = (d, kind) => ['stage', 'actionId', 'delta', 'refs', 'draw', 'round'].some((k) => d[k] !== undefined)
  || [PRICES, RULES, STATIC_RULES, PAID].some((t) => Object.hasOwn(t, kind));

export function revealsFit(kind, a, revs) {
  const shown = revs.filter((x) => !(x.redacted === true)).map((x) => dataOf(x).refs || {});
  const parts = (key, max) => {
    const of = shown[0]?.of;
    if (!Number.isSafeInteger(max) || max < 1 || revs.length > max) return false;
    if (!shown.length) return true;
    if (!Number.isSafeInteger(of) || of < 1 || of > max || revs.length > of) return false;
    const seen = new Set();
    return shown.every((r) => r.of === of && Number.isSafeInteger(r[key]) && r[key] >= 1 && r[key] <= of && !seen.has(r[key]) && !!seen.add(r[key]));
  };
  if (kind === 'heroBox') return parts('box', a.boxes);
  if (kind === 'wheel' && Array.isArray(a.spins)) return parts('spin', a.spins.length) && (!shown.length || shown[0].of === a.spins.length);
  return revs.length <= 1 && (kind !== 'wheel' || shown.every((r) => r.of === undefined));
}

function bindWindowOk(act, ad, round, info) {
  if (!(round >= actionRound(act.ts, info))) return false;
  const r = ad.refs || {};
  const key = Object.hasOwn(TIMED_AT, act.kind) ? TIMED_AT[act.kind] : null;
  if (key) return Number.isFinite(r[key]) && round === drawRound(Math.max(act.ts, r[key]), info);
  if (act.kind === 'cupWeek') return cupWeekOk(r.week) && round === cupWeekRound(r.week, info);
  if (act.kind === 'horseBet') return Number.isSafeInteger(r.day) && round === betRound(r.day, info);
  if (act.kind === 'seaHunt') return huntEventOk(r.event) && round === huntRound(r.event, info);
  const gap = roundTime(round, info) - act.ts;
  return gap <= BIND_SLACK_MS ? true : gap <= BIND_LATE_MAX_MS ? null : false;
}

export const BIND_LATE_MAX_MS = 5 * 60e3;

function bookTimed(extra, draw, ctx) {
  return !!extra && extra.late !== true && Number.isSafeInteger(extra.sealedAt) && extra.sealedAt < roundTime(draw.round, ctx?.info);
}

function heroRankFitOk(ctx, fit) {
  if (!ctx?.act || !Array.isArray(ctx.entries)) return true;
  const rarity = heroRankBefore(ctx.entries, ctx.act.seq);
  const named = ctx.entries.some((x) => x.seq < ctx.act.seq && (x.kind === 'heroBox' || x.kind === 'heroRank' || x.kind === 'heroRankFree'));
  return typeof rarity !== 'string' || (rarity === 'free' && !named) || fit(rarity) === true;
}

export const DESCENT_RANK_FROM = Date.UTC(2026, 11, 8, 13, 0);

export const DESCENT_COMMON_FROM = Date.UTC(2026, 11, 20, 8, 0);

const SQUIRE_PROMO_GRACE_MS = 30 * 60e3;

export function bookJoinsOnce(book) {
  const rooms = new Map((book.rooms || []).map((b) => [b.code, b]));
  const last = new Map();
  let unknown = false;
  for (const j of book.joins) {
    const prev = last.get(j.lord);
    if (prev) {
      const b = prev.room ? rooms.get(prev.room) : null;
      const out = b && ((Number.isSafeInteger(b.cancelAt) && b.cancelAt >= prev.step && b.cancelAt <= j.step) || (b.kicks || []).some((k) => k.lord === j.lord && k.step >= prev.step && k.step <= j.step));
      if (prev.room && !b) unknown = true;
      else if (!out) return false;
    }
    last.set(j.lord, j);
  }
  return unknown ? null : true;
}

export function bossJoinsOk(ctx, ev) {
  const entries = ctx?.entries;
  const rev = ctx?.entry;
  if (!Array.isArray(entries) || !rev || !ctx.acct) return null;
  const mine = ev.book.joins.filter((j) => j.lord === ctx.acct);
  if (!mine.length) return true;
  const before = entries.filter((x) => x.seq < rev.seq);
  let unsure = !(before.some((x) => x.seq === 1) && before.length === rev.seq - 1);
  const acts = [];
  for (const x of before) {
    if (hiddenRow(x)) { unsure = true; continue; }
    if (x.kind !== 'bossEntry') continue;
    if (maskedRow(x)) { unsure = true; continue; }
    const d = dataOf(x);
    if (d.stage !== 'act' || d.refs?.event !== ev.eventId) continue;
    if (d.refs.hero === undefined && (d.refs.fee === 'entry' || d.refs.fee === 'room')) unsure = true;
    acts.push(d.refs);
  }
  for (const j of mine) {
    const hit = acts.some((a) => a.step === j.step && a.hero !== undefined && json(a.hero) === json(j.hero) && (a.room ?? null) === (j.room ?? null)
      && (j.entry == null || a.entry === undefined || a.entry === milli(j.entry)));
    if (!hit) return unsure ? null : false;
  }
  return unsure ? null : true;
}

export const LOTTERY_GRANT_KINDS = new Set(['achievement', 'auctionMint', 'login', 'crate', 'drop', 'first', 'quest', 'arkOpen',
  'wheel', 'pvpArk', 'passLevel', 'trainBox', 'dailyChest']);

function lotteryTicketsOn(x, day) {
  if (hiddenRow(x)) return null;
  if (maskedRow(x) && (x.kind === 'lottery' || LOTTERY_GRANT_KINDS.has(x.kind))) return null;
  const d = dataOf(x);
  const at = x.kind === 'lottery' ? (d.stage === 'act' ? d.refs : undefined) : d.refs?.lottery;
  if (at === undefined || at === null) return { n: 0, unproven: false };
  if (maskedRow(x)) return null;
  if (typeof at !== 'object' || !Number.isSafeInteger(at.day)) return { n: 0, unproven: false };
  if (at.day !== day) return { n: 0, unproven: false };
  if (x.kind === 'lottery' && !lotteryActTimeOk(x)) return { n: NaN, unproven: false };
  if (x.kind !== 'lottery' && !(Number.isFinite(x.ts) && x.ts >= at.day * 864e5 && x.ts < drawAt(at.day))) return { n: NaN, unproven: false };
  return { n: lotteryCountOk(at.n) ? at.n : NaN, unproven: false };
}

function lotteryCountOk(n) {
  return Number.isSafeInteger(n) && n >= 1 && n <= LOTTERY.maxTickets;
}

export function lotteryTicketsOk(rev, r, entries) {
  if (!rev || !Array.isArray(entries) || !Number.isSafeInteger(r.day)) return null;
  const from = r.day * 864e5 - 3600e3;
  let next = rev.seq;
  let sum = 0;
  let unproven = false;
  let reached = false;
  for (const x of entries.filter((y) => y.seq < rev.seq).sort((a, b) => b.seq - a.seq)) {
    if (x.seq !== next - 1) return null;
    next = x.seq;
    const t = lotteryTicketsOn(x, r.day);
    if (t === null) return null;
    sum += t.n;
    if (t.unproven) unproven = true;
    if (x.seq === 1 || x.ts < from) { reached = true; break; }
  }
  if (!reached || unproven) return null;
  return sum === r.tickets;
}

export function lotteryDayOk(act, entries) {
  const d = act ? dataOf(act) : null;
  if (!d || act.kind !== 'lottery' || d.stage !== 'act' || !Number.isSafeInteger(d.refs?.day)) return true;
  const day = d.refs.day;
  const from = day * 864e5 - 3600e3;
  const actMasked = maskedRow(act);
  if (!actMasked && !lotteryCountOk(d.refs.n)) return false;
  const own = actMasked ? 0 : d.refs.n;
  let sum = actMasked ? 0 : own;
  let unsure = actMasked;
  let reached = act.seq === 1 || act.ts < from;
  let next = act.seq;
  if (!reached) {
    for (const x of (entries || []).filter((y) => y.seq < act.seq).sort((a, b) => b.seq - a.seq)) {
      if (x.seq !== next - 1) break;
      next = x.seq;
      const t = lotteryTicketsOn(x, day);
      if (t === null || t.unproven) unsure = true;
      else if (Number.isNaN(t.n)) return false;
      else sum += t.n;
      if (x.seq === 1 || x.ts < from) { reached = true; break; }
    }
  }
  if (sum > LOTTERY.maxTickets) return false;
  return reached && !unsure ? true : null;
}

export function lotteryHeldOk(act, entries) {
  const r = dataOf(act).refs || {};
  if (r.held !== true || !Number.isSafeInteger(r.n)) return true;
  const { span, whole } = sinceWipe(entries || [], act.seq, RESET_KINDS);
  if (!whole) return null;
  let credit = 0;
  let used = r.n;
  const joinedIds = new Set(span.filter((y) => !hiddenRow(y) && Number.isSafeInteger(dataOf(y).refs?.lottery?.n)).map((y) => dataOf(y).actionId));
  const seen = new Set();
  const joined = new Map();
  for (const y of [...span].reverse()) {
    if (hiddenRow(y) || y.kind === 'accountMoveIn' || y.kind === 'accountMoveOut') return null;
    const d = dataOf(y);
    const yr = d.refs || {};
    const items = [];
    const walk = (o) => {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) { o.forEach(walk); return; }
      if (o.kind === 'ticket') items.push(Number.isSafeInteger(o.n) && o.n > 0 ? o.n : 1);
      Object.values(o).forEach(walk);
    };
    walk(yr);
    const named = items.reduce((t, k) => t + k, 0);
    const isHeld = y.kind === 'lottery' && d.stage === 'act' && yr.held === true;
    if (maskedRow(y) && (named || isHeld || yr.lottery !== undefined)) return null;
    const id = d.actionId ?? null;
    if (named && !(id !== null && seen.has(id))) {
      if (id !== null) seen.add(id);
      if (!Number.isSafeInteger(yr.lottery?.n) && !(id !== null && joinedIds.has(id))) {
        if ((joined.get(Math.floor(y.ts / 864e5)) || 0) >= LOTTERY.maxTickets) return null;
        credit += named;
      }
    }
    const at = y.kind === 'lottery' ? (d.stage === 'act' ? yr : null) : yr.lottery;
    if (at && Number.isSafeInteger(at.day) && Number.isSafeInteger(at.n) && at.n > 0) joined.set(at.day, (joined.get(at.day) || 0) + at.n);
    if (isHeld && Number.isSafeInteger(yr.n)) used += yr.n;
  }
  return used <= credit;
}

export function lotteryActTimeOk(act) {
  const d = act && !maskedRow(act) ? dataOf(act) : null;
  if (!d || act.kind !== 'lottery' || d.stage !== 'act' || !Number.isSafeInteger(d.refs?.day)) return true;
  return Number.isFinite(act.ts) && act.ts >= d.refs.day * 864e5 && act.ts < drawAt(d.refs.day);
}

const LOTTERY_SLACK_MS = 120e3;
export const LOTTERY_PINNED_DAY = Math.floor(Date.UTC(2026, 10, 20) / 86400e3);

export const VIGIL_PINNED_DAY = '2026-11-21';

export function vigilBound(r, draw, info, entries) {
  if (typeof r.fight === 'string' && r.fight.slice(0, 10) >= VIGIL_PINNED_DAY) {
    const at = fightStartOf(r.fight);
    if (at == null || draw.round !== drawRound(at, info)) return false;
  }
  const signups = entries.filter((x) => x.kind === 'vigilEntry' && dataOf(x).stage === 'act' && dataOf(x).refs?.fight === r.fight);
  if (!signups.length) {
    const whole = entries.some((x) => x.seq === 1) && !entries.some((x) => WIPE_KINDS.has(x.kind) || (x.kind === 'vigilEntry' && x.redacted === true));
    return whole ? false : null;
  }
  const at = roundTime(draw.round, info);
  if (signups.every((x) => { const s = dataOf(x).refs; return s.round === draw.round && s.chain === draw.chain && x.ts < at; })) return true;
  return typeof r.fight === 'string' && r.fight.slice(0, 10) >= VIGIL_PINNED_DAY ? false : null;
}

export const lotteryBound = (r, draw, info, mainnet = false) => {
  if (!Number.isSafeInteger(r.day) || roundTime(draw.round, info) <= drawAt(r.day)) return false;
  if (mainnet === true && r.day < LOTTERY_PINNED_DAY) return false;
  if (r.late === true) return r.rebound === undefined && draw.round === drawRound(drawAt(r.day) + LOTTERY_SLACK_MS, info);
  if (r.day >= LOTTERY_PINNED_DAY && (r.rebound !== undefined || draw.round !== drawRound(drawAt(r.day) + LOTTERY_SLACK_MS, info))) return false;
  if (r.sealedAt !== undefined && !(Number.isSafeInteger(r.sealedAt) && r.sealedAt < roundTime(draw.round, info))) return false;
  if (r.rebound !== undefined) {
    const rb = r.rebound;
    if (!Array.isArray(rb) || !rb.length || rb.at(-1).to !== draw.round) return false;
    for (let i = 0; i < rb.length; i++) {
      const x = rb[i] || {};
      if (!Number.isSafeInteger(x.from) || !Number.isSafeInteger(x.to) || x.to <= x.from || (i && rb[i - 1].to !== x.from)) return false;
      if (!Number.isSafeInteger(x.at) || x.at < roundTime(x.from, info) || x.at >= roundTime(x.to, info)) return false;
    }
  }
  return true;
};

export function fightCommitBound(e, info = QUICKNET) {
  const d = dataOf(e);
  if (e.kind !== 'fightCommit' || !Number.isSafeInteger(d.day) || d.round !== fightRound(d.day, info) || d.chain !== info.hash) return false;
  const due = roundTime(d.round, info);
  return e.ts < due && (Math.floor(e.ts / EPOCH_MS) + 1) * EPOCH_MS + CLOSE_GRACE_MS <= due;
}

export async function checkDragonKind(rec, info = QUICKNET) {
  const d = rec?.kindDraw;
  const m = /^r(\d+)-(\d+)-/.exec(rec?.id || '');
  if (!d || !m || d.chain !== info.hash || d.round !== roundAt(d.at, info) || !(await verifyRound(d, info))) return false;
  const u = await deriveOutcome(d.randomness, dragonDrawId(Number(m[1]), Number(m[2])), DRAGON_DRAW, 1);
  return dragonKindAt(u[0]) === rec.kind;
}

const EPOCH_MS = 3600e3;
const CLOSE_GRACE_MS = 5 * 60e3;
export const ANCHOR_WINDOW_MS = 2 * 3600e3;
export const epochCloses = (epoch) => (epoch + 1) * EPOCH_MS + CLOSE_GRACE_MS;
export const anchorDue = (epoch) => epochCloses(epoch) + ANCHOR_WINDOW_MS;
export const FUTURE_EPOCH_MS = 24 * 3600e3;
const futureEpoch = (epoch, now) => Number.isSafeInteger(epoch) && epoch * EPOCH_MS > now + FUTURE_EPOCH_MS;
export const EPOCH_TS_SLACK_MS = 10 * 60e3;
export const EPOCH_TS_FROM = 498486;

export async function verifyEntry(e, entries, opts = {}) {
  const info = opts.info || QUICKNET;
  const steps = { chain: 'skip', beacon: 'skip', bound: 'skip', rule: 'skip', merkle: 'skip', ...(opts.anchor ? { anchor: 'skip' } : {}) };
  let merkle;
  let anchor = null;
  let rulesNeed = null;
  let sigOnly = false;
  let revMasked = false;
  let sigWhy;
  const overdrawn = opts.mainnet === true && !pocketsOk(e, entries);
  const done = (r) => (overdrawn && r.status !== 'bad' ? done({ ...r, status: 'bad', why: 'rule' }) : {
    ...r, ...(merkle ? { merkle } : {}), ...(anchor ? { anchor } : {}),
    ...(anchor?.status === 'fail' && r.status !== 'bad' && r.status !== 'fail' ? { status: 'fail', why: 'anchor' } : {}),
    ...(steps.merkle === 'fail' && r.status !== 'bad' && r.status !== 'fail' ? { status: 'fail', why: 'merkle' } : {}),
  });
  const bad = (why, round) => done({ status: 'bad', steps, why, round });
  if (e.private === true && !(opts.realm === true && REALM_PRIVATE_KIND.test(e.kind))) return bad('private');
  if (opts.realm === true && e.redacted !== undefined) return bad('redacted');
  const masked = e.redacted === true && e.data != null && e.data !== 'null';
  if (masked && !showsMask(e.data)) return bad('mask');
  if (masked && !maskFits(e.kind, dataOf(e))) return bad('mask');
  const hidden =(round) => done({ status: 'hidden', steps, why: 'redacted', ...(round !== undefined ? { round } : {}) });
  const upTo = entries.filter((x) => x.seq <= e.seq);
  const c = await prefixChain(entries, upTo.length ? upTo : [e], opts.realm === true);
  const own = Number.isSafeInteger(e.seq) ? entries.find((x) => x.seq === e.seq) : undefined;
  const sameData = (x, y) => (typeof x === 'string' || typeof y === 'string' ? x === y : json(x ?? null) === json(y ?? null));
  const bound = !!own && (own === e || (own.hash === e.hash && own.prev === e.prev && own.ts === e.ts && own.kind === e.kind
    && own.redacted === e.redacted && own.private === e.private && sameData(own.data, e.data)));
  steps.chain = c.ok && bound ? 'ok' : 'bad';
  if (steps.chain === 'bad') return c.why === 'mask' ? { ...bad('chain/mask'), at: c.at } : bad('chain');
  if (opts.mainnet === true && e.kind === 'account_reset') return bad('rule');
  if (opts.mainnet === true && DEVNET_ONLY_KINDS.has(e.kind) && gapsA(e)) return bad('rule');
  if (e.kind === 'castleBuyback' && Number.isFinite(e.ts) && e.ts >= CASTLE_SALE_OFF_FROM) return bad('rule');

  const d = dataOf(e);
  if (e.redacted !== true && d.v === 2 && d.kind !== e.kind) return bad('chain');
  if (opts.merkle) {
    const m = await opts.merkle(e, entries).catch(() => null);
    if (m && typeof m === 'object') merkle = m;
    steps.merkle = (merkle ? merkle.status : m) || 'fail';
  }
  if (steps.merkle === 'bad') return bad('merkle');
  const ownRules = (x) => !(opts.rulesRef !== undefined && typeof x.rules === 'string' && x.rules && x.rules !== opts.rulesRef && opts.rulesRef !== 'any');
  if (opts.anchor && steps.merkle !== 'fail') {
    anchor = (await opts.anchor(merkle || { status: steps.merkle }, e).catch((err) => ({ status: 'fail', why: err.message }))) || null;
    if (anchor) steps.anchor = anchor.status;
    if (anchor?.status === 'bad' || anchor?.status === 'missing') return bad('anchor');
  }
  if (e.redacted === true && !masked) return hidden();
  if (e.private === true) return done({ status: 'hidden', steps, why: 'private' });
  if (actNamesProof(d)) return bad('draw', d.draw.round);
  const eras = new Map();
  const era = (x) => {
    if (!eras.has(x)) eras.set(x, stampEra(x, entries, { info, mainnet: opts.mainnet === true }));
    return eras.get(x);
  };
  const stampGate = (list, round) => {
    for (const x of list) {
      if (!x || !eraKind(x.kind)) continue;
      const r = era(x);
      if (r === 'bad') return bad('stamp', round);
      if (r === 'wait') return done({ status: 'wait', steps, why: 'stamp', ...(round !== undefined ? { round } : {}) });
    }
    return null;
  };
  const versionGate = (x, round) => {
    if (!x || x.redacted === true) return null;
    const xd = dataOf(x);
    if (xd.v === 2 || !actionShaped(xd, x.kind)) return null;
    const legacyDraw = xd.v === undefined && Number.isSafeInteger(xd.round) && typeof xd.randomness === 'string' && typeof xd.signature === 'string';
    if (!legacyDraw) return bad('version', round);
    if ((x.kind !== 'draw' && x.kind !== 'summon') || !noDelta(xd.delta) || !(roundTime(xd.round, info) < LEGACY_DRAW_UNTIL)) return bad('version', round);
    const v2 = (y) => y.redacted !== true && dataOf(y).v === 2;
    if (opts.mainnet === true || entries.some((y) => v2(y) && (y.seq < x.seq || (xd.actionId !== undefined && dataOf(y).actionId === xd.actionId)))) return bad('version', round);
    if (!entries.some((y) => y.seq === 1)) return done({ status: 'wait', steps, why: 'stamp', ...(round !== undefined ? { round } : {}) });
    return null;
  };
  if (!masked) {
    const g = versionGate(e, d.draw?.round ?? (Number.isSafeInteger(d.round) ? d.round : undefined));
    if (g) return g;
  }
  if (!masked && opts.mainnet === true && PRE_PRICE_FACTOR_BALANCES.has(d.balance)) return bad('stamp', d.draw?.round);
  let actProven = false;
  let actRules = null;
  if (!masked && d.stage === 'act' && !ownRules(d) && Object.hasOwn(PRICES, d.kind)) actRules = d.rules;
  if (!masked && d.stage === 'act' && ownRules(d) && Object.hasOwn(PRICES, d.kind)) {
    const g = stampGate([e], d.draw?.round);
    if (g) return g;
    const p = priceOk(e, era(e));
    if (p === false) return bad('price');
    actProven = p === true;
    if (GEAR_UPGRADE_KINDS.has(e.kind)) {
      const h = gearUpgradeHistoryOk(e, entries);
      if (h === false) return bad('price');
      if (h === null) { actProven = false; sigWhy ||= 'gear upgrade history not provable'; }
      const p = e.kind === 'gearUpgrade' ? gearUpPiecesOk(e, entries) : true;
      if (p === false) return bad('rule');
      if (p === null) { actProven = false; sigWhy ||= 'gear upgrade pieces not provable'; }
    }
    if (e.kind === 'gearRepair') {
      const p = gearRepairPiecesOk(e, entries);
      if (p === false) return bad('rule');
      if (p === null) { actProven = false; sigWhy ||= 'repaired pieces not provable'; }
    }
    if (e.kind === 'workyard') {
      const w = workyardHistoryOk(e, entries);
      if (w === false) return bad('rule');
      if (w === null) { actProven = false; sigWhy ||= 'workyard history not provable'; }
    }
    if (e.kind === 'fusion' || e.kind === 'heroDeath') {
      const l = lifeActOk(e, entries);
      if (l === false) return bad('rule');
      if (l === null) { actProven = false; sigWhy ||= 'mercenary life not provable'; }
    }
    if (e.kind === 'castleMerge') {
      const c = castleMergeHeldOk(e, entries);
      if (c === false) return bad('rule');
      if (c === null) { actProven = false; sigWhy ||= 'castles held not provable'; }
    }
    if (PIECE_CONSUMING_KINDS.has(e.kind) && fusePiecesFreeOk(e, entries) === null) { actProven = false; sigWhy ||= 'piece reuse not provable'; }
    if (e.kind === 'lottery') {
      const t = lotteryDayOk(e, entries);
      if (t === false) return bad('rule');
      if (t === null) { actProven = false; sigWhy ||= 'lottery day tickets not provable'; }
      const h = lotteryHeldOk(e, entries);
      if (h === false) return bad('price');
      if (h === null) { actProven = false; sigWhy ||= 'held tickets not provable'; }
    }
    if ((e.kind === 'train' || e.kind === 'joust') && (d.refs?.vouchers != null || d.refs?.redeem != null)) {
      const v = voucherChainOk(e, entries);
      if (v === false) return bad('price');
      if (v === null) { actProven = false; sigWhy ||= 'voucher balance not provable'; }
    }
  }
  if (!masked && e.kind === 'heroDeath') {
    const b = burialOk(e, entries);
    if (b === false) return bad('bound');
    if (b === null) { actProven = false; sigWhy ||= 'burial not provable'; }
  }
  if (!masked && e.kind === 'castleLife') {
    const b = burialOk(e, entries);
    if (b === false) return bad('bound');
    const l = lifeActOk(e, entries);
    if (l === false) return bad('rule');
    if (b === null || l === null) return done({ status: 'sig', steps, why: 'mercenary life not provable' });
  }
  if (!masked && d.stage === 'act' && e.kind === 'horseLevel' && horseLevelOk(e, entries) === false) return bad('rule');
  if (!masked && d.stage === 'act' && (e.kind === 'repair' || e.kind === 'marketList' || e.kind === 'marketBuy') && lifeActOk(e, entries) === false) return bad('rule');
  if (!masked && d.stage === 'act' && e.kind === 'horseFusion') {
    const h = horseFusionInputsOk(e, entries);
    if (h === false) return bad('rule');
    if (h === null) { actProven = false; sigWhy ||= 'horse fusion inputs not provable'; }
  }
  if (!masked && d.stage === 'act' && (e.kind === 'heroRank' || e.kind === 'heroRankFree')) {
    const f = heroRankFromOk(e, entries);
    if (f === false) return bad('rule');
    if (f === null) { actProven = false; sigWhy ||= 'hero rank not provable'; }
  }
  if (!masked && d.stage === 'act' && e.kind === 'heroReroll') {
    const f = heroRerollFromOk(e, entries);
    if (f === false) return bad('rule');
    if (f === null) { actProven = false; sigWhy ||= 'hero stats not provable'; }
  }
  if (!masked && d.stage === 'act' && JOB_ACT_KINDS.has(e.kind) && jobActOk(e, entries) === false) return bad('rule', d.draw?.round);
  if (!masked && d.stage === 'act' && e.kind === 'farmWorker' && d.refs?.heroesIn !== undefined && tradeHeldOk(e, entries) === null) {
    actProven = false;
    sigWhy ||= 'trade mercenaries not provable';
  }
  if (!masked && d.stage === 'act' && e.kind === 'heroUnstake') {
    const h = heroUnstakeOk(e, entries);
    if (h === false) return bad('amount', d.draw?.round);
    if (h === true && ownRules(d)) actProven = true;
    else if (h === null) sigWhy ||= 'hero stake history not provable';
  }
  if (!masked && d.stage === 'act' && e.kind === 'unstake') {
    const h = unstakeOk(e, entries);
    if (h === false) return bad('amount', d.draw?.round);
    if (h === null) sigWhy ||= 'stake history not provable';
    else if (d.refs.cards !== undefined || d.refs.potions !== undefined) sigWhy ||= 'stake yield not provable';
    else if (ownRules(d)) actProven = true;
  }
  if (!masked && !lotteryActTimeOk(e)) return bad('rule');
  if (!masked && withdrawIdReused(e, entries)) return bad('duplicate');
  if (!masked && d.v === 2 && d.stage === 'act') {
    const w = grantActWhy(e, d, entries, era);
    if (w === 'untold') { sigOnly = true; sigWhy ||= 'history not provable'; } else if (w) return bad(w, d.draw?.round);
  }
  if (!masked && d.stage === 'act' && chainSigReused(e, d, entries)) return bad('duplicate', d.draw?.round);
  if (!masked && d.stage === 'act') {
    const reused = actionIdReused(e, d, entries);
    if (reused) return bad('duplicate', d.draw?.round);
    if (reused === null) { sigOnly = true; sigWhy ||= 'action history not provable'; }
  }
  if (!masked && d.v === 2 && SOL_AUCTION_KINDS.has(e.kind) && plainObj(d.refs) && d.refs.sol !== undefined) {
    const w = await solEntryWhy(e.kind, d);
    if (w) return bad(w);
    const key = solEntryKey(e.kind, d);
    if (entries.some((x) => x.seq !== e.seq && x.kind === e.kind && dataOf(x).refs?.sol !== undefined && solEntryKey(x.kind, dataOf(x)) === key)) return bad('duplicate');
    const sig = solEntrySig(e.kind, d);
    if (opts.solTx && typeof sig === 'string') {
      const got = await Promise.resolve(opts.solTx(sig, e)).catch(() => undefined);
      if (got === null) { actProven = false; sigWhy ||= 'sol transaction not provable'; }
      else if (!Array.isArray(got?.events)) return done({ status: 'fail', steps, why: 'solTx' });
      else {
        const wallet = typeof opts.wallet === 'function' ? await Promise.resolve(opts.wallet(e, entries, got.events)).catch(() => null) : opts.wallet;
        const m = solEventsWhy(e.kind, d, got.events, wallet, got.runRef);
        if (!m) {
          steps.rule = 'ok';
          actProven = true;
        } else if (m === 'event' && solEventWallets(got.events).some((w) => !solEventsWhy(e.kind, d, got.events, w, got.runRef))) { actProven = false; sigWhy ||= 'sol wallet not proven'; }
        else return bad(m);
      }
    } else sigWhy ||= 'sol transaction not read';
  }
  if (!masked && d.v === 2 && d.stage === 'act' && !Object.hasOwn(PRICES, e.kind) && !GRANT_CHECKED.has(e.kind) && !ACT_CREDIT_KINDS.has(e.kind) && !Object.hasOwn(STATIC_RULES, e.kind)
    && e.kind !== 'arkOpen' && !(e.kind === 'auctionMint' && d.refs?.item !== undefined)
    && e.kind !== 'heroUnstake'
    && e.kind !== 'unstake'
    && !(e.kind === 'inviteCommission' && !d.draw)
    && Object.values(plainObj(d.delta) ? d.delta : {}).some((v) => v && !(v < 0))) return bad('amount', d.draw?.round);
  if (!masked && d.v === 2 && rev2212(e) && !creditStageOk(e.kind, d)) return bad('amount', d.draw?.round);
  if (!masked && d.v === 2 && e.kind === 'schoolPay') {
    const w = schoolPayWhy(e, d);
    if (w) return bad(w, d.draw?.round);
    if (rev2212(e)) sigWhy ||= 'school contract not provable';
  }
  if (!masked && e.kind === 'port') {
    const w = d.v === 2 ? portWhy(e, d, entries) : 'rule';
    if (w) return bad(w);
    sigWhy ||= PORT_WHY;
  }
  if (!masked && e.kind === 'level' && Number.isFinite(e.ts) && e.ts >= LEVEL_UP_END) return bad('rule');
  if (!masked && d.stage === 'act' && (e.kind === 'duel' || e.kind === 'joust' || (e.kind === 'horseRace' && d.refs?.match !== undefined))) {
    const g = versionGate(joustCharge(e, entries), d.draw?.round) || stampGate([joustCharge(e, entries)], d.draw?.round);
    if (g) return g;
    const m = matchJoinOk(e, entries, era);
    if (m === false) return bad('bound', d.draw?.round);
    if (m === 'wait') return done({ status: 'wait', steps, why: 'act', ...(d.draw ? { round: d.draw.round } : {}) });
    if (joustDayOk(e, entries) === false) return bad('bound', d.draw?.round);
    if (d.refs?.match !== undefined) actProven = true;
  }
  if (!masked && d.v === 2 && GRANT_CHECKED.has(d.kind) && ownRules(d)) {
    const g = await checkGrant(e, d, opts, entries);
    if (g === 'bad') return bad('rule');
    if (g === 'usdRef') return bad('usdRef');
    if (g === 'wait') return done({ status: 'wait', steps, why: 'usdRef' });
    if (g === 'ok') { steps.rule = 'ok'; actProven = true; }
  }
  if (!masked && d.v === 2 && GRANT_CHECKED.has(d.kind) && !ownRules(d)) actRules ||= d.rules;
  if (!masked && opts.claimRef) {
    const cr = await checkClaimRef(e, d, opts.claimRef);
    if (cr) steps.claim = cr;
    if (cr === 'bad') return bad('claimRef');
    const unpinnedBridge = !!d.refs?.bridge && opts.claimRef.bridgeFrom == null;
    if ((cr === 'pending' || cr === 'ok') && refundOf(d.actionId, entries)) {
      if (cr === 'ok' && !unpinnedBridge) return bad('claimRef');
      if (cr === 'ok' && unpinnedBridge) return done({ status: 'wait', steps, why: 'bridgePin' });
      steps.claim = 'refunded';
    }
    if (cr === 'ok' && unpinnedBridge && steps.claim === 'ok') return done({ status: 'wait', steps, why: 'bridgePin' });
    if (cr === 'fail' || cr === 'unchecked') return done({ status: 'wait', steps, why: 'claimRef' });
  }
  const squireRef = d.refs?.usd ?? d.refs?.dayRef;
  if (!masked && d.stage === 'act' && d.kind === 'squire' && squireRef !== undefined) {
    steps.usd = await checkSquireUsd(squireRef, e.ts, opts.usdDay);
    if (steps.usd === 'bad') return bad('usdRef');
    if (steps.usd === 'wait') return done({ status: 'wait', steps, why: 'usdRef' });
  }
  if (!d.draw && d.v === 2 && d.stage === 'reveal' && e.kind === 'duel') {
    if (masked) return hidden();
    const acts = entries.filter((x) => dataOf(x).actionId === d.actionId && dataOf(x).stage === 'act');
    const act = acts.length === 1 && acts[0].seq < e.seq ? acts[0] : null;
    if (!act || entries.some((x) => dataOf(x).actionId === d.actionId && dataOf(x).stage === 'cancel')) return bad('bound');
    if (actNamesProof(dataOf(act))) return bad('draw');
    if (act.kind !== 'duel' || entries.filter((x) => dataOf(x).actionId === d.actionId && dataOf(x).stage === 'reveal').length > 1) return bad('bound');
    const g = versionGate(act) || versionGate(joustCharge(act, entries)) || stampGate([act, joustCharge(act, entries)]);
    if (g) return g;
    const m = matchJoinOk(act, entries, era);
    if (m === false) return bad('bound');
    if (m === 'wait') return done({ status: 'wait', steps, why: 'act' });
    steps.bound = 'ok';
    if (!ownRules(d)) return done({ status: 'rules', steps: { ...steps, rule: 'other' }, rules: d.rules });
    const ar = dataOf(act).refs || {};
    const rr = d.refs || {};
    let ok;
    try { ok = RULES.duel.check([], ar, rr, null, null, { entries, acct: opts.acct || acctOf(entries), entry: e, act, info, era }); } catch { ok = false; }
    if (ok !== true) return bad('rule');
    if (paidOk('duel', ar, rr, { entry: e }) === false) return bad('amount');
    const duelOk = () => (maskedRow(act) || maskedRow(joustCharge(act, entries)) ? hidden() : done({ status: 'ok', steps }));
    if (rr.cancelled) {
      steps.rule = 'ok';
      return duelOk();
    }
    let log;
    try { log = opts.duelLog ? await opts.duelLog(ar.match) : null; } catch { log = null; }
    const c = await checkDuelLog(log, {
      match: ar.match, logHash: rr.log, a: ar.a.fighter, b: ar.b.fighter, max: DUEL_FIGHT.maxTicks,
      end: { winner: rr.winner, reason: rr.reason, tick: rr.ticks, hpA: rr.hpA, hpB: rr.hpB },
    });
    if (c.status === 'bad') return bad(c.why);
    if (c.status !== 'ok') {
      const why = !opts.duelLog ? 'duel log not read' : c.status === 'owner' ? 'duel log v1 not public' : 'duel log not available';
      return done({ status: 'sig', steps, why });
    }
    steps.rule = 'ok';
    if (rr.withheld !== undefined && !(maskedRow(act) || maskedRow(joustCharge(act, entries)))) return done({ status: 'sig', steps, why: WITHHELD_WHY });
    return duelOk();
  }
  if (d.draw && (Object.hasOwn(STATIC_PAID, e.kind) || e.kind === 'duel')) return bad('draw', Number.isSafeInteger(d.draw.round) ? d.draw.round : undefined);
  if (!d.draw) {
    if (d.v === 2 && d.stage === 'reveal' && Object.hasOwn(RULES, e.kind)) return bad('draw');
    if (d.v === undefined && Number.isSafeInteger(d.round) && typeof d.randomness === 'string' && typeof d.signature === 'string') {
      const proof = { round: d.round, chain: d.chain, randomness: d.randomness, signature: d.signature };
      if (d.chain !== info.hash || !(await verifyRound(proof, info).catch(() => false))) return bad('beacon', d.round);
      steps.beacon = 'ok';
      return masked ? hidden(d.round) : done({ status: 'sig', steps, round: d.round });
    }
    if (masked) return hidden();
    if (e.kind === 'withdrawRefund' && d.v === 2 && withdrawRefundOk(e, entries) === false) return bad('rule');
    if (e.kind === 'roiUsd' && d.v === 2 && d.refs?.event === 'roiFix') {
      if (!noDelta(d.delta) || !roiFixOk(d.refs, opts.acct || acctOf(entries), switchCxBefore(e, entries))) return bad('rule');
      sigWhy ||= 'roi fix row not public';
    }
    if (e.kind === 'roiUsd' && d.v === 2 && d.refs?.event === 'roiRebase') {
      if (!(Number(e.ts) >= ARK_REBASE_FROM) || !noDelta(d.delta) || !roiRebaseOk(d.refs)) return bad('rule');
      sigWhy ||= 'roi rebase state not public';
    }
    if (e.kind === 'roiUsd' && d.v === 2 && d.refs?.event === 'roiFixUndo') {
      if (!noDelta(d.delta) || !roiFixUndoOk(d.refs)) return bad('rule');
      sigWhy ||= 'roi fix undo state not public';
    }
    if (e.kind === 'roiUsd' && d.v === 2 && d.refs?.event === 'roiFixCvUndo') {
      if (!(Number(e.ts) >= ROI_FIX_CV_UNDO_FROM) || !noDelta(d.delta) || !roiFixCvUndoOk(d.refs, fixRefsAt(e, d.refs?.fixSeq, entries))) return bad('rule');
      sigWhy ||= 'roi fix cv undo state not public';
    }
    if (d.v === 2) {
      let gw;
      if (e.kind === 'pvpRank') {
        if (d.refs?.withheld !== undefined && !withheldOk(d.refs, { entry: e })) return bad('rule');
        gw = pvpRankWhy(e, entries);
        if (d.refs?.withheld !== undefined) sigWhy ||= WITHHELD_WHY;
        else if (gw === null || gw === 'untold') sigWhy ||= 'pvp rank close not public';
      } else if (e.kind === 'mail' && d.stage === 'act') {
        gw = mailOpenWhy(e, entries);
        if (gw === null && !sigOnly) { steps.rule = 'ok'; actProven = true; }
      } else if (e.kind === 'trialRelease') {
        gw = trialReleaseWhy(e, entries);
        if (gw === null) { steps.rule = 'ok'; actProven = true; } else if (gw === 'untold') sigWhy ||= 'release spend not provable';
      } else if (e.kind === 'inviteCommission' && d.stage === 'act') {
        gw = inviteCommissionWhy(d);
        if (!gapsA(e) && Object.entries(plainObj(d.delta) ? d.delta : {}).some(([k, v]) => v && !(v < 0) && !(k === 'chest' && Number.isSafeInteger(v)))) return bad('amount');
        if (gw === 'untold') sigWhy ||= 'commission not provable';
      } else if (GAPS_A_REFUND_KINDS.has(e.kind) && !(e.kind === 'auctionRefund' && d.refs?.sol !== undefined)) {
        gw = refundWhy(e, entries);
        if (gw === 'untold') sigWhy ||= 'refund reason not provable';
      }
      if (gw && gw !== 'untold' && gapsA(e)) return bad(gw);
    }
    if (e.kind === 'horseRace' && d.v === 2 && horseRefundRow(e)) {
      const h = horseRefundOk(e, entries);
      if (h === false) return bad('rule');
      if (h === 'wait') return done({ status: 'wait', steps, why: 'act' });
      if (h === true) { steps.rule = 'ok'; actProven = true; }
    }
    if (e.kind === 'descent' && d.v === 2 && d.stage === 'act' && d.refs?.start !== true && !descentFinishOk(d.refs)) return bad('rule');
    const rcy = d.refs && typeof d.refs === 'object' ? d.refs.roiRecycled : undefined;
    if (e.kind !== 'marketBuy' && rcy !== undefined && (!Number.isSafeInteger(rcy) || rcy <= 0
      || (Number.isSafeInteger(d.chain?.amount) && rcy > d.chain.amount))) return bad('rule');
    const hasStatic = Object.hasOwn(STATIC_RULES, e.kind) && d.v === 2;
    if (hasStatic && (!d.refs || typeof d.refs !== 'object')) return bad('rule');
    const st = hasStatic ? STATIC_RULES[e.kind].check(d.refs, d, e, entries) : null;
    if (st === false) return bad('rule');
    if (hasStatic && rewardTwin(e, d, entries)) return bad('rule');
    if (letterTwin(e, d, entries)) return bad('bound');
    if (hasStatic && Object.hasOwn(STATIC_PAID, e.kind) && STATIC_PAID[e.kind](d.refs, d, opts, e) === false) return bad('amount');
    if (st === true) steps.rule = 'ok';
    else if (st === null && e.kind === 'huntLive') sigWhy ||= 'hunt tick chain not provable';
    if (actRules) return done({ status: 'rules', steps: { ...steps, rule: 'other' }, rules: actRules });
    if (st !== true && !actProven) {
      if (inertEntry(e, d, opts)) return done({ status: 'ok', steps: { ...steps, rule: 'none' }, why: 'no value moved' });
      if (e.kind === 'create' && opts.acct && plainObj(d) && d.acct !== opts.acct) return bad('rule');
      return done({ status: 'sig', steps, why: sigWhy || 'no rule' });
    }
    return done({ status: 'ok', steps });
  }

  if (masked && !d.draw.randomness) return hidden(d.draw.round);
  if (!d.draw.randomness && (d.stage === 'reveal' || (d.stage !== 'act' && !movesExactly(d, {})))) return bad('draw', d.draw.round);
  const same = (x) => d.actionId && dataOf(x).actionId === d.actionId;
  const idLost = masked && typeof d.actionId === 'string' && /^(?:[a-z]{2}-)?hidden$/.test(d.actionId);
  const live = idLost ? { act: null, cancelled: false } : liveAct(e, entries, info);
  if (live === 'wait') return done({ status: 'wait', steps, why: 'act', round: d.draw.round });
  if (!live) return bad('bound', d.draw.round);
  const reveals = d.draw.randomness ? [e] : live.cancelled ? [] : entries.filter((x) => same(x) && dataOf(x).draw?.randomness);
  if (!reveals.length) return done({ status: 'wait', steps, round: d.draw.round });
  const act = live.act;
  const round = d.draw.round;
  if (act && actNamesProof(dataOf(act))) return bad('draw', round);
  if (!masked && act) {
    const g = versionGate(act, round) || (act.kind === 'joust' ? versionGate(joustCharge(act, entries), round) : null);
    if (g) return g;
    const revs = entries.filter((x) => same(x) && x !== act && dataOf(x).draw?.randomness);
    if (revs.some((x) => x.kind !== act.kind || dataOf(x).stage !== 'reveal' || x.seq < act.seq) || !revealsFit(act.kind, dataOf(act).refs || {}, revs)) return bad('bound', round);
    if (act.kind === 'achievement' && achievementTwin(act, entries)) return bad('bound', round);
    if (act.kind === 'passLevel' && act.redacted !== true && dataOf(act).stage === 'act') {
      if (!passCreditOk(act)) return bad('amount', round);
      if (!passSeasonOk(act)) return bad('bound', round);
      const once = passClaimOnce(act, entries);
      if (once === false) return bad('bound', round);
      if (once === null && !entries.some((x) => x.seq === 1)) return done({ status: 'wait', steps, why: 'act', round });
      if (once === null) { sigOnly = true; sigWhy ||= 'pass claim history not provable'; }
      const owned = passOwnedOk(act, entries);
      if (owned === false) return bad('bound', round);
      if (owned === null && !entries.some((x) => x.seq === 1)) return done({ status: 'wait', steps, why: 'act', round });
      if (owned === null) { sigOnly = true; sigWhy ||= 'pass ownership not provable'; }
    }
  }
  let actSigMasked = false;
  const actMasked = !masked && !!act && ((act !== e && maskedRow(act))
    || ((act.kind === 'joust' || act.kind === 'duel' || act.kind === 'horseRace') && joustCharge(act, entries) !== act && maskedRow(joustCharge(act, entries))));
  if (!masked && act && act !== e && !ownRules(dataOf(act)) && Object.hasOwn(PRICES, act.kind)) actRules ||= dataOf(act).rules;
  if (!masked && act && act !== e && ownRules(dataOf(act)) && Object.hasOwn(PRICES, act.kind)) {
    const g = stampGate([act], round);
    if (g) return g;
    const ad = dataOf(act);
    actSigMasked = act.redacted === true && act.data != null && act.data !== 'null' && ad.chain?.sig === 'hidden';
    if (!actSigMasked && priceOk(act, era(act)) === false) return bad('price', round);
  }
  if (!masked && act && act.kind === 'summon' && act.redacted !== true && ownRules(dataOf(act)) && mint200Late(act)) { sigOnly = true; sigWhy ||= 'sale time not provable'; }
  if (!masked && act && act.kind === 'heroReroll' && ownRules(dataOf(act)) && dataOf(act).refs?.free !== undefined) {
    const f = act.redacted === true ? null : heroRollFreeOk(act, entries);
    if (f === false) return bad('price', round);
    if (f === null) { sigOnly = true; sigWhy ||= 'free roll credit not provable'; }
  }
  if (!masked && act && act !== e && (act.kind === 'train' || act.kind === 'joust') && ownRules(dataOf(act)) && dataOf(act).refs?.vouchers != null) {
    const v = act.redacted === true ? null : voucherChainOk(act, entries);
    if (v === false) return bad('price', round);
    if (v === null) { sigOnly = true; sigWhy ||= 'voucher balance not provable'; }
  }
  if (!masked && act && act.kind === 'fusion' && act.redacted !== true && ownRules(dataOf(act)) && dataOf(act).stage === 'act') {
    const f = fusionTierOk(act, entries);
    if (f === false) return bad('mint', round);
    if (f === null && refTier(dataOf(act).refs)) { sigOnly = true; sigWhy ||= 'fusion tier not provable'; }
    if (fusionHeldOk(act, entries) === false) return bad('rule', round);
    const inputs = fusionInputsOk(act, entries);
    if (inputs === false) return bad('rule', round);
    if (lifeActOk(act, entries) === false) return bad('rule', round);
    if (inputs === null) { sigOnly = true; sigWhy ||= 'fusion inputs not provable'; }
  }
  if (!masked && act && act.kind === 'farmWorker' && act.redacted !== true && dataOf(act).stage === 'act' && dataOf(act).refs?.heroesIn !== undefined
    && tradeHeldOk(act, entries) === null) { sigOnly = true; sigWhy ||= 'trade mercenaries not provable'; }
  if (!masked && act && (act.kind === 'heroRank' || act.kind === 'heroRankFree') && act.redacted !== true && dataOf(act).stage === 'act') {
    const f = heroRankFromOk(act, entries);
    if (f === false) return bad('rule', round);
    if (f === null) { sigOnly = true; sigWhy ||= 'hero rank not provable'; }
  }
  if (!masked && act && act.kind === 'heroReroll' && act.redacted !== true && dataOf(act).stage === 'act') {
    const f = heroRerollFromOk(act, entries);
    if (f === false) return bad('rule', round);
    if (f === null) { sigOnly = true; sigWhy ||= 'hero stats not provable'; }
  }
  if (!masked && act && act.kind === 'gearFusion' && act.redacted !== true && dataOf(act).stage === 'act' && fusePiecesFreeOk(act, entries) === null) {
    sigOnly = true;
    sigWhy ||= 'piece reuse not provable';
  }
  if (!masked && act && act.kind === 'gearFusion' && act.redacted !== true && dataOf(act).stage === 'act') {
    const p = gearFusePiecesOk(act, entries);
    if (p === false) return bad('rule', round);
    if (p === null) { sigOnly = true; sigWhy ||= 'gear fusion pieces not provable'; }
  }

  const rebinds = act && d.actionId ? entries.filter((x) => dataOf(x).refs?.rebind?.send === d.actionId) : [];
  if (rebinds.length > 1) return bad('bound', round);
  const rebind = rebinds[0] || null;
  const rebindMasked = !!rebind && rebind.redacted === true && rebind.data != null && rebind.data !== 'null';
  const movedTo = (r, rev) => {
    const m = rebind && dataOf(rebind).refs.rebind;
    return m && m.round === r && m.chain === info.hash && rebind.seq > act.seq && rebind.seq < rev.seq ? rebind : null;
  };
  const REBIND_OF = { voyageSpeedup: 'voyageSend', dungeonSpeedup: 'dungeonSend' };
  const rebindOk = (x, r) => dataOf(x).stage === 'act' && Object.hasOwn(REBIND_OF, x.kind) && REBIND_OF[x.kind] === act.kind
    && x.ts >= act.ts && x.ts < roundTime(dataOf(act).draw?.round, info) && x.ts < roundTime(r, info)
    && r >= actionRound(x.ts, info) && roundTime(r, info) - x.ts <= BIND_SLACK_MS;

  for (const rev of reveals) {
    const rd = dataOf(rev);
    const draw = rd.draw;
    const moved = movedTo(draw.round, rev);
    if (draw.chain !== info.hash || (draw.round !== round && !moved && !rebindMasked)) return bad('beacon', round);
    let beacon = draw;
    if (!draw.signature) {
      try { beacon = await fetchRound(draw.round, { info, fetchFn: opts.fetchFn, fresh: true }); } catch (err) {
        return done({ status: err.code === 'drand_bad_beacon' ? 'bad' : err.code === 'drand_not_yet' ? 'wait' : 'fail', steps, why: 'beacon', round });
      }
      if (beacon.randomness !== draw.randomness) return bad('beacon', round);
    } else if (!(await verifyRound(draw, info))) return bad('beacon', round);
    steps.beacon = 'ok';

    if (!masked && !act && !(COLLECTIVE.has(rev.kind) && !rd.actionId)) {
      if (rd.actionId && !entries.some((x) => x.seq === 1)) return done({ status: 'wait', steps, why: 'act', round });
      return bad('bound', round);
    }
    if (!act && COLLECTIVE.has(rev.kind) && !rd.actionId && collectiveTwin(rev, entries)) return bad('bound', round);
    if (letterTwin(rev, rd, entries)) return bad('bound', round);
    if (COLLECTIVE.has(rev.kind) && (rd.actionId || act || (rev.redacted !== true && COLLECTIVE_KEY[rev.kind](rd.refs || {}) === null))) return bad('bound', round);

    const ad = act ? dataOf(act) : null;
    const boundOk = ad ? (rebindMasked ? null : rebind ? !!moved && rebindOk(moved, draw.round) && bindWindowOk(act, ad, ad.draw?.round, info) : ad.draw?.round === draw.round && act.ts < roundTime(draw.round, info) && bindWindowOk(act, ad, draw.round, info))
      : masked ? null : rd.kind === DRAW_KIND ? lotteryBound(rd.refs || {}, draw, info, opts.mainnet === true)
        : rd.kind === 'vigilPrize' ? vigilBound(rd.refs || {}, draw, info, entries.filter((x) => x.seq < rev.seq)) : null;
    if (boundOk === false) return bad('bound', round);
    if (boundOk) steps.bound = 'ok';
    else if (boundOk === null && ad && !rebindMasked) { sigOnly = true; sigWhy ||= 'bound round not provable'; }
    if (masked) continue;
    if (rev.redacted === true && rev.data != null && rev.data !== 'null') {
      revMasked = true;
      continue;
    }

    const rule = Object.hasOwn(RULES, rd.kind) ? RULES[rd.kind] : null;
    if (!rule) {
      if (paidOk(rd.kind, ad?.refs || {}, rd.refs || {}, { entry: rev, act }) === false) return bad('amount', round);
      sigOnly = true;
      continue;
    }
    if (opts.rulesRef !== undefined && typeof rd.rules === 'string' && rd.rules && rd.rules !== opts.rulesRef && opts.rulesRef !== 'any') {
      steps.rule = 'other';
      rulesNeed = rd.rules;
      continue;
    }
    if (rule.act && !(act && joustCharge(act, entries)) && !entries.some((x) => x.seq === 1)) return done({ status: 'wait', steps, why: 'act', round });
    const g = stampGate([rev.kind === 'joust' && act ? joustCharge(act, entries) : null, rev.kind === 'mailBox' || rev.kind === 'dragonBox' ? rev : null], round);
    if (g) return g;
    if (act && rev.kind === 'horseRace') {
      const m = matchJoinOk(act, entries, era);
      if (m === false) return bad('bound', round);
      if (m === 'wait') return done({ status: 'wait', steps, why: 'act', round });
    }
    if (act && rev.kind === 'joust') {
      const m = matchJoinOk(act, entries, era);
      if (m === false) return bad('bound', round);
      if (m === 'wait') return done({ status: 'wait', steps, why: 'act', round });
      if (joustDayOk(joustCharge(act, entries), entries) === false) return bad('bound', round);
    }
    const ar = ad?.refs || {};
    const rr = rd.refs || {};
    const ruleNote = {};
    let ok;
    try {
      const n = rule.count(ar, rr);
      if (!countOk(n)) return bad('count', round);
      const u = await deriveOutcome(draw.randomness, rule.id ? rule.id(rr) : rd.actionId, rd.kind, n);
      const extra = opts.context ? await opts.context(rd.kind, rr).catch(() => null) : null;
      ok = await rule.check(u, ar, rr, extra, draw, { entries, acct: opts.acct || acctOf(entries), entry: rev, act, info, era, context: opts.context, anchor: opts.anchor, mainnet: opts.mainnet === true, ruleNote });
    } catch {
      ok = false;
    }
    if (ok === false) return bad('rule', round);
    if (!freshHeroIdsOk(rev, entries)) return bad('rule', round);
    if (act && JOB_ACT_KINDS.has(act.kind) && jobActOk(act, entries) === false) return bad('rule', round);
    if (rev.ts >= HEROES_PITY_FROM && rr.pityBefore === undefined
      && ((Array.isArray(rr.heroes) && rr.heroes.length) || (rd.kind === 'mailBox' && ar.mint !== undefined && !!rr.hero))) return bad('pity', round);
    if (paidOk(rd.kind, ar, rr, { entry: rev, act }) === false) return bad('amount', round);
    if (ok === null && rd.kind === 'heroBox' && rr.forced && !entries.some((x) => x.seq === 1)) return done({ status: 'wait', steps, why: 'act', round });
    if (ok === true) {
      steps.rule = 'ok';
      if (rr.withheld !== undefined) { sigOnly = true; sigWhy ||= WITHHELD_WHY; }
      if (rr.floorCut !== undefined) { sigOnly = true; sigWhy ||= FLOOR_CUT_WHY; }
    } else {
      sigOnly = true;
      if (RECORD_KINDS.has(rd.kind)) sigWhy = ruleNote.why || (opts.context ? 'record not available' : 'record not read');
      else if (rd.kind === 'pvpReroll' && rr.v === 2) sigWhy = 'list not opened yet';
      else if ((rd.kind === 'hunt' || rd.kind === 'away') && Array.isArray(rr.fight) && rr.fight.length) {
        sigWhy = opts.context ? 'fight record not available' : 'fight record not read';
      }
    }
    if (ok === true && rr.pityBefore !== undefined) {
      const pb = await pityBroken(rev, rr, entries, info);
      if (pb === 'count') return bad('count', round);
      if (pb === true) return bad('pity', round);
    }
    const hb = ok === true && REWARD_KINDS.has(rd.kind) && rr.heroBefore !== undefined ? heroBeforeOk(rr.heroBefore, entries, rev.seq) : true;
    if (hb === false) return bad('rule', round);
    if (hb === null) { sigOnly = true; sigWhy ||= 'hero before not provable'; }
  }
  if (masked || rebindMasked || revMasked || actSigMasked || actMasked) return hidden(round);
  rulesNeed ||= actRules;
  return done(rulesNeed ? { status: 'rules', steps, round, rules: rulesNeed } : sigOnly ? { status: 'sig', steps, round, ...(sigWhy ? { why: sigWhy } : {}) } : { status: 'ok', steps, round });
}



export async function leafHash(acct, seqFrom, seqTo, headHash) {
  return toHex(await sha256(utf8(`COT-LEDGER-LEAF-v1\n${acct}\n${seqFrom}\n${seqTo}\n${headHash}`)));
}

export async function epochHash(epoch, root, count, prevHash) {
  return toHex(await sha256(utf8(`COT-LEDGER-EPOCH-v1\n${epoch}\n${root}\n${count}\n${prevHash}`)));
}

export const PROOF_PATH_MAX = 64;

export function pathSides(index, count) {
  if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(index) || index < 0 || index >= count) return null;
  const sides = [];
  for (let i = index, n = count; n > 1; i >>= 1, n = Math.ceil(n / 2)) if ((i ^ 1) < n) sides.push(i & 1 ? 'L' : 'R');
  return sides;
}

export async function verifyMerkleProof(leafHex, path, root) {
  const node = (l, r) => sha256(concat(Uint8Array.of(1), l, r));
  try {
    let h = await sha256(concat(Uint8Array.of(0), fromHex(leafHex)));
    for (const s of path) {
      if (s.pos !== 'L' && s.pos !== 'R') return false;
      h = s.pos === 'L' ? await node(fromHex(s.hash), h) : await node(h, fromHex(s.hash));
    }
    return toHex(h) === root;
  } catch {
    return false;
  }
}

export const memoText = (env, p) => `COT-LEDGER v1 ${env} ${p.epoch} ${p.root} ${p.leafCount} ${p.hash}`;

export async function checkProof(p, entries, seq, acct = null) {
  const leaf = p?.leaf;
  if (!leaf || p.seq !== seq) return { status: 'bad', why: 'proof' };
  const out = { epoch: p.epoch, root: p.root, hash: p.hash, leafCount: p.leafCount, prevHash: p.prevHash, anchor: p.anchor || null };
  if (!p.closed) return { status: 'wait', ...out };
  const bad = (why) => ({ status: 'bad', why, ...out });
  if (![p.epoch, p.leafCount, leaf.seqFrom, leaf.seqTo].every(Number.isSafeInteger)) return bad('shape');
  if (!Array.isArray(p.path) || p.path.length > PROOF_PATH_MAX) return bad('path');
  if (acct && leaf.acct !== acct) return bad('acct');
  if (seq < leaf.seqFrom || seq > leaf.seqTo) return bad('range');
  const run = entries.filter((x) => x.seq >= seq && x.seq <= leaf.seqTo);
  if (run.length !== leaf.seqTo - seq + 1) return bad('range');
  const whole = await prefixChain(entries, entries.filter((x) => x.seq <= leaf.seqTo), false);
  const c = whole.ok ? whole : await verifyChain(run);
  if (!c.ok || c.head !== leaf.headHash) return bad('head');
  if ((await leafHash(leaf.acct, leaf.seqFrom, leaf.seqTo, leaf.headHash)) !== leaf.hash) return bad('leaf');
  if (!Array.isArray(p.path) || !(await verifyMerkleProof(leaf.hash, p.path, p.root))) return bad('path');
  const sides = pathSides(p.index, p.leafCount);
  if (!sides || sides.length !== p.path.length || sides.some((s, k) => p.path[k].pos !== s)) return bad('shape');
  if ((await epochHash(p.epoch, p.root, p.leafCount, p.prevHash)) !== p.hash) return bad('epoch');
  if (p.epoch >= EPOCH_TS_FROM && !(run.find((x) => x.seq === seq).ts >= p.epoch * EPOCH_MS - EPOCH_TS_SLACK_MS)) return bad('ts');
  if (p.epoch >= EPOCH_TS_FROM && !(run.find((x) => x.seq === seq).ts < (p.epoch + 1) * EPOCH_MS)) return bad('ts');
  if (run.some((x) => x.seq > seq && x.redacted === true)) return { status: 'unbound', why: 'redacted', ...out };
  return { status: 'ok', ...out };
}

export function proofChecker(acct, getProof) {
  const leaves = [];
  return async (e, entries) => {
    let p = leaves.find((x) => x.leaf.seqFrom <= e.seq && e.seq <= x.leaf.seqTo && x.closed);
    if (!p) {
      p = await getProof(acct, e.seq);
      if (p == null) return { status: 'wait' };
      if (typeof p !== 'object' || p.error) return { status: 'fail', why: 'proof unreadable' };
      if (p.closed && p.leaf) leaves.push(p);
    }
    return checkProof({ ...p, seq: e.seq }, entries, e.seq, acct);
  };
}


export const MEMO_PROGRAM_ID = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
const MEMO_RE = /^COT-LEDGER v1 (\S+) (\d+) [0-9a-f]{64} \d+ [0-9a-f]{64}$/;

export const PRICE_ANCHOR_SIGNER = 'HHg8a9sJbv5DwaxBQS5qZy26qa6ub25LLutjos4rCUPW';
export const PRICE_ANCHOR_WINDOW_MS = 6 * 3600e3;
export const PRICE_ANCHOR_SLACK_MS = 60e3;

export function priceAnchorCheck(tx, rec) {
  if (!tx) return { ok: false, why: 'transaction not found' };
  if (tx.meta?.err) return { ok: false, why: 'transaction failed' };
  const k = tx.transaction?.message?.accountKeys?.[0];
  if ((typeof k === 'string' ? k : k?.pubkey) !== PRICE_ANCHOR_SIGNER) return { ok: false, why: 'signed by another key' };
  const want = `cot-price-index v1 ${rec.day} ${rec.hash}`;
  const ins = tx.transaction?.message?.instructions || [];
  if (!ins.some((x) => x.programId === MEMO_PROGRAM_ID && x.parsed === want)) return { ok: false, why: 'no Memo instruction with the day and hash' };
  const at = Number(tx.blockTime) * 1000;
  if (!Number.isFinite(at) || !(rec.publishedAt > 0)) return { ok: false, why: 'no block time or publishedAt to hold the anchor to' };
  if (at < rec.publishedAt - PRICE_ANCHOR_SLACK_MS || at > rec.publishedAt + PRICE_ANCHOR_WINDOW_MS) return { ok: false, why: 'anchored outside the anchoring window' };
  return { ok: true, why: `anchored at ${new Date(at).toISOString()}` };
}
const SETTLE_DISCRIMINATOR = [148, 223, 178, 38, 201, 158, 167, 13];
const SETTLE_WALK = 24 + 1;
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

function b58decode(s) {
  if (typeof s !== 'string') return null;
  let n = 0n;
  for (const ch of s) {
    const i = B58.indexOf(ch);
    if (i < 0) return null;
    n = n * 58n + BigInt(i);
  }
  const out = [];
  while (n > 0n) { out.unshift(Number(n & 255n)); n >>= 8n; }
  for (const ch of s) { if (ch !== '1') break; out.unshift(0); }
  return Uint8Array.from(out);
}

const u64At = (b, at) => { let x = 0n; for (let i = 7; i >= 0; i--) x = (x << 8n) | BigInt(b[at + i]); return x; };

export function settleArgs(data) {
  const b = b58decode(data);
  if (!b || b.length < 120 || SETTLE_DISCRIMINATOR.some((x, i) => b[i] !== x)) return null;
  return { epoch: u64At(b, 8), root: toHex(b.slice(16, 48)), leafCount: u64At(b, 48), prevHash: toHex(b.slice(56, 88)), hash: toHex(b.slice(88, 120)) };
}

const SETTLE_DATA_LEN = 120 + 6 * 8;

function settlesOf(tx, programId) {
  const loaded = tx.meta?.loadedAddresses;
  const keys = [...(tx.transaction?.message?.accountKeys || []), ...(loaded?.writable || []), ...(loaded?.readonly || [])].map((k) => (typeof k === 'string' ? k : k?.pubkey));
  const account = (k) => (typeof k === 'number' ? keys[k] : k);
  const read = (list, inner) => list.filter((x) => (x?.programId ?? keys[x?.programIdIndex]) === programId)
    .map((x) => ({ args: settleArgs(x.data), x }))
    .filter(({ args, x }) => args && (!inner || b58decode(x.data).length >= SETTLE_DATA_LEN))
    .map(({ args, x }) => ({ ...args, inner, settler: account(x.accounts?.[0]), ledgerHead: account(x.accounts?.[2]) }));
  return [
    ...read(tx.transaction?.message?.instructions || [], false),
    ...read(innerListed(tx) ? tx.meta.innerInstructions.flatMap((g) => g.instructions) : [], true),
  ];
}

const innerListed = (tx) => Array.isArray(tx.meta?.innerInstructions) && tx.meta.innerInstructions.every((g) => Array.isArray(g?.instructions));

const ago = (ms) => { const m = Math.max(0, Math.round(ms / 60e3)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };

export async function checkAnchor(p, o = {}) {
  const now = o.now ?? Date.now();
  const a = p?.anchor || {};
  const late = now >= anchorDue(p.epoch);
  const notYet = (why) => (futureEpoch(p.epoch, now) ? { status: 'bad', why: `${why}, and the hour is in the future` } : late
    ? { status: 'missing', why: `${why}, ${ago(now - anchorDue(p.epoch))} past the anchoring window` }
    : { status: 'pending', why: `${why} for ${ago(now - epochCloses(p.epoch))}`, due: anchorDue(p.epoch) });
  if (a.mode === 'memo' && o.mainnet) return { status: 'bad', why: 'a Memo anchor is not valid on mainnet (settle_epoch only)' };
  if (a.mode !== 'memo' && a.mode !== 'settle') return notYet(`not anchored (mode ${a.mode || 'none'})`);
  if (a.status !== 'sent') return notYet(`anchor ${a.status || 'absent'}`);
  if (!a.sig) {
    if (a.mode !== 'settle' || !o.getEpoch) return { status: 'missing', why: 'anchored without a transaction to read' };
    const hashes = async (x) => (await epochHash(x.epoch, x.root, x.leafCount, x.prevHash)) === x.hash;
    if (!(await hashes(p))) return { status: 'bad', why: 'epoch hash does not match its contents' };
    let cur = p;
    for (let k = 1; k <= SETTLE_WALK; k++) {
      const next = await o.getEpoch(p.epoch + k).catch((err) => {
        if (err?.status === 404 || err?.code === 'not_found') return null;
        throw err;
      });
      if (!next || next.prevHash !== cur.hash) return { status: 'missing', why: `settled without a signature, epoch ${p.epoch + k} does not chain to it` };
      if (next.epoch !== p.epoch + k || !(await hashes(next))) return { status: 'missing', why: `settled without a signature, epoch ${p.epoch + k} is not the next hour or its hash does not match its contents` };
      cur = next;
      if (next.anchor?.sig) {
        const r = await checkAnchor(next, { ...o, getEpoch: null });
        return r.status === 'ok' ? { ...r, why: `through epoch ${next.epoch}`, through: { epoch: next.epoch, sig: next.anchor.sig } } : r;
      }
    }
    return { status: 'missing', why: 'settled without a signature, no later settled epoch' };
  }
  if (!o.rpc) return o.mainnet ? { status: 'missing', why: 'no RPC to read the anchor' } : { status: 'unchecked', why: 'no RPC to read the anchor' };
  const readTx = (commitment) => o.fetchFn(o.rpc, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTransaction', params: [a.sig, { encoding: 'jsonParsed', commitment, maxSupportedTransactionVersion: 1 }] }),
  });
  const res = await readTx('finalized');
  const resultOf = async (r) => {
    let body;
    try { body = await r.json(); } catch { return { fail: { status: 'fail', why: `RPC answer not readable (HTTP ${r.status})` } }; }
    if (body?.error || (r.ok === false && body?.result == null)) return { fail: { status: 'fail', why: `RPC error: ${body?.error?.message || `HTTP ${r.status}`}` } };
    return { tx: body?.result };
  };
  const first = await resultOf(res);
  if (first.fail) return first.fail;
  const tx = first.tx;
  if (!tx) {
    let second;
    try { second = await resultOf(await readTx('confirmed')); } catch (err) { return { status: 'fail', why: `RPC not reachable: ${err?.message || err}` }; }
    if (second.fail) return second.fail;
    const seen = second.tx;
    if (seen && !seen.meta?.err) return { status: 'pending', why: 'anchor transaction not finalized yet', due: anchorDue(p.epoch) };
    return { status: 'bad', why: 'transaction not found' };
  }
  if (tx.meta?.err) return { status: 'bad', why: 'transaction failed' };
  if (tx.meta?.err === undefined) return { status: 'fail', why: 'RPC answer without the transaction status' };
  const ins = tx.transaction?.message?.instructions || [];
  let env;
  let settled = null;
  if (a.mode === 'memo') {
    const memos = ins.filter((x) => x.programId === MEMO_PROGRAM_ID).map((x) => (typeof x.parsed === 'string' ? x.parsed : null));
    const m = memos.map((x) => MEMO_RE.exec(x || '')).find(Boolean);
    if (!m) return { status: 'bad', why: 'no ledger memo' };
    if (m[0] !== memoText(m[1], p)) return { status: 'bad', why: 'memo does not match the epoch' };
    if (m[1] !== 'devnet') return { status: 'bad', why: `memo names cluster ${m[1]}, a Memo anchor is sent on devnet only` };
    env = m[1];
  } else {
    if (!o.programId) return { status: o.mainnet ? 'missing' : 'unchecked', why: 'no programId to verify settle_epoch' };
    const all = settlesOf(tx, o.programId);
    if (!all.length && !innerListed(tx)) return { status: 'fail', why: 'RPC answer without the inner instructions' };
    const own = all.filter((x) => x.epoch === BigInt(p.epoch));
    settled = own[0] || all[0];
    if (!settled) return { status: 'bad', why: 'no settle_epoch of the game program' };
    if (!own.length || own.some((s) => s.root !== p.root || s.leafCount !== BigInt(p.leafCount) || s.prevHash !== p.prevHash || s.hash !== p.hash)) {
      return { status: 'bad', why: 'settle_epoch does not match the epoch' };
    }
    if (own.some((s) => s.inner)) {
      const head = await programAddress(o.programId, utf8('ledger_head'));
      if (own.some((s) => s.inner && s.ledgerHead !== head)) return { status: 'bad', why: 'settle_epoch does not write the LedgerHead of the game program' };
    }
  }
  const key = o.anchorKey || (a.mode === 'memo' ? o.memoKey : null);
  if (a.mode === 'memo' && !key) return { status: 'unchecked', why: 'no anchoring key to check the Memo signer' };
  if (key) {
    const keys = [key].flat();
    const k = settled?.inner ? settled.settler : tx.transaction.message.accountKeys?.[0];
    const signer = typeof k === 'string' ? k : k?.pubkey;
    if (!keys.includes(signer)) return { status: 'bad', why: `signed by another key${keys.length > 1 ? `: ${signer ?? 'none named'}` : ''}` };
  }
  return { status: 'ok', ...(env ? { env } : {}) };
}

export const ANCHOR_LATE_SLACK_MS = 10 * 60e3;
export const ANCHOR_LATE_FROM_EPOCH = 498735;

export function blockTimeReader(rpc, fetchFn, blockTimes) {
  return async (url, init) => {
    const res = await fetchFn(url, init);
    let sig = null;
    try {
      const q = url === rpc && typeof init?.body === 'string' ? JSON.parse(init.body) : null;
      if (q?.method === 'getTransaction') sig = q.params?.[0];
    } catch { sig = null; }
    if (typeof sig !== 'string') return res;
    const body = await res.json();
    const t = body?.result?.blockTime;
    blockTimes.set(sig, Number.isSafeInteger(t) ? t : null);
    return { ok: res.ok, status: res.status, headers: res.headers, json: async () => body };
  };
}

export function anchorLate(m, blockTimes, r = null) {
  const a = m?.anchor || {};
  if ((a.mode !== 'settle' && a.mode !== 'memo') || !(m.epoch >= ANCHOR_LATE_FROM_EPOCH)) return null;
  const by = a.sig ? { epoch: m.epoch, sig: a.sig } : r?.through;
  if (!by?.sig || !Number.isSafeInteger(by.epoch)) return { status: 'fail', why: 'the anchor has no transaction to time' };
  const t = blockTimes.get(by.sig);
  if (!Number.isSafeInteger(t)) return { status: 'fail', why: 'the anchor transaction has no block time' };
  const late = t * 1000 - (anchorDue(by.epoch) + ANCHOR_LATE_SLACK_MS);
  const of = by.epoch === m.epoch ? '' : ` (through epoch ${by.epoch})`;
  if (by.epoch !== m.epoch && late <= 0 && t * 1000 > anchorDue(m.epoch) + ANCHOR_LATE_SLACK_MS) {
    return { status: 'unchecked', why: `proven only through epoch ${by.epoch}, whose transaction landed after this epoch's own anchoring window, so when this root was fixed cannot be told` };
  }
  return late > 0 ? { status: 'bad', late: true, why: `anchored ${Math.ceil(late / 60e3)} min after the anchoring window and its ${ANCHOR_LATE_SLACK_MS / 60e3} min slack${of}` } : null;
}

export const KNOWN_LATE_ANCHORS = Object.freeze([
  Object.freeze({
    network: 'mainnet',
    epoch: 498959,
    sig: '2XtEcZXw4abv1vGgtREwry4jz52TpGu51UModEBynoHmUiuHKCrZPXRA2q84EKLEyi7wnk1Mp6D3xjTa1das4XCN',
    blockTime: 1796267161,
    reason: 'operational delay at settlement (database overload, then a signer error); disclosed',
  }),
  Object.freeze({
    network: 'mainnet',
    epoch: 499273,
    sig: '5cp5LA5wEA9mAtFYQ3UBc6QcRzTYsARzwDxuYwdYktuYTpnmpe65HWdTjG85zJNzCXtHUXvxMibbQs8v8z3sutov',
    blockTime: 1797395880,
    reason: 'operational delay at settlement (a manual pause of withdrawals also held the signer); disclosed',
  }),
]);

export function knownLateAnchor(m, blockTimes, mainnet) {
  const a = m?.anchor || {};
  if (a.mode !== 'settle' || typeof a.sig !== 'string') return null;
  const network = mainnet === true ? 'mainnet' : 'devnet';
  const t = blockTimes.get(a.sig);
  return KNOWN_LATE_ANCHORS.find((x) => x.network === network && x.epoch === m.epoch && x.sig === a.sig && x.blockTime === t) || null;
}

export function anchorChecker(o = {}) {
  const seen = new Map();
  const blockTimes = new Map();
  if (o.fetchFn) o = { ...o, fetchFn: blockTimeReader(o.rpc, o.fetchFn, blockTimes) };
  return async (m, e) => {
    if (!m || m.status === 'bad' || m.status === 'skip') return null;
    if (m?.status !== 'ok') {
      const own = Math.floor(e.ts / EPOCH_MS);
      if (m?.status === 'wait' && m.epoch !== undefined && m.epoch !== own
        && !(m.epoch === own + 1 && e.ts >= m.epoch * EPOCH_MS - EPOCH_TS_SLACK_MS)) {
        return { status: 'bad', why: `open proof names hour ${m.epoch}, the entry is of hour ${own}` };
      }
      const epoch = m?.status !== 'wait' && Number.isSafeInteger(m?.epoch) ? m.epoch : own;
      const now = o.now ?? Date.now();
      if (futureEpoch(epoch, now)) return { status: 'bad', why: `hour ${epoch} is in the future` };
      return now >= anchorDue(epoch)
        ? { status: 'missing', why: `hour ${epoch} has no sealed proof, ${ago(now - anchorDue(epoch))} past the anchoring window` }
        : { status: 'pending', why: `hour ${epoch} not sealed yet`, due: anchorDue(epoch) };
    }
    const a = m.anchor || {};
    const key = JSON.stringify([m.epoch, m.root, m.leafCount, m.prevHash, m.hash, a.mode, a.status, a.sig]);
    if (!seen.has(key)) seen.set(key, checkAnchor(m, o).catch((err) => ({ status: 'fail', why: err.message })));
    const r = await seen.get(key);
    if (r.status !== 'ok' && r.status !== 'bad') seen.delete(key);
    const late = r.status === 'ok' ? anchorLate(m, blockTimes, r) : null;
    const pin = late?.late ? knownLateAnchor(m, blockTimes, o.mainnet) : null;
    if (pin) return { status: 'unchecked', knownLate: true, why: `${late.why}; known late anchor (${pin.reason}), so it cannot be proven independently` };
    return late || r;
  };
}

export function ledgerClash(old, fresh) {
  const a = old || [];
  const b = fresh || [];
  if (!a.length) return null;
  const top = a.at(-1);
  if (!b.length) return { seq: top.seq, why: 'cut', old: top.hash, fresh: null };
  const bySeq = new Map(a.map((x) => [x.seq, x]));
  for (const x of b) {
    const y = bySeq.get(x.seq);
    if (y && y.hash !== x.hash) return { seq: x.seq, why: 'rewritten', old: y.hash, fresh: x.hash };
  }
  if (b.at(-1).seq < top.seq) return { seq: top.seq, why: 'cut', old: top.hash, fresh: null };
  const next = b.find((x) => x.seq === top.seq + 1);
  if (next && next.prev !== top.hash) return { seq: next.seq, why: 'rewritten', old: top.hash, fresh: next.prev };
  return null;
}

export const acctOf = (entries) => {
  const e = entries.find((x) => x.seq === 1 && x.kind === 'create');
  const a = e ? dataOf(e).acct : null;
  return typeof a === 'string' && /^[0-9a-f]{40}$/.test(a) ? a : null;
};
