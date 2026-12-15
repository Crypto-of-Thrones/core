import { sha256, toHex, utf8 } from './net.js';

export const LAMPORTS_PER_SOL = 1_000_000_000;

export const SOL_AUCTION = Object.freeze({
  minStep: 10_000_000,
  stepBps: 500,
  forfeitBps: 1_000,
  claimSecs: 86_400,
  extendSecs: 120,
  extendCapSecs: 1_800,
  minLenSecs: 3_600,
  maxLenSecs: 7 * 86_400,
  aheadSecs: 30 * 86_400,
  startSkewSecs: 600,
  maxMinBid: 1_000 * 1_000_000_000,
});

export const REFUND_REASONS = Object.freeze(['outbid', 'lapsed', 'cancelled']);

export const isLamports = (n) => Number.isSafeInteger(n) && n >= 0;

export function solStep(minBid) {
  const unit = BigInt(SOL_AUCTION.minStep);
  const pct = (BigInt(minBid) * BigInt(SOL_AUCTION.stepBps) + 9_999n) / 10_000n;
  const rounded = ((pct + unit - 1n) / unit) * unit;
  return Number(rounded > unit ? rounded : unit);
}

export const leastSolBid = ({ minBid, leaderAmount = 0, hasLeader = false }) => (hasLeader ? leaderAmount + solStep(minBid) : minBid);

export const solForfeit = (bid) => Number((BigInt(bid) * BigInt(SOL_AUCTION.forfeitBps)) / 10_000n);

export const solExtendedEnd = ({ end, origEnd }, now) => Math.max(end, Math.min(now + SOL_AUCTION.extendSecs, origEnd + SOL_AUCTION.extendCapSecs));

export function solOpenCode({ minBid, startTs, endTs }, now) {
  if (!Number.isSafeInteger(minBid) || minBid < SOL_AUCTION.minStep || minBid > SOL_AUCTION.maxMinBid) return 'price';
  if (!Number.isSafeInteger(startTs) || !Number.isSafeInteger(endTs)) return 'time';
  if (startTs < now - SOL_AUCTION.startSkewSecs || startTs > now + SOL_AUCTION.aheadSecs) return 'time';
  if (endTs <= startTs) return 'order';
  const len = endTs - Math.max(startTs, now);
  if (len < SOL_AUCTION.minLenSecs || len > SOL_AUCTION.maxLenSecs) return 'length';
  return '';
}

export const runRefOf = async (runId) => toHex(await sha256(utf8(String(runId))));

export function lamportsOf(sol) {
  const s = typeof sol === 'number' ? String(sol) : String(sol ?? '').trim();
  const m = /^(\d{1,7})(?:\.(\d{1,9}))?$/.exec(s);
  if (!m) return NaN;
  return Number(m[1]) * LAMPORTS_PER_SOL + Number((m[2] || '').padEnd(9, '0'));
}

export function solText(lamports, digits = 4) {
  const n = Number(lamports) / LAMPORTS_PER_SOL;
  if (!Number.isFinite(n)) return '-';
  return n.toFixed(digits).replace(/\.?0+$/, '') || '0';
}

const SIG_RE = /^[1-9A-HJ-NP-Za-km-z]{64,88}$/;
const HEX32 = /^[0-9a-f]{64}$/;
const plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const emptyDelta = (d) => d === undefined || (plain(d) && Object.values(d).every((v) => !v));

const solDeltaOk = (kind, r, d) => (kind === 'auctionMint' && r.item !== undefined && r.fallback !== undefined
  ? d === undefined || (plain(d) && Object.entries(d).every(([k, v]) => !v || (k === 'warBal' && v > 0)))
  : emptyDelta(d));

export async function solEntryWhy(kind, d) {
  const r = d?.refs;
  if (!plain(r) || r.sol !== true) return 'refs';
  if (kind !== 'auctionMint' || r.locked) {
    if (!solDeltaOk(kind, r, d.delta)) return 'amount';
  }
  if (typeof r.run !== 'string' || !HEX32.test(r.runRef || '') || !Number.isSafeInteger(r.auction) || r.auction < 0) return 'refs';
  if ((await runRefOf(r.run)) !== r.runRef) return 'runRef';
  if ((kind === 'auctionBid' || kind === 'auctionRefund') && (!Number.isSafeInteger(r.idx) || r.idx < 0)) return 'refs';
  if (kind === 'auctionBid') {
    if (!SIG_RE.test(r.sig || '') || !isLamports(r.lamports) || !isLamports(r.paid)) return 'refs';
    if (r.lamports < SOL_AUCTION.minStep || r.paid < 1 || r.paid > r.lamports) return 'amount';
    return '';
  }
  if (kind === 'auctionRefund') {
    if (!SIG_RE.test(r.sig || '') || !isLamports(r.lamports) || !REFUND_REASONS.includes(r.reason)) return 'refs';
    if (r.stranded !== undefined && typeof r.stranded !== 'boolean') return 'refs';
    if (r.reason === 'lapsed') {
      if (!isLamports(r.bid) || !isLamports(r.forfeit)) return 'refs';
      if (r.forfeit !== solForfeit(r.bid) || r.lamports !== r.bid - r.forfeit) return 'amount';
    } else if (r.bid !== undefined || r.forfeit !== undefined) return 'refs';
    return r.lamports > 0 ? '' : 'amount';
  }
  if (kind === 'auctionMint') {
    if (typeof r.locked !== 'boolean' || !isLamports(r.bid) || r.bid < SOL_AUCTION.minStep) return 'refs';
    if (r.locked) {
      if (!SIG_RE.test(r.sig || '') || r.lamports !== r.bid) return r.lamports !== r.bid ? 'amount' : 'refs';
      return '';
    }
    if (!SIG_RE.test(String(d.chain?.sig || ''))) return 'refs';
    if (d.chain.lamports !== r.bid) return 'amount';
    return solDeltaOk(kind, r, plain(d.delta) ? d.delta : {}) ? '' : 'amount';
  }
  return 'refs';
}

export function solEntryKey(kind, d) {
  const r = d?.refs || {};
  if (kind === 'auctionBid' || kind === 'auctionRefund') return typeof r.sig === 'string' ? `${kind}:${r.sig}:${r.idx}` : null;
  if (kind === 'auctionMint') {
    const sig = r.locked ? r.sig : d?.chain?.sig;
    return typeof sig === 'string' ? `auctionMint:${sig}` : null;
  }
  return null;
}

export function solEventWallets(events) {
  const out = new Set();
  for (const e of Array.isArray(events) ? events : []) {
    for (const k of ['bidder', 'winner', 'player']) if (typeof e?.data?.[k] === 'string') out.add(e.data[k]);
  }
  return [...out];
}

export const solEntrySig = (kind, d) => (kind === 'auctionMint' && d?.refs?.locked === false ? d?.chain?.sig : d?.refs?.sig);

export const AUCTION_MINT_KIND_CODE = 56;

function lotKeyItem(key) {
  const m = /^(?:gear:([a-z]{1,12}):([a-z]{1,12})|horse:([a-z]{1,12})|boat:([a-z]{1,12})|castle:([1-9])|(squire))$/.exec(key);
  if (!m) return null;
  if (m[1]) return { kind: 'gear', slot: m[1], rarity: m[2] };
  if (m[3]) return { kind: 'horse', rarity: m[3] };
  if (m[4]) return { kind: 'boat', tier: m[4] };
  if (m[5]) return { kind: 'castle', tier: Number(m[5]) };
  return { kind: 'squire' };
}

function solLotOk(r) {
  const at = typeof r.run === 'string' ? r.run.lastIndexOf('@') : -1;
  if (at < 1 || r.hero !== r.run.slice(0, at).replace(/_/g, ':')) return false;
  const it = lotKeyItem(r.hero);
  if (!it) return r.item === undefined;
  return plain(r.item) && Object.keys(r.item).length === Object.keys(it).length && Object.entries(it).every(([k, v]) => r.item[k] === v);
}

export function solEventsWhy(kind, d, events, wallet, openedRunRef) {
  const r = d?.refs || {};
  if (typeof openedRunRef !== 'string' || openedRunRef !== r.runRef) return 'runRef';
  const id = String(r.auction);
  const ours = (e, name) => e?.name === name && e.data?.id === id;
  const of = (name) => (events || []).filter((e) => ours(e, name));
  const at = Number.isSafeInteger(r.idx) ? (events || [])[r.idx] : null;
  if (kind === 'auctionBid') {
    return ours(at, 'SolBidPlaced') && at.data.bidder === wallet && at.data.amount === String(r.lamports) && at.data.paid === String(r.paid) ? '' : 'event';
  }
  if (kind === 'auctionRefund') {
    const code = String(REFUND_REASONS.indexOf(r.reason));
    const hit = ours(at, 'SolBidRefunded') && at.data.bidder === wallet && at.data.amount === String(r.lamports) && String(at.data.reason) === code && at.data.stranded === !!r.stranded;
    if (!hit) return 'event';
    if (r.reason === 'lapsed' && !of('SolAuctionExpired').some((e) => e.data.forfeit === String(r.forfeit) && e.data.amount === String(r.bid))) return 'event';
    return '';
  }
  if (kind === 'auctionMint' && !solLotOk(r)) return 'lot';
  if (kind === 'auctionMint' && r.locked) {
    return of('SolAuctionSettled').some((e) => e.data.winner === wallet && e.data.amount === String(r.lamports)) ? '' : 'event';
  }
  if (kind === 'auctionMint' && r.locked === false) {
    const seq = d.chain?.orderSeq;
    if (!Number.isSafeInteger(seq) || seq < 0) return 'event';
    return (events || []).some((e) => e?.name === 'SolPaid' && e.data?.player === wallet && e.data.lamports === String(r.bid)
      && e.data.order_seq === String(seq) && e.data.kind === AUCTION_MINT_KIND_CODE) ? '' : 'event';
  }
  return 'event';
}
