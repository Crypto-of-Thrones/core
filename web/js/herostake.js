import { HERO_STAKE } from './data.js';

export { HERO_STAKE };

const DAY = 86400e3;

export const heroStakeTier = (n) => (Number.isSafeInteger(n) && n >= 1 ? HERO_STAKE.tiers[n - 1] || null : null);

export function normalizeHeroStake(rec) {
  if (!rec || typeof rec !== 'object') return null;
  const tier = heroStakeTier(rec.tier);
  if (!tier || !(Number.isSafeInteger(rec.amount) && rec.amount > 0) || !Number.isFinite(rec.at)) return null;
  return { tier: rec.tier, usd: Number.isFinite(rec.usd) && rec.usd > 0 ? rec.usd : tier.usd, amount: rec.amount, at: rec.at, from: rec.from === 'chest' ? 'chest' : 'wallet' };
}

export const heroStakeBonus = (rec) => heroStakeTier(normalizeHeroStake(rec)?.tier)?.bonus || 0;

export const unlockAt = (rec) => rec.at + HERO_STAKE.days * DAY;

export function canUnstake(rec, now) {
  const r = normalizeHeroStake(rec);
  return !!r && now >= unlockAt(r);
}

export function heroStakeFighter(f, rec) {
  const b = heroStakeBonus(rec);
  return b ? { ...f, atk: f.atk + b, def: f.def + b, hp: f.hp + b } : f;
}
