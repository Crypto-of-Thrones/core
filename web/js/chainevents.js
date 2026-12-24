import { concat, sha256, toHex, utf8 } from './net.js';
import { solEventWallets } from './solauction.js';

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const DATA_PREFIX = 'Program data: ';
const MAX_DATA_B64 = 4096;

export function base58(bytes) {
  let n = 0n;
  for (const b of bytes) n = (n << 8n) | BigInt(b);
  let s = '';
  while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; }
  for (const b of bytes) { if (b) break; s = '1' + s; }
  return s;
}

export function fromBase58(s) {
  if (typeof s !== 'string') return null;
  let n = 0n;
  for (const ch of s) {
    const d = B58.indexOf(ch);
    if (d < 0) return null;
    n = n * 58n + BigInt(d);
  }
  const out = [];
  while (n > 0n) { out.unshift(Number(n & 255n)); n >>= 8n; }
  for (const ch of s) { if (ch !== '1') break; out.unshift(0); }
  return new Uint8Array(out);
}


const FEE_SPLIT = [['burn_bps', 'u16'], ['rewards_bps', 'u16'], ['treasury_bps', 'u16'], ['referral_bps', 'u16'], ['events_bps', 'u16']];
const CLAIM_TAX = [['start_bps', 'u16'], ['floor_bps', 'u16'], ['decay_bps_per_day', 'u16']];
const TIERS = 3;
const SPLIT_PROFILES = 8;
const SETTLE_AMOUNTS = [
  ['burn', 'u64'], ['to_treasury', 'u64'], ['to_referral', 'u64'], ['to_events', 'u64'], ['from_events', 'u64'], ['from_referral', 'u64'],
];

export const LAYOUTS = {
  v1: {
    ConfigUpdated: [
      ['admin', 'pubkey'], ['pending_admin', 'pubkey'], ['guardian', 'pubkey'], ['voucher_signer', 'pubkey'],
      ['mint', 'pubkey'], ['treasury', 'pubkey'], ['fee_split', FEE_SPLIT], ['referral_tier_bps', ['u16', TIERS]],
      ['daily_claim_cap', 'u64'], ['epoch_claim_cap', 'u64'], ['epoch_duration_secs', 'i64'], ['claim_tax', CLAIM_TAX],
      ['voucher_max_ttl_secs', 'i64'], ['initial', 'bool'],
    ],
    AdminAccepted: [['previous_admin', 'pubkey'], ['new_admin', 'pubkey']],
    PauseChanged: [['paused', 'bool'], ['by', 'pubkey'], ['ts', 'i64']],
    PlayerRegistered: [['player', 'pubkey'], ['ts', 'i64']],
    ReferrerRegistered: [['player', 'pubkey'], ['referrer', 'pubkey'], ['tier2', 'opt_pubkey'], ['tier3', 'opt_pubkey']],
    Spent: [
      ['player', 'pubkey'], ['kind', 'u8'], ['amount', 'u64'], ['burned', 'u64'], ['to_rewards', 'u64'], ['to_treasury', 'u64'],
      ['referral_unassigned', 'u64'], ['to_season', 'u64'], ['season_id', 'u32'],
      ['tier_wallets', ['pubkey', TIERS]], ['tier_amounts', ['u64', TIERS]],
    ],
    Claimed: [
      ['player', 'pubkey'], ['gross', 'u64'], ['tax', 'u64'], ['net', 'u64'], ['tax_bps', 'u16'],
      ['nonce', 'u64'], ['day', 'u64'], ['epoch', 'u64'], ['epoch_claimed', 'u64'],
    ],
    ReferralWithdrawn: [['player', 'pubkey'], ['amount', 'u64']],
    SeasonOpened: [['season_id', 'u32'], ['start_ts', 'i64'], ['end_ts', 'i64']],
    VaultFunded: [['funder', 'pubkey'], ['amount', 'u64']],
  },
  v2: {
    ConfigUpdated: [
      ['admin', 'pubkey'], ['pending_admin', 'pubkey'], ['guardian', 'pubkey'], ['voucher_signer', 'pubkey'],
      ['settler', 'pubkey'], ['mint', 'pubkey'], ['mint_decimals', 'u8'], ['treasury', 'pubkey'], ['treasury_sol', 'pubkey'],
      ['split_profiles', [FEE_SPLIT, SPLIT_PROFILES]], ['daily_claim_cap', 'u64'], ['epoch_claim_cap', 'u64'],
      ['epoch_duration_secs', 'i64'], ['claim_tax', CLAIM_TAX], ['voucher_max_ttl_secs', 'i64'], ['min_claim', 'u64'],
      ['min_wallet_balance', 'u64'], ['withdraw_fee_lamports', 'u64'], ['claim_cooldown_secs', 'i64'],
      ['claim_max_fee_bps', 'u16'], ['initial', 'bool'],
    ],
    AdminAccepted: [['previous_admin', 'pubkey'], ['new_admin', 'pubkey']],
    PauseChanged: [['paused', 'bool'], ['by', 'pubkey'], ['ts', 'i64']],
    PlayerRegistered: [['player', 'pubkey'], ['ts', 'i64']],
    Spent: [
      ['player', 'pubkey'], ['kind', 'u8'], ['profile', 'u8'], ['order_seq', 'u64'], ['amount', 'u64'], ['burned', 'u64'],
      ['to_rewards', 'u64'], ['to_treasury', 'u64'], ['to_referral', 'u64'], ['to_events', 'u64'],
    ],
    SolPaid: [['player', 'pubkey'], ['kind', 'u8'], ['order_seq', 'u64'], ['lamports', 'u64'], ['treasury_sol', 'pubkey']],
    Claimed: [
      ['player', 'pubkey'], ['gross', 'u64'], ['fee', 'u64'], ['net', 'u64'], ['lots_hash', 'hash'], ['ledger_ref', 'hash'],
      ['nonce', 'u64'], ['sol_fee_lamports', 'u64'], ['day', 'u64'], ['epoch', 'u64'], ['epoch_claimed', 'u64'],
    ],
    VaultFunded: [['funder', 'pubkey'], ['amount', 'u64']],
    SettleCapsUpdated: [['admin', 'pubkey'], ['caps', SETTLE_AMOUNTS], ['initial', 'bool']],
    EpochSettled: [
      ['settler', 'pubkey'], ['epoch', 'u64'], ['root', 'hash'], ['leaf_count', 'u64'], ['prev_hash', 'hash'], ['hash', 'hash'],
      ['skipped_epochs', 'u64'], ['amounts', SETTLE_AMOUNTS], ['totals', SETTLE_AMOUNTS], ['epochs_settled', 'u64'], ['ts', 'i64'],
    ],
    NonceCancelled: [['settler', 'pubkey'], ['player', 'pubkey'], ['nonce', 'u64'], ['expiry', 'i64'], ['ts', 'i64']],
    LedgerReanchored: [
      ['admin', 'pubkey'], ['previous_epochs_settled', 'u64'], ['previous_epoch', 'u64'], ['previous_hash', 'hash'],
      ['epoch', 'u64'], ['root', 'hash'], ['leaf_count', 'u64'], ['hash', 'hash'], ['min_epoch', 'u64'], ['ts', 'i64'],
      ['prev_hash', 'hash'],
    ],
    SolAuctionOpened: [['id', 'u64'], ['run_ref', 'hash'], ['opener', 'pubkey'], ['min_bid', 'u64'], ['start_ts', 'i64'], ['end_ts', 'i64'], ['ts', 'i64']],
    SolBidPlaced: [
      ['id', 'u64'], ['bidder', 'pubkey'], ['amount', 'u64'], ['paid', 'u64'], ['previous_leader', 'pubkey'], ['previous_amount', 'u64'],
      ['end_ts', 'i64'], ['bid_count', 'u64'], ['ts', 'i64'],
    ],
    SolBidRefunded: [['id', 'u64'], ['bidder', 'pubkey'], ['amount', 'u64'], ['reason', 'u8'], ['stranded', 'bool'], ['ts', 'i64']],
    SolAuctionSettled: [['id', 'u64'], ['winner', 'pubkey'], ['amount', 'u64'], ['rest', 'u64'], ['treasury_sol', 'pubkey'], ['ts', 'i64']],
    SolAuctionExpired: [['id', 'u64'], ['leader', 'pubkey'], ['amount', 'u64'], ['forfeit', 'u64'], ['to_treasury', 'u64'], ['ts', 'i64']],
    SolAuctionCancelled: [['id', 'u64'], ['by', 'pubkey'], ['leader', 'pubkey'], ['amount', 'u64'], ['to_treasury', 'u64'], ['ts', 'i64']],
  },
};

const APPENDED = { LedgerReanchored: 'prev_hash' };

class Reader {
  constructor(bytes) {
    this.b = bytes;
    this.v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.o = 0;
  }
  take(n) {
    if (this.o + n > this.b.length) throw new Error('short event');
    const at = this.o;
    this.o += n;
    return at;
  }
  read(type) {
    if (Array.isArray(type) && typeof type[1] === 'number') return Array.from({ length: type[1] }, () => this.read(type[0]));
    if (Array.isArray(type)) return this.struct(type);
    switch (type) {
      case 'u8': return this.v.getUint8(this.take(1));
      case 'u16': return this.v.getUint16(this.take(2), true);
      case 'u32': return this.v.getUint32(this.take(4), true);
      case 'u64': return this.v.getBigUint64(this.take(8), true).toString();
      case 'i64': return this.v.getBigInt64(this.take(8), true).toString();
      case 'bool': {
        const x = this.v.getUint8(this.take(1));
        if (x > 1) throw new Error('bad bool');
        return x === 1;
      }
      case 'pubkey': return base58(this.b.subarray(this.take(32), this.o));
      case 'hash': return toHex(this.b.subarray(this.take(32), this.o));
      case 'opt_pubkey': {
        const tag = this.v.getUint8(this.take(1));
        if (tag > 1) throw new Error('bad option');
        return tag ? this.read('pubkey') : null;
      }
      default: throw new Error(`unknown type ${type}`);
    }
  }
  struct(fields) {
    const out = {};
    for (const [name, type] of fields) out[name] = this.read(type);
    return out;
  }
}

const discCache = new Map();

async function discriminators(idl) {
  if (discCache.has(idl)) return discCache.get(idl);
  const layouts = LAYOUTS[idl];
  if (!layouts) throw new Error(`no event layout for ${idl}`);
  const map = new Map();
  for (const [name, fields] of Object.entries(layouts)) {
    map.set(toHex((await sha256(utf8(`event:${name}`))).slice(0, 8)), [name, fields]);
  }
  discCache.set(idl, map);
  return map;
}

function fromBase64(s) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function decodeEvent(bytes, idl = 'v1') {
  if (bytes.length < 8) return null;
  const hit = (await discriminators(idl)).get(toHex(bytes.subarray(0, 8)));
  if (!hit) return null;
  const [name, fields] = hit;
  const read = (layout) => {
    try {
      const r = new Reader(bytes.subarray(8));
      const data = r.struct(layout);
      return r.o === r.b.length ? { name, data } : null;
    } catch {
      return null;
    }
  };
  return read(fields) ?? (APPENDED[name] ? read(fields.filter(([f]) => f !== APPENDED[name])) : null);
}

const INVOKE_RE = /^Program ([1-9A-HJ-NP-Za-km-z]{32,44}) invoke \[\d+\]$/;
export const EXIT_RE = /^Program ([1-9A-HJ-NP-Za-km-z]{32,44}) (success|failed)/;

export async function eventsFromLogs(logs, programId, idl = 'v1') {
  const events = [];
  const stack = [];
  let truncated = false;
  let unknown = 0;
  for (const line of Array.isArray(logs) ? logs : []) {
    if (typeof line !== 'string') continue;
    let m;
    if ((m = INVOKE_RE.exec(line))) { stack.push(m[1]); continue; }
    if ((m = EXIT_RE.exec(line))) { stack.pop(); continue; }
    if (line.startsWith('Log truncated')) { truncated = true; continue; }
    if (!line.startsWith(DATA_PREFIX) || stack[stack.length - 1] !== programId) continue;
    const parts = line.slice(DATA_PREFIX.length).split(' ');
    let ev = null;
    if (parts.length === 1 && parts[0].length <= MAX_DATA_B64) {
      try { ev = await decodeEvent(fromBase64(parts[0]), idl); } catch { ev = null; }
    }
    if (ev) events.push(ev); else unknown++;
  }
  return { events, truncated, unknown };
}



const OPEN_PAGES = 5;
const OPEN_TXS = 200;
const RPC_TRIES = 4;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function rpcCall(o, method, params) {
  for (let i = 0; ; i++) {
    const res = await (o.fetchFn || fetch)(o.rpc, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    });
    if (res.status === 429 && i + 1 < RPC_TRIES) {
      const after = Number(res.headers?.get?.('retry-after'));
      await (o.sleep || sleep)(Number.isFinite(after) && after > 0 ? Math.min(after, 30) * 1000 : 1000 * 2 ** i);
      continue;
    }
    if (!res.ok) throw new Error(`rpc ${method}: HTTP ${res.status}`);
    const j = await res.json();
    if (j?.error) throw Object.assign(new Error(`rpc ${method}: ${j.error.message || 'error'}`), { code: j.error.code });
    return j?.result ?? null;
  }
}

const P = 2n ** 255n - 19n;
const modp = (a) => ((a % P) + P) % P;
function powmod(b, e) {
  let r = 1n;
  b = modp(b);
  for (; e > 0n; e >>= 1n, b = (b * b) % P) if (e & 1n) r = (r * b) % P;
  return r;
}
const D = modp(-121665n * powmod(121666n, P - 2n));

function onCurve(bytes) {
  let y = 0n;
  for (let i = 31; i >= 0; i--) y = (y << 8n) | BigInt(i === 31 ? bytes[i] & 0x7f : bytes[i]);
  y = modp(y);
  const y2 = (y * y) % P;
  const u = modp(y2 - 1n);
  const v = modp(D * y2 + 1n);
  if (v === 0n) return u === 0n;
  const x2 = (u * powmod(v, P - 2n)) % P;
  if (x2 === 0n) return true;
  return powmod(x2, (P - 1n) / 2n) === 1n;
}

export async function solAuctionAddress(programId, id) {
  const le = new Uint8Array(8);
  for (let i = 0, n = BigInt(id); i < 8; i++, n >>= 8n) le[i] = Number(n & 255n);
  return programAddress(programId, utf8('sol_auction'), le);
}

export async function programAddress(programId, ...seeds) {
  const pid = fromBase58(programId);
  if (!pid || pid.length !== 32) throw new Error('bad program id');
  for (let bump = 255; bump >= 0; bump--) {
    const h = await sha256(concat(...seeds, Uint8Array.of(bump), pid, utf8('ProgramDerivedAddress')));
    if (!onCurve(h)) return base58(h);
  }
  throw new Error('no program address');
}

export function solTxReader(o) {
  const idl = o.idl || 'v2';
  const opens = new Map();
  const txEvents = async (sig) => {
    const tx = await rpcCall(o, 'getTransaction', [sig, { encoding: 'json', commitment: 'finalized', maxSupportedTransactionVersion: 1 }]);
    if (!tx) throw new Error('sol transaction not found at finalized');
    if (tx.transaction?.signatures?.[0] !== sig) throw new Error('rpc returned another transaction');
    if (tx.meta?.err) return [];
    const r = await eventsFromLogs(tx.meta?.logMessages, o.programId, idl);
    return r.truncated ? null : r.events;
  };
  const opened = (events, id) => events?.find((e) => e.name === 'SolAuctionOpened' && e.data.id === String(id));
  const findOpen = async (id) => {
    const hint = o.openSig ? await Promise.resolve(o.openSig(id)).catch(() => null) : null;
    if (typeof hint === 'string') {
      const ev = opened(await txEvents(hint).catch(() => null), id);
      if (ev) return ev.data.run_ref;
    }
    if (o.scan === false) return null;
    const address = await solAuctionAddress(o.programId, id);
    const sigs = [];
    let before;
    for (let page = 0; page < OPEN_PAGES; page++) {
      const list = await rpcCall(o, 'getSignaturesForAddress', [address, { commitment: 'finalized', limit: 1000, ...(before ? { before } : {}) }]);
      if (!Array.isArray(list)) throw new Error('rpc signature list is not an array');
      sigs.push(...list);
      if (list.length < 1000) break;
      before = list[list.length - 1].signature;
    }
    let reads = 0;
    for (const s of sigs.reverse()) {
      if (s?.err || typeof s?.signature !== 'string') continue;
      if (reads++ === OPEN_TXS) break;
      const ev = opened(await txEvents(s.signature).catch((err) => { if (err?.code === -32015) return null; throw err; }), id);
      if (ev) return ev.data.run_ref;
    }
    return null;
  };
  const runRefOf = (id) => {
    if (!opens.has(id)) opens.set(id, findOpen(id).catch((err) => { opens.delete(id); throw err; }));
    return opens.get(id);
  };
  return async (sig, e) => {
    const d = typeof e?.data === 'string' ? JSON.parse(e.data) : e?.data;
    const id = d?.refs?.auction;
    if (!Number.isSafeInteger(id) || id < 0) return null;
    const events = await txEvents(sig);
    if (!events) return null;
    const runRef = await runRefOf(id);
    return runRef === null ? null : { events, runRef };
  };
}

export async function walletAcctOf(wallet) {
  const pub = fromBase58(wallet);
  if (!pub || pub.length !== 32) return null;
  return toHex((await sha256(concat(utf8('COT-WALLET-ACCOUNT-v1'), pub))).slice(0, 20));
}

const dataOf = (x) => {
  if (typeof x?.data !== 'string') return x?.data || {};
  try { return JSON.parse(x.data); } catch { return {}; }
};

export function solWalletOf({ acct = null, current = null } = {}) {
  const ok = (w) => (typeof w === 'string' && fromBase58(w)?.length === 32 ? w : null);
  return async (e, entries, events) => {
    const swaps = (entries || []).filter((x) => x.kind === 'wallet_swap_apply').sort((a, b) => a.seq - b.seq);
    const after = swaps.find((x) => x.seq > e.seq);
    if (after) return ok(dataOf(after).from);
    const before = swaps.filter((x) => x.seq < e.seq).pop();
    if (before) return ok(dataOf(before).to);
    if (current) return ok(current);
    if (!acct || !(entries || []).some((x) => x.seq === 1)) return null;
    for (const w of solEventWallets(events)) if ((await walletAcctOf(w)) === acct) return w;
    return null;
  };
}
