
const T = Date.parse;

export const KIT_ERA_SLACK_MS = 24 * 3600e3;

const FOUNDER = ['founder_frame', 'founder_title', 'founder_banner', 'founder_name', 'founder_throne'].map((id) => ({ kind: 'cosmetic', id }));
const EMPEROR2_MERCS = [
  { kind: 'summon', n: 40, mint: true },
  { kind: 'summon', n: 4, floor: 'rare', mint: true },
  { kind: 'summon', n: 3, floor: 'epic', mint: true },
  { kind: 'summon', n: 2, floor: 'legendary', mint: true },
  { kind: 'summon', n: 1, floor: 'mythic', mint: true },
];
const EMPEROR2_REST = [{ kind: 'castle', tier: 1 }, { kind: 'horse', rarity: 'legendary' }, { kind: 'gear', rarity: 'mythic' }];

const ARK_ERAS = {
  crest: [
    { from: T('2026-11-16T00:02:21Z'), items: [{ kind: 'summon', n: 14 }, { kind: 'summon', n: 1, floor: 'uncommon' }, { kind: 'herobox', n: 3 }, { kind: 'spins', n: 5 }, { kind: 'gear', rarity: 'common' }, { kind: 'horse', rarity: 'common' }, ...FOUNDER.slice(0, 3)] },
    { from: T('2026-11-16T10:27:02Z'), items: [{ kind: 'summon', n: 14 }, { kind: 'summon', n: 1, floor: 'uncommon' }, { kind: 'herobox', n: 1, rarity: 'uncommon' }, { kind: 'spins', n: 5 }, { kind: 'gear', rarity: 'common' }, { kind: 'horse', rarity: 'common' }, ...FOUNDER.slice(0, 3)] },
  ],
  crown: [
    { from: T('2026-11-16T00:02:21Z'), items: [{ kind: 'summon', n: 13 }, { kind: 'summon', n: 1, floor: 'uncommon' }, { kind: 'summon', n: 1, floor: 'rare' }, { kind: 'herobox', n: 5 }, { kind: 'spins', n: 15 }, { kind: 'gear', rarity: 'uncommon' }, { kind: 'horse', rarity: 'uncommon' }, { kind: 'pass', n: 1 }, ...FOUNDER.slice(0, 4)] },
    { from: T('2026-11-16T10:27:02Z'), items: [{ kind: 'summon', n: 13 }, { kind: 'summon', n: 1, floor: 'uncommon' }, { kind: 'summon', n: 1, floor: 'rare' }, { kind: 'herobox', n: 1, rarity: 'rare' }, { kind: 'spins', n: 15 }, { kind: 'gear', rarity: 'uncommon' }, { kind: 'horse', rarity: 'uncommon' }, { kind: 'pass', n: 1 }, ...FOUNDER.slice(0, 4)] },
    { from: T('2026-11-16T18:30:12Z'), items: [{ kind: 'summon', n: 13 }, { kind: 'summon', n: 1, floor: 'uncommon' }, { kind: 'summon', n: 1, floor: 'rare' }, { kind: 'herobox', n: 1, rarity: 'rare' }, { kind: 'spins', n: 15 }, { kind: 'gear', rarity: 'uncommon' }, { kind: 'horse', rarity: 'uncommon' }, ...FOUNDER.slice(0, 4)] },
  ],
  throne: [
    { from: T('2026-11-16T00:02:21Z'), items: [{ kind: 'summon', n: 12 }, { kind: 'summon', n: 2, floor: 'rare' }, { kind: 'summon', n: 1, floor: 'epic' }, { kind: 'herobox', n: 10 }, { kind: 'spins', n: 30 }, { kind: 'gear', rarity: 'rare' }, { kind: 'horse', rarity: 'rare' }, { kind: 'pass', n: 1 }, { kind: 'joust', n: 100 }, ...FOUNDER] },
    { from: T('2026-11-16T10:27:02Z'), items: [{ kind: 'summon', n: 12 }, { kind: 'summon', n: 2, floor: 'rare' }, { kind: 'summon', n: 1, floor: 'epic' }, { kind: 'herobox', n: 1, rarity: 'epic' }, { kind: 'spins', n: 30 }, { kind: 'gear', rarity: 'rare' }, { kind: 'horse', rarity: 'rare' }, { kind: 'pass', n: 1 }, { kind: 'joust', n: 100 }, ...FOUNDER] },
    { from: T('2026-11-16T18:30:12Z'), items: [{ kind: 'summon', n: 12 }, { kind: 'summon', n: 2, floor: 'rare' }, { kind: 'summon', n: 1, floor: 'epic' }, { kind: 'herobox', n: 1, rarity: 'epic' }, { kind: 'spins', n: 30 }, { kind: 'gear', rarity: 'rare' }, { kind: 'horse', rarity: 'rare' }, { kind: 'pass', n: 1 }, ...FOUNDER] },
    { from: T('2026-11-16T18:30:12Z'), items: [{ kind: 'summon', n: 12 }, { kind: 'summon', n: 2, floor: 'rare' }, { kind: 'summon', n: 1, floor: 'epic' }, { kind: 'herobox', n: 1, rarity: 'epic' }, { kind: 'spins', n: 30 }, { kind: 'gear', rarity: 'rare' }, { kind: 'horse', rarity: 'rare' }, ...FOUNDER] },
  ],
  emperor: [
    { from: T('2026-11-16T15:44:58Z'), items: [{ kind: 'summon', n: 40 }, { kind: 'summon', n: 4, floor: 'rare' }, { kind: 'summon', n: 3, floor: 'epic' }, { kind: 'summon', n: 2, floor: 'legendary' }, { kind: 'summon', n: 1, floor: 'mythic' }, { kind: 'herobox', n: 1, rarity: 'mythic' }, { kind: 'squire', n: 1 }, { kind: 'castle', tier: 2 }, { kind: 'horse', rarity: 'legendary' }, { kind: 'gear', rarity: 'mythic' }, ...FOUNDER] },
  ],
  emperor2: [
    { from: T('2026-11-26T15:59:23Z'), items: [{ kind: 'summon', n: 20, mint: true }, { kind: 'summon', n: 2, floor: 'rare', mint: true }, { kind: 'summon', n: 2, floor: 'epic', mint: true }, { kind: 'summon', n: 1, floor: 'legendary', mint: true }, { kind: 'summon', n: 1, floor: 'mythic', mint: true }, { kind: 'herobox', n: 1, rarity: 'mythic' }, { kind: 'squire', n: 1 }, ...EMPEROR2_REST] },
    { from: T('2026-11-26T18:47:34Z'), items: [...EMPEROR2_MERCS, { kind: 'herobox', n: 1, rarity: 'mythic' }, { kind: 'squire', n: 1 }, ...EMPEROR2_REST] },
    { from: T('2026-11-26T23:28:47Z'), items: [...EMPEROR2_MERCS, { kind: 'herobox', n: 1, rarity: 'mythic' }, { kind: 'squire', n: 1, stack: true, fallback: 0 }, ...EMPEROR2_REST] },
  ],
  emperorhalf: [
    { from: T('2026-11-29T12:25:27Z'), items: [{ kind: 'summon', n: 20, mint: true }, { kind: 'summon', n: 2, floor: 'rare', mint: true }, { kind: 'summon', n: 2, floor: 'epic', mint: true }, { kind: 'summon', n: 1, floor: 'legendary', mint: true }, { kind: 'herobox', n: 1, rarity: 'epic' }, { kind: 'squire', n: 1, stack: true, fallback: 0 }, { kind: 'horse', rarity: 'epic' }, { kind: 'gear', rarity: 'epic' }] },
    { from: T('2026-11-29T20:48:13Z'), items: [{ kind: 'summon', n: 40, mint: true }, { kind: 'summon', n: 4, floor: 'rare', mint: true }, { kind: 'summon', n: 3, floor: 'epic', mint: true }, { kind: 'summon', n: 1, floor: 'mythic', mint: true }, { kind: 'herobox', n: 1, rarity: 'epic' }, { kind: 'squire', n: 1, stack: true, fallback: 0 }, { kind: 'horse', rarity: 'epic' }, { kind: 'gear', rarity: 'epic' }] },
  ],
};

const beginnerBox = (mercs, gear) => [{ kind: 'summon', n: mercs, top: 'rare' }, { kind: 'herobox', n: 1, rarity: 'uncommon' }, { kind: 'gear', rarity: gear }];
const BEGINNER_FROM = T('2026-11-22T07:03:57Z');

export const KIT_ERAS = Object.freeze({
  arkOpen: ARK_ERAS,
  arkBuy: ARK_ERAS,
  beginnerArk: {
    _: [{ from: T('2026-11-21T17:58:53Z'), items: [{ kind: 'summon', n: 14 }, { kind: 'summon', n: 1, floor: 'uncommon' }, { kind: 'herobox', n: 1, rarity: 'uncommon' }, { kind: 'gear', rarity: 'common' }, { kind: 'horse', rarity: 'common' }] }],
    1: [{ from: BEGINNER_FROM, items: beginnerBox(5, 'common') }],
    2: [{ from: BEGINNER_FROM, items: beginnerBox(10, 'uncommon') }],
    3: [{ from: BEGINNER_FROM, items: beginnerBox(15, 'rare') }],
  },
  pvpArk: {
    _: [{
      from: T('2026-11-23T20:05:15Z'),
      items: [
        { kind: 'herobox', n: 1, rarity: 'legendary', merc: 'legendary' }, { kind: 'gear', rarity: 'legendary' }, { kind: 'horse', rarity: 'legendary' },
        ...['pvp_seal', 'pvp_avatar', 'pvp_frame', 'pvp_banner', 'pvp_name', 'pvp_title'].map((id) => ({ kind: 'cosmetic', id })),
      ],
    }],
  },
  noviceBox: {
    1: [{
      from: T('2026-12-01T21:00:00Z'),
      items: [
        { kind: 'summon', n: 20, mint: true }, { kind: 'summon', n: 1, floor: 'rare', mint: true }, { kind: 'summon', n: 1, floor: 'epic', mint: true },
        { kind: 'herobox', n: 1, rarity: 'uncommon', merc: 'uncommon' }, { kind: 'gear', rarity: 'uncommon' },
      ],
    }, {
      from: T('2026-12-02T15:28:03Z'),
      items: [
        { kind: 'summon', n: 20, mint: true }, { kind: 'summon', n: 1, floor: 'rare', mint: true }, { kind: 'summon', n: 1, floor: 'epic', mint: true },
        { kind: 'herobox', n: 1, rarity: 'uncommon', merc: 'uncommon', mint: true }, { kind: 'gear', rarity: 'uncommon' },
      ],
    }],
    2: [{
      from: T('2026-12-01T19:00:00Z'),
      items: [
        { kind: 'summon', n: 20, mint: true }, { kind: 'summon', n: 2, floor: 'rare', mint: true }, { kind: 'summon', n: 2, floor: 'epic', mint: true },
        { kind: 'summon', n: 1, floor: 'mythic', mint: true }, { kind: 'herobox', n: 1, rarity: 'rare', merc: 'rare' }, { kind: 'horse', rarity: 'rare' },
        { kind: 'gear', rarity: 'rare' }, { kind: 'squire', n: 1, stack: true, fallback: 0 },
      ],
    }, {
      from: T('2026-12-02T15:28:03Z'),
      items: [
        { kind: 'summon', n: 20, mint: true }, { kind: 'summon', n: 2, floor: 'rare', mint: true }, { kind: 'summon', n: 2, floor: 'epic', mint: true },
        { kind: 'summon', n: 1, floor: 'mythic', mint: true }, { kind: 'herobox', n: 1, rarity: 'rare', merc: 'rare', mint: true }, { kind: 'horse', rarity: 'rare' },
        { kind: 'gear', rarity: 'rare' }, { kind: 'squire', n: 1, stack: true, fallback: 0 },
      ],
    }],
  },
  wlPromo: { _: [{ from: T('2026-11-19T10:37:37Z'), items: [{ kind: 'herobox', n: 1 }] }] },
});

export const kitLatest = (kind, tier = '_') => KIT_ERAS[kind]?.[tier]?.at(-1)?.items ?? null;

export function kitItemsOk(kind, tier, items, ts) {
  const key = tier === undefined || tier === null ? '_' : String(tier);
  const eras = Object.hasOwn(KIT_ERAS, kind) && Object.hasOwn(KIT_ERAS[kind], key) ? KIT_ERAS[kind][key] : null;
  if (!eras || !Array.isArray(items) || !Number.isFinite(ts)) return null;
  const want = JSON.stringify(items);
  const live = eras.filter((e, i) => ts >= e.from && (i === eras.length - 1 || ts < eras[i + 1].from + KIT_ERA_SLACK_MS));
  if (live.some((e) => JSON.stringify(e.items) === want)) return true;
  return eras.some((e) => JSON.stringify(e.items) === want) || !live.length ? null : false;
}
