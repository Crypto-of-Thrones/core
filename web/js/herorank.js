import { HERO_BOX } from './data.js';
import { nextRarity, rollStats } from './hero.js';

const RANKS = HERO_BOX.ranks;

export const HERO_RANK = Object.freeze({
  usd: 100,
  freeFrom: Object.freeze(['free']),
  draws: 2,
});

export const rankUpFree = (hero) => HERO_RANK.freeFrom.includes(hero?.rarity);

export const rankUpUsd = (hero) => (rankUpFree(hero) ? 0 : HERO_RANK.usd);

export const rankUpBlock = (hero) => (RANKS[hero?.rarity] && nextRarity(hero.rarity) ? '' : 'max');

export function rollRankUp(hero, u) {
  const to = nextRarity(hero.rarity);
  let i = 0;
  const rng = () => {
    if (i >= HERO_RANK.draws) throw new Error('hero rank up read more uniforms than its share');
    return u[i++];
  };
  return { from: hero.rarity, to, ...rollStats(to, rng) };
}
