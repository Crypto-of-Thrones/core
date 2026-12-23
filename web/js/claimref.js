import { sha256, toHex, utf8, ledgerRefOf, LEDGER_REF_SALT_FROM } from './net.js';

const CLAIM_KIND = /^(withdraw|withdrawEarly)$/;
const BASE_PER_MILLI = 1000n;
const MEMO_PROGRAM = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
export const BRIDGE_MINTS = Object.freeze([
  '5kqi4kDq56H9UfHq14jXtmy189zpyxaYdXCQ4qHvDtHW',
  'mV92ShXVh6bkMceVHmfamDBXt53VgqUjAtpF3nAJGVb',
]);
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const DATA_PREFIX = 'Program data: ';
const INVOKE_RE = /^Program ([1-9A-HJ-NP-Za-km-z]{32,44}) invoke \[\d+\]$/;
const EXIT_RE = /^Program ([1-9A-HJ-NP-Za-km-z]{32,44}) (success|failed)/;
const CLAIMED_LEN = 8 + 32 + 24 + 64 + 40;
const SCAN_MS = 30 * 86400e3;
const SCAN_PAGES = 5;
const SKEW_MS = 120e3;

let claimedDisc = null;

function base58(bytes) {
  let n = 0n;
  for (const b of bytes) n = (n << 8n) | BigInt(b);
  let s = '';
  while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; }
  for (const b of bytes) { if (b) break; s = `1${s}`; }
  return s;
}

const u64le = (b, at) => { let x = 0n; for (let i = 7; i >= 0; i--) x = (x << 8n) | BigInt(b[at + i]); return x; };

export async function claimedEvents(logs, programId) {
  claimedDisc ||= toHex((await sha256(utf8('event:Claimed'))).slice(0, 8));
  const out = [];
  const stack = [];
  for (const line of Array.isArray(logs) ? logs : []) {
    if (typeof line !== 'string') continue;
    let m;
    if ((m = INVOKE_RE.exec(line))) { stack.push(m[1]); continue; }
    if ((m = EXIT_RE.exec(line))) { stack.pop(); continue; }
    if (!line.startsWith(DATA_PREFIX) || stack[stack.length - 1] !== programId) continue;
    let b;
    try { b = Uint8Array.from(atob(line.slice(DATA_PREFIX.length)), (c) => c.charCodeAt(0)); } catch { continue; }
    if (b.length !== CLAIMED_LEN || toHex(b.slice(0, 8)) !== claimedDisc) continue;
    out.push({
      player: base58(b.slice(8, 40)), gross: u64le(b, 40).toString(), fee: u64le(b, 48).toString(), net: u64le(b, 56).toString(),
      lotsHash: toHex(b.slice(64, 96)), ledgerRef: toHex(b.slice(96, 128)), nonce: u64le(b, 128).toString(),
    });
  }
  return out;
}

export function payoutOf(r) {
  const v = r?.voucher ?? r ?? {};
  const base = (m) => (Number.isSafeInteger(m) && m >= 0 ? BigInt(m) * BASE_PER_MILLI : null);
  const gross = base(v.amount);
  const fee = base(v.fee);
  if (gross === null || fee === null || fee > gross) return null;
  if (r?.voucher != null) {
    const own = base(r.amount);
    const ownFee = r.fee === undefined ? 0n : base(r.fee);
    if (own === null || ownFee === null || ownFee > own || own - ownFee !== gross - fee) return null;
  }
  return { gross, fee, net: gross - fee };
}

export function claimPays(claim, r) {
  const p = payoutOf(r);
  return !!p && claim.gross === String(p.gross) && claim.fee === String(p.fee) && claim.net === String(p.net) && claim.lotsHash === r.lotsHash;
}

export function bridgePays(tx, id, wallet, net, from = null) {
  if (!tx || tx.meta?.err || typeof id !== 'string' || !id) return false;
  const memo = `cot-bridge:${id}`;
  const want = `Program log: Memo (len ${utf8(memo).length}): "${memo}"`;
  const stack = [];
  let memoSeen = false;
  for (const line of Array.isArray(tx.meta?.logMessages) ? tx.meta.logMessages : []) {
    if (typeof line !== 'string') continue;
    let m;
    if ((m = INVOKE_RE.exec(line))) { stack.push(m[1]); continue; }
    if ((m = EXIT_RE.exec(line))) { stack.pop(); continue; }
    if (line === want && stack[stack.length - 1] === MEMO_PROGRAM) memoSeen = true;
  }
  if (!memoSeen) return false;
  const delta = new Map();
  const add = (list, sign) => {
    for (const b of Array.isArray(list) ? list : []) {
      if (b?.owner !== wallet || typeof b.mint !== 'string' || !/^\d+$/.test(b.uiTokenAmount?.amount ?? '')) continue;
      delta.set(b.mint, (delta.get(b.mint) || 0n) + sign * BigInt(b.uiTokenAmount.amount));
    }
  };
  add(tx.meta.postTokenBalances, 1n);
  add(tx.meta.preTokenBalances, -1n);
  const moved = [...delta].filter(([, x]) => x !== 0n);
  if (moved.length !== 1 || moved[0][1] !== net) return false;
  const mint = moved[0][0];
  if (!BRIDGE_MINTS.includes(mint)) return false;
  const perAccount = new Map();
  const addAcct = (list, sign) => {
    for (const b of Array.isArray(list) ? list : []) {
      if (b?.mint !== mint || !Number.isInteger(b.accountIndex) || !/^\d+$/.test(b.uiTokenAmount?.amount ?? '')) continue;
      perAccount.set(b.accountIndex, (perAccount.get(b.accountIndex) || 0n) + sign * BigInt(b.uiTokenAmount.amount));
    }
  };
  addAcct(tx.meta.postTokenBalances, 1n);
  addAcct(tx.meta.preTokenBalances, -1n);
  const debited = [...perAccount].filter(([, x]) => x < 0n);
  if (debited.length !== 1 || debited[0][1] !== -net) return false;
  if (from == null) return true;
  const keys = [...(tx.transaction?.message?.accountKeys || []), ...(tx.meta.loadedAddresses?.writable || []), ...(tx.meta.loadedAddresses?.readonly || [])];
  return keys[debited[0][0]] === from;
}

async function rpcCall(o, method, params) {
  const res = await (o.fetchFn || fetch)(o.rpc, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  const j = await res.json();
  if (j?.error) throw Object.assign(new Error(`rpc ${method}: ${j.error.message || 'error'}`), { code: j.error.code });
  if (res.ok === false && j?.result == null) throw new Error(`rpc ${method}: HTTP ${res.status}`);
  return j?.result ?? null;
}

const txOf = (o, sig) => rpcCall(o, 'getTransaction', [sig, { encoding: 'json', commitment: 'finalized', maxSupportedTransactionVersion: 1 }]);
const TX_VERSION_UNSUPPORTED = -32015;

async function findPaid(o, wallet, ts, match) {
  let before;
  for (let page = 0; page < SCAN_PAGES; page++) {
    const list = await rpcCall(o, 'getSignaturesForAddress', [wallet, { commitment: 'finalized', limit: 1000, ...(before ? { before } : {}) }]);
    if (!Array.isArray(list)) throw new Error('rpc: bad signature list');
    for (const s of list) {
      before = s.signature;
      if (Number.isSafeInteger(s.blockTime) && s.blockTime * 1000 < ts - SKEW_MS) return null;
      if (s.err || (Number.isSafeInteger(s.blockTime) && s.blockTime * 1000 > ts + SCAN_MS)) continue;
      let tx;
      try { tx = await txOf(o, s.signature); } catch (err) { if (err?.code === TX_VERSION_UNSUPPORTED) continue; throw err; }
      if (!tx || tx.meta?.err) continue;
      const hit = await match(tx);
      if (hit) return hit;
    }
    if (list.length < 1000) return null;
  }
  throw new ScanCapped();
}

class ScanCapped extends Error {
  constructor() { super(`claim search stopped after ${SCAN_PAGES} pages of signatures`); }
}

const findClaim = (o, wallet, nonce, ref, ts) => findPaid(o, wallet, ts, async (tx) =>
  (await claimedEvents(tx.meta?.logMessages, o.programId)).find((c) => c.nonce === nonce && c.player === wallet && c.ledgerRef === ref) || null);

async function checkBridge(e, d, o) {
  const r = d.refs;
  const sig = o.sigOf ? await o.sigOf(d.actionId) : undefined;
  const pays = (tx) => { const p = payoutOf(r); return !!p && bridgePays(tx, d.actionId, r.to, p.net, o.bridgeFrom ?? null); };
  if (sig) {
    const tx = await txOf(o, sig);
    if (!tx) return 'fail';
    return tx.transaction?.signatures?.[0] === sig && pays(tx) ? 'ok' : 'bad';
  }
  if (sig === undefined && typeof r.to === 'string') return (await findPaid(o, r.to, e.ts, (tx) => pays(tx))) ? 'ok' : 'pending';
  return 'pending';
}

export async function checkClaimRef(e, d, o = {}) {
  const r = d?.refs || {};
  if (!CLAIM_KIND.test(e.kind) || !o.rpc || !o.programId) return null;
  if (r.bridge) {
    try { return await checkBridge(e, d, o); } catch (err) { return err instanceof ScanCapped ? 'unchecked' : 'fail'; }
  }
  if (r.ledgerSalt == null && e.ts >= LEDGER_REF_SALT_FROM) return 'bad';
  let ref;
  try { ref = await ledgerRefOf(e.hash, r.ledgerSalt ?? null); } catch { return 'bad'; }
  const nonce = String(r.nonce);
  try {
    const sig = o.sigOf ? await o.sigOf(d.actionId) : undefined;
    let claim = null;
    if (sig) {
      const tx = await txOf(o, sig);
      if (!tx) return 'fail';
      if (tx.transaction?.signatures?.[0] !== sig || tx.meta?.err) return 'bad';
      claim = (await claimedEvents(tx.meta?.logMessages, o.programId)).find((c) => c.ledgerRef === ref && c.player === r.to && c.nonce === nonce) || null;
      if (!claim) return 'bad';
    } else if (sig === undefined && typeof r.to === 'string') {
      claim = await findClaim(o, r.to, nonce, ref, e.ts);
    }
    if (!claim) return 'pending';
    return claim.ledgerRef === ref && claim.player === r.to && claim.nonce === nonce && claimPays(claim, r) ? 'ok' : 'bad';
  } catch (err) {
    return err instanceof ScanCapped ? 'unchecked' : 'fail';
  }
}
