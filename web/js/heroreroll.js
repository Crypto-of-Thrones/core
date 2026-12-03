import { HERO_BOX } from './data.js';

const RANKS = HERO_BOX.ranks;

export const HERO_REROLL = Object.freeze({
  usd: 30,
  pastUsd: Object.freeze([50]),
  step: Object.freeze([1, 5]),
  stats: Object.freeze(['atk', 'def']),
});

export const statTop = (hero, stat) => RANKS[hero?.rarity]?.[stat]?.[1] ?? null;

export const statRoom = (hero, stat) => {
  const top = statTop(hero, stat);
  const v = hero?.[stat];
  return top == null || !Number.isFinite(v) ? 0 : Math.max(0, top - v);
};

export const rerollBlock = (hero) => {
  if (!hero || !RANKS[hero.rarity] || hero.rarity === 'free') return 'free';
  return HERO_REROLL.stats.some((k) => statRoom(hero, k) > 0) ? '' : 'max';
};

export const stepOf = (u, room) => {
  const [lo, hi] = HERO_REROLL.step;
  const n = lo + Math.min(hi - lo, Math.floor(u * (hi - lo + 1)));
  return Math.max(0, Math.min(room, n));
};

export function rollReroll(hero, u) {
  const out = {};
  HERO_REROLL.stats.forEach((k, i) => {
    const from = hero[k];
    const up = stepOf(u[i], statRoom(hero, k));
    out[k] = { from, to: from + up, up };
  });
  return out;
}
