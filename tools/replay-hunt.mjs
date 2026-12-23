#!/usr/bin/env node
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { auditEntryHash, sha256, toHex, utf8 } from '../web/js/net.js';
import { DRAW_COUNT_MAX, deriveOutcome, drawCountOk } from '../web/js/drand.js';
import { PVP } from '../web/js/data.js';
import { spreadOf, HUNT_MULT } from '../web/js/huntsim.js';
import { checkHour, ENGINE_V, FORGIVE_REVEAL_UNTIL } from '../web/js/huntengine.js';
import { dropItems } from '../web/js/claims.js';
import { MAINNET } from '../web/js/buildprofile.js';

export function shapeOf(x) {
  if (!x || typeof x !== 'object') throw new Error('input is not a JSON object');
  const entry = 'data' in x && 'hash' in x ? x : null;
  const data = entry ? (typeof entry.data === 'string' ? JSON.parse(entry.data) : entry.data) : x.refs ? x : { refs: x };
  return { entry, data, refs: data.refs || {} };
}

export function dropsCheck(refs, u) {
  const rolls = refs.dropRolls;
  if (rolls === undefined) return 'unchecked';
  try {
    if (!Array.isArray(rolls) || JSON.stringify(rolls.map((x) => x[0])) !== JSON.stringify(refs.drops)) return 'bad';
    for (const [, kind, k, items] of rolls) {
      if (kind === 'wave' && !u) return 'unchecked';
      const want = kind === 'boss' && k === null ? dropItems('boss') : kind === 'wave' && Number.isSafeInteger(k) && k >= 1 ? dropItems('wave', () => u[k]) : null;
      if (!want || JSON.stringify(want) !== JSON.stringify(items)) return 'bad';
    }
  } catch {
    return 'bad';
  }
  return 'ok';
}

const huntCount = (kind, r) => (kind === 'away' ? 1 : 1 + (Array.isArray(r.dropRolls) ? Math.max(0, ...r.dropRolls.map((x) => (Number.isSafeInteger(x?.[2]) ? x[2] : 0))) : 0));

export async function replayInput(x, o = {}) {
  const { entry, data, refs } = shapeOf(x);
  const checks = { entry: 'skip', spread: 'skip', engine: 'skip' };
  const out = { checks };
  if (entry) {
    const text = typeof entry.data === 'string' ? entry.data : JSON.stringify(entry.data);
    checks.entry = (await auditEntryHash(entry.prev, entry.seq, entry.ts, entry.kind, text)) === entry.hash ? 'ok' : 'bad';
    out.entryHash = entry.hash;
  }
  const kind = entry?.kind || data.kind || 'hunt';
  let u = null;
  if (data.draw?.randomness && data.actionId) {
    const count = huntCount(kind, refs);
    if (!drawCountOk(count)) {
      checks.drops = 'bad';
      return { ...out, failed: true, ok: false, unchecked: [], why: `draw count ${count} is not an integer from 0 to ${DRAW_COUNT_MAX}` };
    }
    u = await deriveOutcome(data.draw.randomness, data.actionId, kind, count);
  }
  if (refs.fixed === true) {
    checks.spread = refs.mult === HUNT_MULT ? 'ok' : 'bad';
    if (data.draw?.round) out.round = data.draw.round;
  } else if (u) {
    checks.spread = spreadOf(u[0]) === refs.mult ? 'ok' : 'bad';
    out.round = data.draw.round;
  }
  if (refs.dropRolls !== undefined || (Array.isArray(refs.drops) && refs.drops.length)) checks.drops = dropsCheck(refs, u);
  if (Array.isArray(refs.fight) && refs.fight.length) checks.fight = 'unchecked';
  if (u && (refs.fixed !== true || (Array.isArray(refs.dropRolls) && refs.dropRolls.some((x) => x?.[1] === 'wave')))) checks.beacon = 'unchecked';
  if (o.mainnet) {
    const legs = refs.engine?.legs || [];
    const unit = (v) => Number.isFinite(v) && v > 0 && v <= 1;
    checks.mainnet = refs.fixed === true && !legs.some((l) => l?.farmDays === undefined || (l?.castle >= 0 && l.castleBonus === undefined) || !(l?.realm && unit(l.realm.emission) && unit(l.realm.index)))
      && !(refs.live && refs.live.floor !== HUNT_MULT) ? 'ok' : 'bad';
  }
  if (refs.forgiven !== undefined && refs.forgivenWhy !== 'liveAhead') checks.forgiven = !entry ? 'unchecked' : Number.isFinite(entry.ts) && entry.ts < FORGIVE_REVEAL_UNTIL ? 'ok' : 'bad';
  if (refs.engine) {
    const r = checkHour(refs, PVP.share, data.actionId ?? null);
    checks.engine = r.ok ? 'ok' : 'bad';
    if (!r.ok) out.why = r.why;
    if (r.replay) out.replay = r.replay;
    out.inputHash = toHex(await sha256(utf8(JSON.stringify(refs.engine))));
    out.legs = refs.engine.legs?.length || 0;
  } else {
    out.why = `no engine input (refs.engine, engine v${ENGINE_V}): an hour paid before the engine was published, or not a hunt reveal`;
  }
  Object.assign(out, { from: refs.from, to: refs.to, gross: refs.gross, mult: refs.mult, earned: refs.earned, war: refs.war, chest: refs.chest, kills: refs.kills, fieldSec: refs.fieldSec });
  out.failed = checks.engine !== 'ok' || Object.values(checks).includes('bad');
  out.unchecked = out.failed ? [] : Object.keys(checks).filter((k) => k !== 'entry' && checks[k] !== 'ok');
  out.ok = !out.failed && !out.unchecked.length;
  return out;
}

export const safeText = (s) => String(s).replace(/[\x00-\x08\x0a-\x1f\x7f-\x9f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, (c) => (c > '\xff' ? `\\u{${c.charCodeAt(0).toString(16).padStart(4, '0')}}` : `\\x${c.charCodeAt(0).toString(16).padStart(2, '0')}`));

export const NOT_AUTH = 'This does NOT authenticate the ledger (signatures, anchors, hash chain): run tools/verify/verify.mjs (with --mainnet) for that.';

export async function main(argv, deps = {}) {
  const log = deps.out || ((s) => console.log(s));
  const say = (s) => log(safeText(s));
  const file = argv.find((a) => !a.startsWith('--'));
  if (!file) {
    console.error('usage: node tools/replay-hunt.mjs <input.json> [--mainnet] [--json]');
    console.error(`Replays the hunt math of one hour only. ${NOT_AUTH}`);
    return 2;
  }
  const out = await replayInput(JSON.parse(fs.readFileSync(file, 'utf8')), { mainnet: MAINNET || argv.includes('--mainnet') });
  if (argv.includes('--json')) log(JSON.stringify(out, null, 2));
  else {
    const iso = (t) => (Number.isFinite(t) && Number.isFinite(new Date(t).getTime()) ? new Date(t).toISOString() : 'unknown');
    say(`hour ${iso(out.from)} to ${iso(out.to)}, ${out.legs || 0} leg(s)`);
    say(`checks: ${Object.entries(out.checks).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    if (out.replay) say(`replay: gross ${out.replay.gross} (recorded ${out.gross}), kills ${Math.round(out.replay.kills)}, field ${Math.round(out.replay.fieldSec)} s`);
    say(`payout: earned ${out.earned} milli, war ${out.war}, chest ${out.chest}, spread ${out.mult}`);
    if (out.inputHash) say(`engine input sha256 ${out.inputHash}`);
    say(out.ok ? `OK: hunt math replayed. ${NOT_AUTH}` : out.failed ? `FAILED${out.why ? `: ${out.why}` : ''}` : `ENGINE OK (${out.unchecked.join(', ')} not checked): not a full replay (exit code 3)`);
  }
  return out.ok ? 0 : out.failed ? 1 : 3;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = await main(process.argv.slice(2)).catch((err) => { console.error(safeText(`error: ${err?.message ?? err}`)); return 1; });
