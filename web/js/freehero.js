import { t } from './i18nsafe.js';

export const isFreeHero = (h) => h?.free === true;

export function freeHeroBlock(h, what) {
  if (!isFreeHero(h)) return '';
  if (what === 'fuse') return t('freeHero.block.fuse', null, 'Free mercenaries (rewards, prizes, free spins) cannot be fused.');
  return t('freeHero.block.sell', null, 'Free mercenaries (rewards, prizes, free spins) cannot be sold or listed.');
}
