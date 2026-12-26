#!/usr/bin/env node
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { verifyChain, verifyEntry, proofChecker, anchorChecker, checkAnchor, priceAnchorCheck, acctOf, PRICE_ANCHOR_WINDOW_MS, PRICE_ANCHOR_SLACK_MS, PUBLIC_IDS_WHY } from '../../web/js/ledgerverify.js';
import { fromBase58, solTxReader, solWalletOf } from '../../web/js/chainevents.js';
import { SERVER_URL, MAINNET, COT_PROGRAM_ID } from '../../web/js/buildprofile.js';
import * as PROFILE from '../../web/js/buildprofile.js';
import { replay, summary } from '../../web/js/descentsim.js';

const canonicalJson = (v) => (Array.isArray(v) ? `[${v.map(canonicalJson).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson(v[k])}`).join(',')}}`
    : JSON.stringify(v ?? null));

export { checkAnchor };

export const safeText = (s) => String(s).replace(/[\x00-\x08\x0a-\x1f\x7f-\x9f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, (c) => (c > '\xff' ? `\\u{${c.charCodeAt(0).toString(16).padStart(4, '0')}}` : `\\x${c.charCodeAt(0).toString(16).padStart(2, '0')}`));

const DAY_MS = 86400e3;
const ACCT_RE = /^[0-9a-f]{40}$/;
const PID_RE = /^[a-z2-7]{32}$/;

export function parseArgs(argv) {
  const o = { base: SERVER_URL, days: 400, json: false, mainnet: MAINNET, program: COT_PROGRAM_ID, memoKey: PROFILE.MEMO_ANCHOR_KEY || '' };
  const flags = { '--acct': 'acct', '--base': 'base', '--rpc': 'rpc', '--anchor-key': 'anchorKey', '--from': 'from', '--days': 'days', '--file': 'file', '--rules-ref': 'rulesRef', '--program': 'program', '--known': 'known', '--descent-log': 'descentLog', '--bridge-from': 'bridgeFrom' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') o.json = true;
    else if (a === '--mainnet') o.mainnet = true;
    else if (a === '--context') o.context = true;
    else if (Object.hasOwn(flags, a)) {
      if (a === '--days' || a === '--from') o.limited = true;
      if (i + 1 >= argv.length) return { error: `${a} needs a value` };
      if (a === '--anchor-key' && o.anchorKey !== undefined) return { error: '--anchor-key was given twice: put every key in one list, separated by commas' };
      o[flags[a]] = argv[++i];
    } else if (!a.startsWith('--') && !o.pid) o.pid = a;
    else return { error: `unknown argument ${a}` };
  }
  const programGiven = argv.includes('--program');
  if (o.file) o.limited = false;
  if (!o.pid || !PID_RE.test(o.pid)) return { error: 'the account must be its public audit id (32 characters of a-z and 2-7)' };
  if (o.acct !== undefined && !ACCT_RE.test(o.acct)) return { error: '--acct must be 40 hex characters' };
  if (o.bridgeFrom !== undefined && !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(o.bridgeFrom)) return { error: '--bridge-from must be a base58 token account address' };
  if (o.anchorKey !== undefined) {
    o.anchorKey = o.anchorKey.split(',');
    const broken = o.anchorKey.find((k) => fromBase58(k)?.length !== 32);
    if (broken !== undefined) return { error: `--anchor-key must be base58 public keys of 32 bytes, separated by commas with no spaces: "${broken}" is not one` };
    const twice = o.anchorKey.find((k, i, all) => all.indexOf(k) !== i);
    if (twice) return { error: `--anchor-key names ${twice} twice` };
  }
  o.days = Number(o.days);
  if (!Number.isSafeInteger(o.days) || o.days < 1) return { error: '--days must be a positive integer' };
  if (o.from && !/^\d{4}-\d{2}-\d{2}$/.test(o.from)) return { error: '--from must be YYYY-MM-DD' };
  if (o.mainnet && !o.rpc) return { error: 'mainnet mode needs --rpc: every anchor must be read on chain' };
  if (o.mainnet) {
    if (!programGiven) o.program = MAINNET_PROGRAM_ID;
    else if (o.program !== MAINNET_PROGRAM_ID) return { error: `mainnet mode reads only the mainnet cot_core program ${MAINNET_PROGRAM_ID}; --program ${o.program} is not it` };
  }
  if (o.known !== undefined) {
    const m = /^(\d+):([0-9a-f]{64})$/.exec(o.known);
    if (!m) return { error: '--known must be <seq>:<64 hex hash>' };
    o.known = { seq: Number(m[1]), hash: m[2] };
  }
  o.base = String(o.base).replace(/\/+$/, '');
  return o;
}

export function historyProblem(o, entries, head) {
  if (!entries.length) return { why: 'no entries' };
  if (!o.limited && entries[0].seq !== 1) return { why: `the history starts at seq ${entries[0].seq}, not at seq 1 (cut)` };
  const g = entries[0].seq === 1 && entries[0].kind === 'create' && entries[0].redacted !== true ? entries[0].data : null;
  let genesis = null;
  try { genesis = typeof g === 'string' ? JSON.parse(g) : g; } catch { genesis = null; }
  if (o.acct && ACCT_RE.test(genesis?.acct ?? '') && genesis.acct !== o.acct) return { why: `seq 1 opens account ${genesis.acct}, not the --acct given` };
  if (head) {
    const at = entries.find((x) => x.seq === head.seq);
    if (entries.at(-1).seq < head.seq) return { why: `the history ends at seq ${entries.at(-1).seq}, the server head is seq ${head.seq}` };
    if (!at || at.hash !== head.hash) return { why: `seq ${head.seq} does not match the server head hash` };
  }
  if (o.known) {
    const k = entries.find((x) => x.seq === o.known.seq);
    if (!k && (o.known.seq >= entries[0].seq || !o.limited)) return { why: `known entry seq ${o.known.seq} is gone (cut)` };
    if (k && k.hash !== o.known.hash) return { why: `known entry seq ${o.known.seq} was rewritten` };
  }
  return null;
}

export function knownUnchecked(o, entries) {
  if (!o.known) return null;
  const k = entries.find((x) => x.seq === o.known.seq);
  if (!k) return `known entry seq ${o.known.seq} is before the downloaded window (--from or --days), not checked`;
  if (k.redacted === true) return `known entry seq ${o.known.seq} is redacted by the public view, its hash is not recomputed`;
  return null;
}

const RULE_CODE = ['web/js', 'web/vendor', 'server/src'];
export function codeRef(dir = fileURLToPath(new URL('../..', import.meta.url))) {
  const manifest = path.join(dir, 'core-manifest.json');
  if (fs.existsSync(manifest)) {
    try {
      const m = JSON.parse(fs.readFileSync(manifest, 'utf8'));
      if (!/^[0-9a-f]{40}$/.test(String(m.rules || ''))) return null;
      for (const [rel, want] of Object.entries(m.files || {})) {
        if (!RULE_CODE.some((p) => rel.startsWith(`${p}/`))) continue;
        if (createHash('sha256').update(fs.readFileSync(path.join(dir, rel))).digest('hex') !== want) return null;
      }
      return m.rules;
    } catch {
      return null;
    }
  }
  try {
    const git = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (git('status', '--porcelain', '--', ...RULE_CODE)) return null;
    return git('rev-parse', 'HEAD') || null;
  } catch {
    return null;
  }
}

const sleepMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const WAIT_503_MS = 330_000;

async function getJson(fetchFn, url, sleep = sleepMs, { tries } = {}) {
  let waited = 0;
  for (let attempt = 1; ; attempt++) {
    const res = await fetchFn(url);
    const busy = res.status === 429 || res.status >= 500;
    if (tries ? busy && attempt < tries : res.status === 503 && waited < WAIT_503_MS) {
      const s = Number.parseInt(res.headers?.get?.('retry-after'), 10);
      const ms = 1000 * Math.min(30, Math.max(1, Number.isFinite(s) ? s : 5));
      await sleep(ms);
      waited += ms;
      continue;
    }
    if (res.status === 404) return null;
    const err = (why) => Object.assign(new Error(why), { status: res.status });
    if (tries && busy) throw err(`${url}: HTTP ${res.status} after ${attempt} attempts (server busy; run again in a few minutes)`);
    if (res.status === 503) throw err(`${url}: HTTP 503 after ${attempt} attempts in ${Math.round(waited / 1000)} s (server is finishing a deploy; run again in a few minutes)`);
    if (!res.ok) throw err(`${url}: HTTP ${res.status}`);
    return res.json();
  }
}

const NET_TIMEOUT_MS = 60_000;

export function limitedFetch(fetchFn, rpc, ms = NET_TIMEOUT_MS) {
  return (url, init) => {
    const stop = new AbortController();
    const who = String(url) === rpc ? 'the --rpc server' : String(url);
    setTimeout(() => stop.abort(new Error(`${who}: no answer within ${ms / 1000} s (network or server problem; run again)`)), ms).unref();
    return fetchFn(url, { signal: stop.signal, ...init });
  };
}

const PROGRESS_MS = 10_000;

export function progressLine(err, everyMs = PROGRESS_MS) {
  const start = Date.now();
  let last = start;
  let text = '';
  const tell = () => {
    if (!text || Date.now() - last < everyMs) return;
    last = Date.now();
    err(safeText(`${text} (${Math.round((last - start) / 1000)} s)`));
  };
  const timer = setInterval(tell, Math.min(everyMs, 1000));
  timer.unref();
  const say = (s) => { text = s; tell(); };
  say.stop = () => clearInterval(timer);
  return say;
}

export async function download(o, { fetchFn, now, sleep, progress = () => {} }) {
  const head = await getJson(fetchFn, `${o.base}/audit/${o.pid}/head`, sleep);
  const top = head?.head?.seq || 0;
  const bySeq = new Map();
  let problem = null;
  const stop = o.from ? Date.parse(`${o.from}T00:00:00Z`) : -Infinity;
  for (let i = 0, t = Math.floor(now / DAY_MS) * DAY_MS; i < o.days && t >= stop; i++, t -= DAY_MS) {
    const day = new Date(t).toISOString().slice(0, 10);
    for (let after = 0, pages = 0; pages < 1000; pages++) {
      progress(`downloading day ${i + 1} of at most ${o.days} (${day}): ${bySeq.size} entries read${top ? `, the ledger ends at seq ${top}` : ''}`);
      const r = await getJson(fetchFn, `${o.base}/audit/${o.pid}/day/${day}${after ? `?after=${after}` : ''}`, sleep);
      for (const e of r?.entries || []) {
        if (bySeq.has(e.seq) && bySeq.get(e.seq).hash !== e.hash) problem ||= { why: `seq ${e.seq} was served with two different hashes (rewritten)` };
        bySeq.set(e.seq, e);
      }
      if (!Number.isSafeInteger(r?.next) || r.next <= after) break;
      after = r.next;
    }
    if (bySeq.has(1) || (top && [...bySeq.keys()].filter((s) => s <= top).length >= top)) break;
  }
  if (!head?.head && bySeq.size) problem ||= { why: 'the server declares no head, yet serves entries (the cut check cannot run)' };
  return { entries: [...bySeq.values()].sort((a, b) => a.seq - b.seq), head: head?.head || null, problem };
}

const FAIL = new Set(['bad', 'fail']);

export function rulesHint(commit) {
  return `recorded under rules ${commit}: run the verifier from the core release whose core-manifest.json "rules" is ${commit} to replay this draw, or pass --rules-ref any to replay it with this code`;
}

export function notFinalReasons(rows) {
  const n = (label) => rows.filter((x) => x.label === label).length;
  const reasons = [];
  const rules = rows.filter((x) => x.label === 'RULES');
  if (rules.length) reasons.push({ code: 'rules', count: rules.length, commits: [...new Set(rules.map((x) => x.rules))] });
  const known = rows.filter((x) => x.label === 'UNCHECKED' && x.knownLate).length;
  if (n('PEND') + n('UNCHECKED')) reasons.push({ code: 'anchors', count: n('PEND') + n('UNCHECKED'), pending: n('PEND'), unchecked: n('UNCHECKED') - known, ...(known ? { known } : {}) });
  const norule = rows.filter(noRuleRow).length;
  if (n('SIG') - norule) reasons.push({ code: 'sig', count: n('SIG') - norule });
  if (norule) reasons.push({ code: 'norule', count: norule });
  const paid = rows.filter((x) => x.label === 'SIG' && x.credit > 0);
  if (paid.length) {
    const top = paid.reduce((a, b) => (b.credit > a.credit ? b : a));
    reasons.push({ code: 'credits', count: paid.length, milli: paid.reduce((t, x) => t + x.credit, 0), top: { seq: top.seq, kind: top.kind, milli: top.credit } });
  }
  if (n('HIDDEN')) reasons.push({ code: 'hidden', count: n('HIDDEN') });
  const pin = rows.filter((x) => x.label === 'WAIT' && x.why === 'bridgePin').length;
  if (n('WAIT') - pin) reasons.push({ code: 'wait', count: n('WAIT') - pin });
  if (pin) reasons.push({ code: 'bridgePin', count: pin });
  const claim = rows.filter((x) => x.steps?.claim === 'pending').length;
  if (claim) reasons.push({ code: 'claim', count: claim });
  return reasons;
}

function creditOf(e) {
  let d = e?.data;
  try { d = typeof d === 'string' ? JSON.parse(d) : d; } catch { return 0; }
  return ['bot', 'chest', 'war', 'warBal', 'sales'].reduce((t, k) => t + Math.max(0, Number(d?.delta?.[k]) || 0), 0);
}

function reasonText(x) {
  if (x.code === 'credits') return `${x.count} of the signature-only ${x.count === 1 ? 'entries credits' : 'entries credit'} ${x.milli / 1000} tokens that this run could not fully prove (the largest: seq ${x.top.seq}, ${x.top.kind}, ${x.top.milli / 1000} tokens)`;
  if (x.code === 'rules') return `${x.count} ${x.count === 1 ? 'entry' : 'entries'} recorded under other rules (${x.commits.join(', ')}), rule replay not run: re-check them with the core release of those rules or --rules-ref any`;
  if (x.code === 'sig') return `${x.count} ${x.count === 1 ? 'draw' : 'draws'} checked by drand signature only, or replayed with a part the ledger cannot prove (its row names the cause when the record can tell)`;
  if (x.code === 'norule') return `${x.count} ${x.count === 1 ? 'entry' : 'entries'} with no draw and no rule that re-runs the whole entry: covered by the hash chain, by the anchor when this run read it on chain, and by the part of a rule that could run`;
  if (x.code === 'hidden') return `${x.count} ${x.count === 1 ? 'entry' : 'entries'} hidden by the public view (wallets shortened or data withheld), not verified here: the account verifies them in full in its Statement`;
  if (x.code === 'anchors') return `${x.count} ${x.count === 1 ? 'anchor' : 'anchors'} not final (${x.pending} pending, ${x.unchecked} not read on chain${x.known ? `, ${x.known} anchored late after a recorded operational delay` : ''})`;
  if (x.code === 'claim') return `${x.count} ${x.count === 1 ? 'withdrawal' : 'withdrawals'} with no on-chain claim found yet`;
  if (x.code === 'bridgePin') return `${x.count} bridge ${x.count === 1 ? 'withdrawal' : 'withdrawals'} with a matching payout whose source account was not pinned: only a run pinned by the team (--bridge-from) closes ${x.count === 1 ? 'it' : 'them'}`;
  if (x.code === 'known') return x.why;
  if (x.code === 'window') return 'a limited run (--from or --days) does not see the entries before its window, so once-only checks cannot be final';
  return `${x.count} ${x.count === 1 ? 'entry' : 'entries'} still waiting for a check`;
}

export function rowLabel(r) {
  if (FAIL.has(r.status)) return 'FAIL';
  if (r.status === 'rules') return 'RULES';
  if (r.status === 'sig') return 'SIG';
  if (r.status === 'hidden') return 'HIDDEN';
  if (r.status !== 'ok') return 'WAIT';
  if (r.steps.claim === 'pending') return 'CLAIM';
  return r.steps.anchor === 'ok' ? 'PASS' : r.steps.anchor === 'pending' ? 'PEND' : 'UNCHECKED';
}

export { ANCHOR_LATE_SLACK_MS, ANCHOR_LATE_FROM_EPOCH, blockTimeReader, anchorLate } from '../../web/js/ledgerverify.js';
export async function verifyAccount(o, entries, { fetchFn, info, rulesRef = null, now = Date.now(), head = null, problem = null, tailHead, sleep = sleepMs, progress = () => {}, verifyOne = verifyEntry } = {}) {
  const leafHidden = new Set();
  const sealed = { epochs: new Map(), leaves: [] };
  const conflicts = new Map();
  const proofDown = new Map();
  const check = o.acct ? proofChecker(o.acct, (acct, seq) => getJson(fetchFn, `${o.base}/api/ledger/proof/${o.pid}/${seq}`, sleep, { tries: 2 })
    .then((p) => {
      if (p?.leaf && p.leaf.seqFrom === undefined) { leafHidden.add(seq); return null; }
      const why = proofConflict(sealed, p);
      if (why) conflicts.set(seq, why);
      return p?.leaf ? { ...p, acct, leaf: { ...p.leaf, acct } } : p;
    }).catch((err) => {
      if (err?.status === 429 || err?.status >= 500) { proofDown.set(seq, err.status); return null; }
      return { error: 'unreadable' };
    })) : undefined;
  const merkle = check ? async (e, all) => {
    const r = await check(e, all);
    if (leafHidden.has(e.seq) || proofDown.has(e.seq)) return 'skip';
    return conflicts.has(e.seq) && r && typeof r === 'object' ? { ...r, status: 'bad', why: conflicts.get(e.seq) } : r;
  } : undefined;
  const anchorOf = anchorChecker({
    rpc: o.rpc, anchorKey: o.anchorKey, memoKey: o.memoKey, programId: o.program, mainnet: !!o.mainnet, fetchFn, now,
    getEpoch: (n) => getJson(fetchFn, `${o.base}/api/ledger/tx/${n}`),
  });
  const anchor = async (m, e) => {
    if (m?.status === 'unbound') return null;
    return anchorOf(m, e);
  };
  const usdDay = usdDayReader(o, fetchFn, now);
  const duelLog = (match) => getJson(fetchFn, `${contextBase(o)}/duel/${encodeURIComponent(match)}/log`);
  const claimRef = o.acct && o.rpc ? { rpc: o.rpc, programId: o.program, fetchFn, ...(o.bridgeFrom ? { bridgeFrom: o.bridgeFrom } : {}) } : undefined;
  const context = o.context ? recordReader(o, fetchFn) : undefined;
  const solTx = o.rpc ? solTxReader({ rpc: o.rpc, programId: o.program, fetchFn }) : undefined;
  const wallet = solWalletOf({ acct: o.acct || acctOf(entries) });
  const rows = [];
  progress(`checking the hash chain of ${entries.length} entries`);
  const chain = await verifyChain(entries);
  const tail = tailProblem(entries, tailHead);
  const history = problem || historyProblem(o, entries, head) || (tail?.fail ? { why: tail.fail } : null);
  for (const e of entries) {
    progress(`verifying entry ${rows.length + 1} of ${entries.length}`);
    let r = await verifyOne(e, entries, { info, merkle, anchor, rulesRef, usdDay, mainnet: !!o.mainnet, duelLog, claimRef, context, solTx, wallet, ...(o.acct ? { acct: o.acct } : {}) }).catch((err) => ({ status: 'fail', why: err.message, steps: {} }));
    if (r.anchor?.status === 'fail' && !FAIL.has(r.status)) r = { ...r, status: 'fail', why: 'anchor' };
    const why = (proofDown.has(e.seq) && !FAIL.has(r.status) ? `merkle: the proof route answered HTTP ${proofDown.get(e.seq)} (server busy), not verified, run again` : undefined)
      || (r.why === 'anchor' || r.steps.anchor === 'pending' || r.steps.anchor === 'unchecked' ? `anchor ${r.anchor?.status}: ${r.anchor?.why}`
      : r.why === 'merkle' && r.merkle?.why ? `merkle: ${r.merkle.why}`
      : r.status === 'fail' && r.why === 'merkle' ? 'merkle: the proof could not be read or checked, run again' : r.why)
      || (r.merkle?.status === 'bad' ? `merkle: ${r.merkle.why}` : undefined)
      || (r.merkle?.status === 'unbound' ? 'merkle unbound: a redacted entry lies between this entry and its leaf head, so the leaf does not prove this entry' : undefined)
      || (r.rules ? rulesHint(r.rules) : undefined);
    const row = { seq: e.seq, kind: e.kind, status: r.status, why, epoch: r.merkle?.epoch, steps: r.steps, ...(r.rules ? { rules: r.rules } : {}), ...(r.status === 'wait' && r.round !== undefined ? { round: r.round } : {}), ...(r.anchor?.knownLate ? { knownLate: true } : {}), ...(proofDown.has(e.seq) ? { proofDown: proofDown.get(e.seq) } : {}) };
    const credit = r.status === 'sig' ? creditOf(e) : 0;
    const noDraw = r.status === 'sig' && r.round === undefined && e.kind !== 'duel';
    rows.push({ ...row, ...(credit ? { credit } : {}), ...(noDraw ? { noDraw } : {}), label: rowLabel(row) });
  }
  const counts = {};
  for (const x of rows) counts[x.label] = (counts[x.label] || 0) + 1;
  const ok = chain.ok && !history && entries.length > 0 && !rows.some((x) => FAIL.has(x.status));
  const known = knownUnchecked(o, entries);
  const window = o.limited && !entries.some((x) => x.seq === 1);
  const unheld = !officialSource(o) && !o.mainnet && o.base !== OFFICIAL_MAINNET_BASE
    ? `the head was not checked against the official game API (${OFFICIAL_MAINNET_BASE}; ${o.file ? 'a --file run' : `--base ${o.base}`}), so entries after the last one served may be missing: pass --mainnet for mainnet data`
    : null;
  const tailOpen = tail?.notFinal || unheld;
  const final = ok && !known && !window && !tailOpen && rows.every((x) => x.label === 'PASS');
  const inert = rows.filter((x) => x.status === 'ok' && x.steps?.rule === 'none').length;
  const reasons = ok && !final ? [...notFinalReasons(rows), ...(window ? [{ code: 'window' }] : []), ...(known ? [{ code: 'known', why: known }] : []), ...(tailOpen ? [{ code: 'known', why: tailOpen }] : [])] : [];
  return { ok, final, reasons, chain, history, rows, counts, inert };
}

export function usdDayReader(o, fetchFn, now = Date.now()) {
  const memoOk = new Map();
  const anchored = async (rec) => {
    const res = await fetchFn(o.rpc, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTransaction', params: [rec.anchorTx, { encoding: 'jsonParsed', commitment: 'finalized', maxSupportedTransactionVersion: 1 }] }),
    });
    const tx = (await res.json())?.result;
    if (!tx) throw new Error(`price index anchor ${rec.anchorTx} not found`);
    return priceAnchorCheck(tx, rec).ok;
  };
  return async (day) => {
    const rec = await getJson(fetchFn, `${contextBase(o)}/realm/index/day/${day}`);
    if (!o.rpc || !rec || typeof rec !== 'object') return rec;
    if (typeof rec.anchorTx !== 'string' || !rec.anchorTx) {
      if (!o.mainnet) return rec;
      if (!(Number(rec.publishedAt) > 0) || now > Number(rec.publishedAt) + PRICE_ANCHOR_WINDOW_MS + PRICE_ANCHOR_SLACK_MS) return null;
      throw new Error(`price index day ${day} not anchored yet`);
    }
    const key = JSON.stringify([rec.anchorTx, rec.day, rec.hash]);
    if (!memoOk.has(key)) memoOk.set(key, anchored(rec));
    return (await memoOk.get(key)) ? rec : null;
  };
}

export function recordReader(o, fetchFn) {
  const get = (p) => getJson(fetchFn, `${contextBase(o)}/api${p}`);
  const boss = async (event) => {
    const ev = await get(`/worldboss/${event}`);
    for (let i = 0; ev?.more && i < 400; i++) {
      const v = await get(`/worldboss/${event}?since=${ev.seeds.length}`);
      if (!v?.seeds?.length) break;
      ev.seeds = [...ev.seeds, ...v.seeds];
      ev.beacons = [...(ev.beacons || []), ...(v.beacons || [])];
      ev.more = v.more;
    }
    return ev;
  };
  let commits = null;
  const realm = new Map();
  const commitOf = async (day) => {
    commits ||= (async () => {
      const byDay = new Map();
      let after = 0;
      for (let i = 0; i < 100; i++) {
        const page = await get(`/ledger/realm?after=${after}&limit=1000`);
        const list = Array.isArray(page?.entries) ? page.entries : [];
        for (const e of list) {
          if (Number.isSafeInteger(e?.seq)) realm.set(e.seq, e);
          if (e?.kind !== 'fightCommit') continue;
          let d;
          try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { d = null; }
          if (Number.isSafeInteger(d?.day) && !byDay.has(d.day)) byDay.set(d.day, e);
        }
        if (list.length < 1000) break;
        after = list.at(-1).seq;
      }
      return byDay;
    })();
    return (await commits).get(day) || null;
  };
  const rangeOf = async (from, to) => {
    await commitOf(-1);
    const out = [];
    for (let s = from; s <= to; s++) { if (!realm.has(s)) return null; out.push(realm.get(s)); }
    return out;
  };
  return async (kind, refs) => (kind === 'fightCommit' && Number.isSafeInteger(refs.day) ? commitOf(refs.day)
    : kind === 'realmRange' && Number.isSafeInteger(refs.from) && Number.isSafeInteger(refs.to) && refs.from > 0 && refs.to >= refs.from && refs.to - refs.from < 10000 ? rangeOf(refs.from, refs.to)
    : kind === 'fightCommitProof' && Number.isSafeInteger(refs.seq) && refs.seq > 0 ? get(`/ledger/realm/proof/${refs.seq}`)
    : kind === 'lotteryDraw' && Number.isSafeInteger(refs.day) ? get(`/lottery/${refs.day}`)
    : kind === 'horseBet' && Number.isSafeInteger(refs.day) ? get(`/horsebet/${refs.day}`)
    : kind === 'cupWeek' && Number.isSafeInteger(refs.week) && /^[a-z]{1,12}$/.test(refs.division || '') ? get(`/cup/${refs.week}/${refs.division}`)
    : kind === 'seaHunt' && Number.isSafeInteger(refs.event) ? get(`/seahunt/${refs.event}`)
    : kind === 'bossPrize' && /^[a-z_]{1,40}-\d{1,15}$/.test(refs.event || '') ? boss(refs.event)
      : kind === 'vigilPrize' && /^\d{4}-\d{2}-\d{2}#[1-9](@\d{4})?$/.test(refs.fight || '') ? get(`/vigil/${refs.fight.replace('#', '-')}`)
        : null);
}

export function recordSkipLine(o, rows) {
  if (!o.mainnet) return null;
  const k = rows.filter((x) => x.why === 'record not read' || x.why === 'record not available').length;
  const ids = [['bossPrize', 'World Boss', 'event'], ['vigilPrize', 'Vigil', 'fight']]
    .map(([kind, name, record]) => ({ name, record, n: rows.filter((x) => x.why === PUBLIC_IDS_WHY && x.kind === kind).length })).filter((x) => x.n);
  return [
    ...(k ? [`NOT VERIFIED: ${k} ${k === 1 ? 'prize' : 'prizes'} with the public record not read, so the outcome was not replayed, and --mainnet requires it (pass --context; exit code 3)`] : []),
    ...ids.map((x) => `NOT VERIFIED: ${x.n} ${x.name} ${x.n === 1 ? 'prize' : 'prizes'} whose ${x.record} record is served with public ids in place of the account ids its seal covers, so the outcome was not replayed, and --mainnet requires it (the account replays it in its Statement; exit code 3)`),
  ].join('\n') || null;
}

export function report(o, entries, v) {
  const lines = [`account ${o.pid}: ${entries.length} entries${entries.length ? `, seq ${entries[0].seq} to ${entries.at(-1).seq}` : ''}`];
  if (!v.chain.ok) lines.push(`FAIL hash chain: ${v.chain.why} at seq ${v.chain.at ?? '?'}`);
  if (v.history) lines.push(`FAIL history: ${v.history.why}`);
  for (const r of v.rows) {
    const steps = Object.entries(r.steps).map(([k, s]) => `${k}=${s}`).join(' ');
    lines.push(`${r.label} seq ${r.seq} ${r.kind}${r.epoch !== undefined ? ` epoch ${r.epoch}` : ''}  ${steps}${r.why ? `  (${r.why})` : ''}`);
  }
  const tally = Object.entries(v.counts).map(([k, n]) => `${n} ${k}`).join(', ') || 'no entries';
  const why = (v.reasons || []).map(reasonText).join('; ');
  if (v.inert) lines.push(`NOTE: ${v.inert} of the passing ${v.inert === 1 ? 'entries moves' : 'entries move'} no value (no rule to re-run): covered by the hash chain, by the anchor when this run read it on chain, and by holding only the fields of a kind that changes nothing`);
  lines.push(replayLine(replayTally(v.rows)));
  lines.push(`${v.ok ? (v.final ? 'PASS' : `PASS, NOT FINAL (${why || 'not every entry passed'})`) : 'FAIL'}: ${tally}`);
  const w = hiddenWarning(v.rows);
  if (w) lines.push(w);
  return lines.map(safeText).join('\n');
}

export function hiddenWarning(rows) {
  const k = rows.filter((x) => x.label === 'HIDDEN').length;
  if (!k) return null;
  return `WARNING: ${k} hidden ${k === 1 ? 'entry was' : 'entries were'} NOT verified: their data is withheld or masked by the public view, so a dishonest server could have hidden a draw or a payment there (a drand proof they show was still checked). Only the account's own Statement verifies them in full.`;
}

const noRuleRow = (x) => x.label === 'SIG' && (x.why === 'no rule' || x.noDraw === true);

const replayedRow = (x) => x.steps?.rule === 'ok' && ((x.steps.beacon && x.steps.beacon !== 'skip') || x.kind === 'duel');

const waitingDrawRow = (x) => x.label === 'WAIT' && (x.round !== undefined || x.kind === 'duel');

export function proofConflict(seen, p) {
  if (!p?.closed || !Number.isSafeInteger(p.epoch)) return null;
  const sig = typeof p.anchor?.sig === 'string' && p.anchor.sig ? p.anchor.sig : null;
  const was = seen.epochs.get(p.epoch);
  if (!was) seen.epochs.set(p.epoch, { root: p.root, leafCount: p.leafCount, prevHash: p.prevHash, hash: p.hash, sig });
  else {
    if (was.root !== p.root || was.leafCount !== p.leafCount || was.prevHash !== p.prevHash || was.hash !== p.hash) return `epoch ${p.epoch} was served with two different roots or hashes`;
    if (sig && was.sig && sig !== was.sig) return `epoch ${p.epoch} names two different anchor transactions`;
    was.sig ||= sig;
  }
  const l = p.leaf;
  if (!l || !Number.isSafeInteger(l.seqFrom) || !Number.isSafeInteger(l.seqTo)) return null;
  for (const x of seen.leaves) {
    if (x.epoch === p.epoch && x.hash !== l.hash) return `epoch ${p.epoch} holds two leaves of this account`;
    if (x.epoch !== p.epoch && l.seqFrom <= x.seqTo && x.seqFrom <= l.seqTo) return `the leaves of epochs ${x.epoch} and ${p.epoch} both cover seq ${Math.max(l.seqFrom, x.seqFrom)}`;
  }
  if (!seen.leaves.some((x) => x.epoch === p.epoch)) seen.leaves.push({ epoch: p.epoch, seqFrom: l.seqFrom, seqTo: l.seqTo, hash: l.hash });
  return null;
}

export function noReplayLine(rows) {
  const replayed = rows.filter(replayedRow).length;
  const skipped = rows.filter((x) => x.label === 'RULES' || (x.label === 'SIG' && !noRuleRow(x)) || waitingDrawRow(x));
  if (replayed || !skipped.length) return null;
  const commits = [...new Set(skipped.filter((x) => x.rules).map((x) => x.rules))];
  const waiting = skipped.filter(waitingDrawRow).length;
  const how = [
    ...(commits.length ? [`run the verifier from the core release whose core-manifest.json "rules" is ${commits.join(' or ')}, or pass --rules-ref any to replay them with this code`] : []),
    ...(waiting ? [`${waiting} still ${waiting === 1 ? 'waits' : 'wait'} for a drand round, a reveal or an act outside the downloaded days: run again later or download more days`] : []),
  ].join('; ') || 'no rule replayed any of them (signature only)';
  return `NOT VERIFIED: 0 of ${skipped.length} ${skipped.length === 1 ? 'draw entry' : 'draw entries'} replayed, so no outcome was checked: ${how} (exit code 3)`;
}

export function replayTally(rows) {
  const replayed = rows.filter(replayedRow).length;
  const signatureOnly = rows.filter((x) => x.label === 'SIG' && !noRuleRow(x) && !replayedRow(x)).length;
  const otherRules = rows.filter((x) => x.label === 'RULES').length;
  const waiting = rows.filter(waitingDrawRow).length;
  return { replayed, total: replayed + signatureOnly + otherRules + waiting, signatureOnly, otherRules, ...(waiting ? { waiting } : {}) };
}

export function anchorSkipLine(o, rows) {
  const n = `${rows.length} ${rows.length === 1 ? 'entry' : 'entries'}`;
  const k = rows.filter((x) => !x.knownLate && (!x.steps?.anchor || x.steps.anchor === 'skip' || x.steps.anchor === 'unchecked' || x.steps.anchor === 'fail')).length;
  const down = rows.filter((x) => x.proofDown).length;
  if (down) return `NOT VERIFIED: ${down} of ${n} had no proof read because the server was busy (HTTP 5xx or 429 on the proof route), so ${down === 1 ? 'its anchor was' : 'their anchors were'} not read on chain: run again in a few minutes (exit code 3)`;
  if (k) return `NOT VERIFIED: ${k} of ${n} had no anchor read on chain, so nothing ties them to a root the game anchored, and every anchor is required (pass --acct and --rpc, with a proof route that serves the whole leaf; exit code 3)`;
  const pinned = rows.filter((x) => x.knownLate).length;
  if (pinned) return `NOT VERIFIED: ${pinned} of ${n} ${pinned === 1 ? 'is' : 'are'} in an hour anchored late after a recorded operational delay (a known late anchor), so the hour's root cannot be proven independently (exit code 3)`;
  const pending = rows.filter((x) => x.steps?.anchor === 'pending').length;
  if (o?.mainnet && pending && !officialSource(o)) return `NOT VERIFIED: ${pending} of ${n} ${pending === 1 ? 'is' : 'are'} not anchored yet and the ledger was not read from the official game API (${OFFICIAL_MAINNET_BASE}; ${o.file ? 'a --file run' : `--base ${o.base}`}), so nothing ties ${pending === 1 ? 'it' : 'them'} to a root the game anchored: run again after the hour is anchored (exit code 3)`;
  if (rows.length && !rows.some((x) => x.steps?.anchor === 'ok')) return `NOT VERIFIED: none of the ${n} has its anchor on chain yet (every one is still pending inside its anchoring window), so nothing was authenticated: run again once the hour is anchored (exit code 3)`;
  return null;
}

export function hiddenValueLine(o, rows, entries) {
  if (!o.mainnet) return null;
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  const hidden = rows.filter((x) => x.label === 'HIDDEN');
  const v = hidden.filter((x) => movesValue(bySeq.get(x.seq))).length;
  if (officialSource(o)) {
    if (!v) return null;
    return `NOT VERIFIED: ${v} hidden ${v === 1 ? 'entry moves' : 'entries move'} value (a masked amount or a nonzero delta) that the public view does not let this run check, and --mainnet requires every value checked (the account verifies it in its Statement; exit code 3)`;
  }
  const k = hidden.length;
  if (!k) return null;
  return `NOT VERIFIED: ${k} hidden ${k === 1 ? 'entry' : 'entries'} the public view does not let this run check (${v} ${v === 1 ? 'shows' : 'show'} a value change): the ledger was not read from the official game API (${OFFICIAL_MAINNET_BASE}; ${o.file ? 'a --file run' : `--base ${o.base}`}), so a hidden entry binds neither kind nor value, and --mainnet requires every entry checked (the account verifies them in its Statement; exit code 3)`;
}

export const MAINNET_PROGRAM_ID = 'Cyz7fwhJomMxGtNtj752YcuoSvKASRaYTzrxhHu31FaC';

export const OFFICIAL_MAINNET_BASE = 'https://api.cot.gg';

export function officialSource(o) {
  return !o.file && o.base === OFFICIAL_MAINNET_BASE;
}

export function contextBase(o) {
  return o.mainnet ? OFFICIAL_MAINNET_BASE : o.base;
}

function movesValue(e) {
  let d = e?.data;
  try { d = typeof d === 'string' ? JSON.parse(d) : d; } catch { return false; }
  const delta = d?.delta;
  if (delta === undefined || delta === null) return false;
  if (typeof delta !== 'object') return true;
  return Object.values(delta).some((v) => v !== 0 && v !== '0');
}

export function replayLine(t) {
  return `replayed ${t.replayed} of ${t.total} ${t.total === 1 ? 'draw entry' : 'draw entries'} (${t.signatureOnly} signature only, ${t.otherRules} other rules${t.waiting ? `, ${t.waiting} waiting` : ''})`;
}

export function checkDescentLog(text, entries) {
  const dataOf = (e) => { try { return (typeof e.data === 'string' ? JSON.parse(e.data) : e.data) || {}; } catch { return {}; } };
  let log;
  try { log = JSON.parse(text); } catch { return { ok: false, why: 'the log file is not JSON' }; }
  const hash = createHash('sha256').update(canonicalJson(log)).digest('hex');
  const finishes = entries.filter((e) => e.kind === 'descent' && e.redacted !== true && dataOf(e).stage === 'act' && dataOf(e).refs?.log === hash);
  if (finishes.length !== 1) return { ok: false, why: finishes.length ? `${finishes.length} finishes name log ${hash}` : `no Descent finish names log ${hash}` };
  const f = finishes[0];
  const r = dataOf(f).refs;
  const start = entries.find((e) => e.kind === 'descent' && e.seq < f.seq && dataOf(e).stage === 'reveal' && dataOf(e).refs?.run === r.run);
  if (!start || start.redacted === true) return { ok: null, seq: f.seq, why: `the start reveal of run ${r.run} is not readable` };
  const sr = dataOf(start).refs;
  if (sr.seed !== r.seed) return { ok: false, seq: f.seq, why: 'the finish names another seed than its start' };
  let s;
  try { s = summary(replay({ seed: sr.seed, hero: sr.hero }, log)); } catch { return { ok: false, seq: f.seq, why: 'the log does not replay' }; }
  const want = { waves: s.cleared, ticks: s.tick, clearAt: s.clearAt, kills: s.kills, phase: s.phase };
  const off = Object.keys(want).filter((k) => r[k] !== want[k]);
  if (off.length) return { ok: false, seq: f.seq, why: `the replay gives ${off.map((k) => `${k} ${want[k]}`).join(', ')}; the finish records ${off.map((k) => `${k} ${r[k]}`).join(', ')}` };
  return { ok: true, seq: f.seq, waves: s.cleared, ticks: s.tick };
}

export function descentLogLine(d) {
  if (d.ok === true) return `descent log: OK, finish seq ${d.seq} replays to ${d.waves} waves in ${d.ticks} ticks`;
  return `${d.ok === false ? 'FAIL' : 'UNCHECKED'} descent log${d.seq !== undefined ? ` (finish seq ${d.seq})` : ''}: ${d.why}${d.ok === false ? '' : ' (exit code 3)'}`;
}

export async function tailHeadOf(o, fetchFn) {
  if (!o.file && !(o.mainnet && !officialSource(o))) return undefined;
  try {
    const h = await getJson(fetchFn, `${o.mainnet ? OFFICIAL_MAINNET_BASE : o.base}/audit/${o.pid}/head`);
    return h?.head && Number.isSafeInteger(h.head.seq) && typeof h.head.hash === 'string' ? h.head : null;
  } catch {
    return null;
  }
}

export function tailProblem(entries, head) {
  if (head === undefined || !entries.length) return null;
  if (head === null) return { notFinal: 'the server head could not be read, so this copy is not known to reach it' };
  const at = entries.find((x) => x.seq === head.seq);
  if (at && at.hash !== head.hash) return { fail: `seq ${head.seq} does not match the official head hash (another account's or a rewritten history)` };
  if (entries.at(-1).seq < head.seq) return { notFinal: `the entries end at seq ${entries.at(-1).seq} and the official head is seq ${head.seq}: the entries after it were not checked` };
  return null;
}

export function tailCutLine(o, entries, head) {
  if (!o.mainnet || o.file || officialSource(o)) return null;
  const why = tailProblem(entries, head)?.notFinal;
  return why ? `NOT VERIFIED: ${why}, and the ledger was not read from the official game API (${OFFICIAL_MAINNET_BASE}; --base ${o.base}), so --mainnet requires the entries to reach the official head (exit code 3)` : null;
}

export async function main(argv, deps = {}) {
  const progress = progressLine(deps.err || ((s) => console.error(s)), deps.progressMs);
  try {
    return await run(argv, deps, progress);
  } finally {
    progress.stop();
  }
}

async function run(argv, deps, progress) {
  const outJson = deps.out || ((s) => console.log(s));
  const out = (...lines) => outJson(lines.map(safeText).join('\n'));
  const o = parseArgs(argv);
  const fetchFn = limitedFetch(deps.fetchFn || ((...a) => globalThis.fetch(...a)), o.rpc, deps.timeoutMs);
  if (o.error) {
    out(`error: ${o.error}`, ...`usage: node tools/verify/verify.mjs <pid> [--acct ACCT] [--base URL] [--rpc URL] [--anchor-key PUBKEY[,PUBKEY...]] [--mainnet] [--program ID] [--known SEQ:HASH] [--from YYYY-MM-DD] [--days N] [--file entries.json] [--context] [--descent-log log.json] [--bridge-from TOKEN_ACCOUNT] [--json]\n  every anchor must be read on chain: a pass that skipped any anchor (no --acct or no --rpc), or read none, exits 3, NOT VERIFIED\n  --mainnet also exits 3 on a hidden entry that moves value, and on any hidden entry when the ledger is not read from ${OFFICIAL_MAINNET_BASE} (a --file, or another --base: its masked kind and value are not bound)\n  a ledger not read from ${OFFICIAL_MAINNET_BASE} is final only when held to its official head: without --mainnet another --base is never final; with --mainnet another --base whose entries end before the official head exits 3, NOT VERIFIED\n  --context reads the public Lottery, World Boss and Vigil records the prizes replay from (required by --mainnet)\n  --anchor-key takes every key that settled the hours read: when the key was replaced, give the old one and the new one, separated by a comma with no spaces`.split('\n'));
    return 2;
  }
  const now = deps.now ?? Date.now();
  let entries;
  let head = null;
  let problem = null;
  try {
    if (o.file) entries = JSON.parse(fs.readFileSync(o.file, 'utf8'));
    else ({ entries, head, problem } = await download(o, { fetchFn, now, progress }));
  } catch (err) {
    out(`error: could not read the ledger: ${err.message}`);
    return 2;
  }
  const rulesRef = o.rulesRef ?? (deps.rulesRef !== undefined ? deps.rulesRef : codeRef());
  const tailHead = await tailHeadOf(o, fetchFn);
  const v = await verifyAccount(o, entries, { fetchFn, info: deps.info, rulesRef, now, head, problem, tailHead, progress, ...(deps.sleep ? { sleep: deps.sleep } : {}), ...(deps.verifyOne ? { verifyOne: deps.verifyOne } : {}) });
  const warning = hiddenWarning(v.rows);
  const noReplay = v.ok ? noReplayLine(v.rows) : null;
  const anchorSkip = v.ok ? anchorSkipLine(o, v.rows) : null;
  const recordSkip = v.ok ? recordSkipLine(o, v.rows) : null;
  const hiddenValue = v.ok ? hiddenValueLine(o, v.rows, entries) : null;
  const tailCut = v.ok ? tailCutLine(o, entries, tailHead) : null;
  let descentLog = null;
  if (o.descentLog) {
    try { descentLog = checkDescentLog(fs.readFileSync(o.descentLog, 'utf8'), entries); } catch (err) { descentLog = { ok: false, why: `could not read ${o.descentLog}: ${err.message}` }; }
  }
  if (o.json) outJson(JSON.stringify({ pid: o.pid, ok: v.ok, final: v.final, reasons: v.reasons, ...(warning ? { warning } : {}), ...(noReplay ? { noReplay } : {}), ...(anchorSkip ? { anchorSkip } : {}), ...(recordSkip ? { recordSkip } : {}), ...(hiddenValue ? { hiddenValue } : {}), ...(tailCut ? { tailCut } : {}), ...(descentLog ? { descentLog } : {}), replay: replayTally(v.rows), chain: v.chain, history: v.history, counts: v.counts, inert: v.inert, entries: v.rows }, null, 2));
  else outJson([...report(o, entries, v).split('\n'), ...[noReplay, anchorSkip, ...(recordSkip || '').split('\n'), hiddenValue, tailCut, descentLog && descentLogLine(descentLog)].filter(Boolean)].map(safeText).join('\n'));
  if (descentLog?.ok === false) return 1;
  return v.ok ? (noReplay || anchorSkip || recordSkip || hiddenValue || tailCut || descentLog?.ok === null ? 3 : 0) : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) process.exitCode = await main(process.argv.slice(2)).catch((err) => { console.error(safeText(`error: ${err?.message ?? err}`)); return 1; });
