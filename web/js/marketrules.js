import { HEROES, CASTLES, MARKET, SQUIRE, JEWEL_SLOTS, GEMS, HOMESTEAD, HORSE_FUSION, heroValue, heroListFloor, castlePriceAt, priceNow } from './data.js';
import { forgeLevelOf } from './expedition.js';

export const MARKET_CUT = { from: Date.UTC(2026, 11, 26, 18), div: 10, uncommonJewel: 15 };
export const MARKET_SPENT = { until: Date.UTC(2026, 11, 29) };
export const marketSpentAt = (now) => now < MARKET_SPENT.until;
const CUT_KINDS = new Set(['hero', 'horse', 'gear', 'gem']);
const cutOf = (l, now) => (CUT_KINDS.has(l.kind) && (now ?? priceNow()) >= MARKET_CUT.from ? MARKET_CUT.div : 1);

export const MARKET_FOODS = Object.keys(HOMESTEAD.recipes).filter((k) => HOMESTEAD.recipes[k].energy > 0);
export const FOOD_PRICE_CAP = { bread: 5, grilled: 6, pottage: 8, stew: 12 };
export const foodCapOf = (l) => (MARKET_FOODS.includes(l.food?.key) ? FOOD_PRICE_CAP[l.food.key] || 0 : 0) * (l.food?.n || 0);

export const MARKET_RES = ['wood', 'stone'];
export const RES_PRICE_CAP = 1;
export const resCapOf = (l) => (MARKET_RES.includes(l.res?.key) ? RES_PRICE_CAP : 0) * (l.res?.n || 0);

export const unitFloorOf = (l) => (l.kind === 'food' ? foodCapOf({ food: { key: l.food?.key, n: 1 } })
  : l.kind === 'res' ? resCapOf({ res: { key: l.res?.key, n: 1 } }) : 0) * MARKET.lotFloorShare;
export const lotFloorOf = (l) => {
  const n = l.kind === 'food' ? l.food?.n : l.kind === 'res' ? l.res?.n : 0;
  return Number.isSafeInteger(n) && n > 0 ? Math.ceil(Math.round(n * unitFloorOf(l) * 1e6) / 1e6) : 0;
};

const gearFloorOf = (l) => (l.kind !== 'gear' ? 0 : JEWEL_SLOTS[l.item?.slot]
  ? (MARKET.jewelFloor[l.item?.rarity]?.[forgeLevelOf(l.item?.forge)] || 0)
  : (MARKET.gearFloor[l.item?.rarity] || 0) * 2 ** forgeLevelOf(l.item?.forge));

const gemFloorOf = (l) => (l.kind !== 'gem' ? 0 : (MARKET.gemFloor[GEMS[l.gem?.key]?.tier] || 0) * (l.gem?.n || 0));

export const squireFloorOf = (shop) => (Number.isFinite(shop) && shop > 0
  ? Math.ceil(Math.round(shop * MARKET.squireFloorPct * 1e6) / 1e6) : Infinity);

const FLAT_FLOOR = new Set(['epic', 'legendary', 'mythic']);

export const roundTo = (n, step) => Math.max(step, Math.round(n / step) * step);

export const MARKET_TAX10_FROM = Date.UTC(2026, 10, 27, 0, 0, 0);
export const MARKET_TAX20_FROM = Date.UTC(2026, 11, 5, 0, 0, 0);
export const MARKET_TAX10_PCT = 10;
export const LEGACY_MARKET_TAX = Object.freeze({ burnPct: 6, treasuryPct: 6 });

export const taxPctAt = (now) => (!Number.isFinite(now) ? MARKET.tax
  : now < MARKET_TAX10_FROM ? LEGACY_MARKET_TAX.burnPct + LEGACY_MARKET_TAX.treasuryPct
  : now < MARKET_TAX20_FROM ? MARKET_TAX10_PCT
  : MARKET.tax);

export const taxOf = (price, now) => Math.round((price * taxPctAt(now)) / 100);

export function marketFee(price, now) {
  const tax = taxOf(price, now);
  if (!(Number.isFinite(now) && now < MARKET_TAX10_FROM)) return { team: tax };
  const burn = Math.round((price * LEGACY_MARKET_TAX.burnPct) / 100);
  return { burn, treasury: tax - burn };
}

export const heroMarket = (key, level, h = null, now = undefined) => Math.max(heroValue(key, level, h, now), heroListFloor(HEROES[key].rarity, h, now));
export const valueOf = (l, now = undefined) => fullValueOf(l, now) / cutOf(l, now);
const fullValueOf = (l, now) => (l.kind === 'food' || l.kind === 'res' ? 0 :l.kind === 'hero' ? heroMarket(l.hero.key, l.hero.level, l.hero, now) : l.kind === 'gear' ? MARKET.gearBase[l.item.rarity]
  : l.kind === 'squire' ? (l.shop > 0 ? l.shop : SQUIRE.base)
  : l.kind === 'horse' ? (l.horse.rarity === HORSE_FUSION.to ? HORSE_FUSION.count * MARKET.horseBase[HORSE_FUSION.from] : MARKET.horseBase[l.horse.rarity])
  : l.kind === 'gem' ? MARKET.gemBase[l.gem.key] * l.gem.n : castlePriceAt(CASTLES[l.tier], now ?? priceNow()));
export const floorOf = (l, now = undefined) => {
  const cut = cutOf(l, now);
  return cut > 1 && l.kind === 'gear' && JEWEL_SLOTS[l.item?.slot] && l.item.rarity === 'uncommon' ? MARKET_CUT.uncommonJewel : fullFloorOf(l, now) / cut;
};
const fullFloorOf = (l, now) => (l.kind === 'hero' ? heroListFloor(HEROES[l.hero.key].rarity, l.hero, now) : l.kind === 'squire' ? squireFloorOf(l.shop) : l.kind === 'gem' ? gemFloorOf(l) : l.kind === 'food' || l.kind === 'res' ? lotFloorOf(l) : gearFloorOf(l));
export function priceRange(value, floor = 0) {
  const lo = Math.max(roundTo(value * MARKET.minPrice, 100), floor);
  return [lo, Math.max(lo, roundTo(value * MARKET.maxPrice, 100))];
}
export const rangeOf = (l, now = undefined) => {
  const cut = cutOf(l, now), [lo, hi] = fullRangeOf(l, now);
  return cut > 1 ? [floorOf(l, now) || lo / cut, hi / cut] : [lo, hi];
};
const fullRangeOf = (l, now) => (l.kind === 'food' ? [Math.max(1, lotFloorOf(l)), foodCapOf(l)]
  : l.kind === 'res' ? [Math.max(1, lotFloorOf(l)), resCapOf(l)]
  :l.kind === 'horse'
  ? [l.horse.rarity === HORSE_FUSION.to ? MARKET.horseFloorMythic : MARKET.horseFloor[l.horse.rarity], priceRange(fullValueOf(l, now))[1]]
  : l.kind === 'hero' && FLAT_FLOOR.has(HEROES[l.hero.key].rarity) ? [fullFloorOf(l, now), Math.max(fullFloorOf(l, now), priceRange(fullValueOf(l, now))[1])]
  : l.kind === 'squire' ? [squireFloorOf(l.shop), Math.max(squireFloorOf(l.shop), MARKET.squireTop)]
  : gearFloorOf(l) ? [gearFloorOf(l), Math.max(gearFloorOf(l), priceRange(fullValueOf(l, now))[1])]
  : gemFloorOf(l) ? [gemFloorOf(l), Math.max(gemFloorOf(l), priceRange(fullValueOf(l, now))[1])]
  : priceRange(fullValueOf(l, now), fullFloorOf(l, now)));

export const priceOk = (l, price, now = undefined) => {
  const [lo, hi] = rangeOf(l, now);
  return Number.isInteger(price) && price >= lo && price <= hi;
};
