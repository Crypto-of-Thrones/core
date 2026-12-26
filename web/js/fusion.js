import { HEROES, RARITIES, FUSION, heroPool, isMint200, mintIdOf, mintCost, priceNow } from './data.js';
import { deathFarmOf, deathOf, deathOn, inheritLife, isOff, lifeOf } from './mercdeath.js';
import { pickHero } from './summon.js';
import { t } from './i18nsafe.js';
import { isTrial, trialBlock } from './trial.js';
import { freeHeroBlock, isFreeHero } from './freehero.js';

const ORDER = Object.keys(RARITIES);

export const canFuseRarity = (r) => FUSION.from.includes(r);

export function fusionTarget(r, crit = false) {
  if (!canFuseRarity(r)) return null;
  return ORDER[Math.min(ORDER.length - 1, ORDER.indexOf(r) + (crit ? 2 : 1))];
}

export const fusionCount = (n) => Math.floor(Math.max(0, n) / FUSION.size);

export const FUSION_MAX_PICK = 125 * FUSION.size;

export function fuseBlock(hero) {
  if (isTrial(hero)) return trialBlock(hero, 'fuse');
  if (isFreeHero(hero)) return freeHeroBlock(hero, 'fuse');
  if (!canFuseRarity(HEROES[hero.key].rarity)) return t('fusion.block.rarity', { rarity: RARITIES[HEROES[hero.key].rarity].label }, '{rarity} mercenaries cannot be fused.');
  if (isOff(hero)) return t('authority.reason.heroOff', null, 'This mercenary is deactivated. Activate it in the Mercenaries first.');
  if (hero.joust) return t('authority.reason.joustQueue', null, 'This mercenary is enrolled in the Joust queue. Leave the queue first.');
  if (hero.status === 'work') return t('fusion.block.hunting', null, 'Hunting. Bench it in Mercenaries first.');
  if (hero.status === 'rest' && hero.castle) return t('fusion.block.castle', null, 'Resting in a castle slot. Wait until it wakes or bench it first.');
  return '';
}

export const mixedTiers = (heroes, now = priceNow()) => heroes.some((x) => mintIdOf(x, now) !== mintIdOf(heroes[0], now));

export function pickPool(free, picked = []) {
  let lead = picked[0];
  if (!lead) {
    const enough = (x) => free.filter((y) => mintIdOf(y) === mintIdOf(x)).length >= FUSION.size;
    lead = free.find(enough) || free[0];
  }
  return lead ? free.filter((x) => mintIdOf(x) === mintIdOf(lead)) : free;
}

const fmtInt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export function pickBlock(heroes, now = undefined) {
  const n = heroes.length;
  if (!n) return t('fusion.pick.none', { n: FUSION.size }, 'Pick {n} mercenaries of the same rarity.');
  if (n < FUSION.size) return t('fusion.pick.more', { n: FUSION.size - n }, 'Pick {n} more to fuse.');
  if (n > FUSION_MAX_PICK) return t('fusion.pick.max', { max: FUSION_MAX_PICK, extra: n - FUSION_MAX_PICK }, 'One fusion order takes at most {max} mercenaries. Remove {extra}.');
  const extra = n % FUSION.size;
  if (extra) return t('fusion.pick.groups', { size: FUSION.size, more: FUSION.size - extra, extra }, 'Fusions take groups of {size}. Pick {more} more or remove {extra}.');
  const r = HEROES[heroes[0].key].rarity;
  if (heroes.some((x) => HEROES[x.key].rarity !== r)) return t('fusion.pick.oneRarity', null, 'Every picked mercenary must share one rarity.');
  if (mixedTiers(heroes, now) && heroes.some(isMint200)) return t('fusion.pick.only200', null, 'MINT200 fuses only with MINT200. Look at the plate beside the name.');
  if (mixedTiers(heroes, now)) return t('fusion.pick.oneTier', { n: fmtInt(mintCost()) }, 'Mint {n} mercenaries fuse only with other Mint {n} mercenaries.');
  for (const x of heroes) { const why = fuseBlock(x); if (why) return why; }
  return '';
}

export const FUSION_LIFE_MARGIN_MS = 10 * 60e3;

export function fusedLives(heroes) {
  return Array.from({ length: fusionCount(heroes.length) }, (_, i) => {
    const group = heroes.slice(i * FUSION.size, (i + 1) * FUSION.size);
    const { mint } = group[0];
    return { group, life: { mint, ...inheritLife(group.map(lifeOf), deathFarmOf({ mint })) } };
  });
}

export function lifeBlock(heroes, now, margin = 0) {
  if (!deathOn(now)) return '';
  const lives = fusedLives(heroes);
  for (const { group, life } of lives) {
    for (const crit of [false, true]) {
      const to = fusionTarget(HEROES[group[0].key].rarity, crit);
      if (to && deathOf({ key: heroPool(to)[0], ...life }, now + margin)) {
        const why = t('fusion.block.life', null, 'A fusion of these mercenaries could bring one whose life is already over: the result keeps their oldest date and adds up what they farmed. Pick newer ones, or ones that farmed less.');
        return lives.length > 1 ? `${group.map((x) => HEROES[x.key].name).join(', ')}: ${why}` : why;
      }
    }
  }
  return '';
}

export function rollFusions(rarity, n, rng = Math.random) {
  return Array.from({ length: n }, () => {
    const crit = rng() < FUSION.crit;
    const target = fusionTarget(rarity, crit);
    return { key: pickHero(target, rng), rarity: target, crit };
  });
}

export const FUSION_REVEAL = Object.freeze({ charge: 900, lead: 350, step: 260, tail: 300 });

export const fusionRevealMs = (n) => FUSION_REVEAL.charge + FUSION_REVEAL.lead + Math.max(0, n) * FUSION_REVEAL.step + FUSION_REVEAL.tail;
