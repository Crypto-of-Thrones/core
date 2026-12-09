
export function squireStep(heroes, { cap, slots = 0, ready = 0.8, maxEnergy, maxShield, power, rank = () => 0, castleRank = null }) {
  heroes = heroes.filter((x) => x.status === 'work' || !x.pin);
  let changes = 0;
  const broken = (x) => x.shield <= 0;
  const ratio = (x) => x.energy / maxEnergy(x);
  const isReady = (x) => !broken(x) && x.energy >= ready * maxEnergy(x);
  const toWork = (x) => { x.status = 'work'; x.castle = false; x.hold = false; changes++; };
  const toRest = (x) => { x.status = 'rest'; x.castle = false; x.hold = true; changes++; };
  const working = () => heroes.filter((x) => x.status === 'work');
  const byPower = (a, b) => rank(b) - rank(a) || power(b) - power(a);

  for (const x of heroes) if (broken(x) && x.status === 'work') { x.status = 'idle'; x.castle = false; x.hold = false; changes++; }

  const hunt = working().sort(byPower);
  while (hunt.length > cap) toRest(hunt.pop());
  const bench = heroes.filter((x) => x.status !== 'work' && isReady(x)).sort(byPower);
  while (hunt.length < cap && bench.length) {
    const x = bench.shift();
    toWork(x);
    hunt.push(x);
  }
  hunt.sort(byPower);
  for (const x of bench) {
    const weakest = hunt[hunt.length - 1];
    if (!weakest || byPower(x, weakest) >= 0) break;
    hunt.pop();
    toRest(weakest);
    toWork(x);
    hunt.push(x);
    hunt.sort(byPower);
  }

  for (const x of heroes) if (x.status === 'idle' && !broken(x) && !isReady(x)) toRest(x);

  if (slots > 0 && castleRank) {
    const guests = heroes.filter((x) => x.status === 'rest' && x.castle);
    const tired = heroes.filter((x) => x.status === 'rest' && !x.castle && ratio(x) < 1);
    const moved = castleByRank(guests, tired, slots, castleRank, ratio, 0.1);
    changes += moved.changes;
    for (const out of moved.evicted) if (working().length < cap && isReady(out)) toWork(out);
  } else if (slots > 0) {
    const guests = heroes.filter((x) => x.status === 'rest' && x.castle);
    const tired = heroes.filter((x) => x.status === 'rest' && !x.castle && ratio(x) < 1).sort((a, b) => ratio(a) - ratio(b));
    while (guests.length < slots && tired.length) {
      const x = tired.shift();
      x.castle = true;
      guests.push(x);
      changes++;
    }
    for (let guard = 0; guard < slots && tired.length; guard++) {
      guests.sort((a, b) => ratio(b) - ratio(a));
      const out = guests[0];
      const x = tired[0];
      const moreTired = ratio(x) < ratio(out) - 0.1;
      const stronger = ratio(x) < ratio(out) && power(x) > power(out);
      if (!moreTired && !stronger) break;
      tired.shift();
      x.castle = true;
      out.castle = false;
      guests[0] = x;
      changes++;
      if (working().length < cap && !broken(out)) toWork(out);
    }
  }
  return changes;
}

export function castleByRank(guests, out, slots, rank, ratio, gap = null) {
  const queue = out.slice().sort((a, b) => rank(b) - rank(a) || ratio(a) - ratio(b));
  const evicted = [];
  let changes = 0;
  while (guests.length < slots && queue.length) {
    const x = queue.shift();
    x.castle = true;
    guests.push(x);
    changes++;
  }
  while (queue.length && guests.length) {
    guests.sort((a, b) => rank(a) - rank(b) || ratio(b) - ratio(a));
    const g = guests[0];
    const x = queue[0];
    const rarer = rank(x) > rank(g);
    const moreTired = gap !== null && rank(x) === rank(g) && ratio(x) < ratio(g) - gap;
    if (!rarer && !moreTired) break;
    queue.shift();
    x.castle = true;
    g.castle = false;
    guests[0] = x;
    evicted.push(g);
    changes++;
  }
  return { changes, evicted };
}

export const squirePrice = (cfg, sold) => cfg.base + cfg.step * sold;

export const SQUIRE_USD_MAX_DAYS = 2;

export const usdRefAge = (day, now) => (Date.parse(new Date(now).toISOString().slice(0, 10)) - Date.parse(`${day}T00:00:00Z`)) / 864e5;

export const usdRefFresh = (ref, now) => {
  const age = typeof ref?.day === 'string' ? usdRefAge(ref.day, now) : NaN;
  return age >= 0 && age <= SQUIRE_USD_MAX_DAYS;
};

export function squireFullPrice(cfg, sold, usdRef) {
  const tokens = cfg.usd / usdRef;
  if (!(cfg.usd > 0 && usdRef > 0 && Number.isFinite(tokens) && tokens >= 1)) return squirePrice(cfg, sold);
  return Math.ceil(Math.round(tokens * 1e6) / 1e6);
}

export function squireMeal(heroes, goods, dishes, { hunger, starving, ratio }) {
  if (!hunger) return null;
  const dish = dishes.find((k) => goods?.[k] > 0);
  if (!dish) return null;
  const hero = heroes
    .filter((h) => (h.status === 'rest' || h.status === 'idle') && !h.trial && starving(h))
    .sort((a, b) => ratio(a) - ratio(b))[0];
  return hero ? { hero, dish } : null;
}
