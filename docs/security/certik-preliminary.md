# CertiK preliminary review of `cot_core`

**Status: in progress.** CertiK's smart contract audit of the on-chain program `cot_core` is in
progress; the preliminary report arrived in December 2026 and the final report is not out yet.
Project page:
[skynet.certik.com/projects/crypto-of-thrones](https://skynet.certik.com/projects/crypto-of-thrones).

The changes below are in the program source of release v0.1.15. They take effect on mainnet after
the program upgrade, which goes through the multisig and its 24-hour time lock; until then the
program deployed on mainnet does not include them. Compare the deployed program hash with the one
in the [README](../../README.md) before relying on a fix.

## Findings

- Addresses CertiK preliminary review finding COT-01: `init_ledger_head` and `set_settle_caps` reject any settlement cap above the new hard ceiling `MAX_SETTLE_CAP` (2,000,000 tokens per field per window) with the new error `SettleCapAboveMax`.
- Addresses CertiK preliminary review finding COT-02: `update_config` no longer clears the epoch claim counter when `epoch_duration_secs` is resubmitted unchanged, and on a real change of the epoch length it carries the usage already claimed in the active epoch into the new scale (`rescale_epoch_usage`) instead of resetting it.
- Addresses CertiK preliminary review finding COT-03: `set_settle_caps` first drains `window_used` with the old caps up to the current time and stores that time as the drain base (`last_settled_ts`) before writing the new caps, so a raised cap no longer applies to the time that elapsed before the change.
- Addresses CertiK preliminary review finding COT-04: `spend` and `settle_epoch` send every positive treasury transfer through `transfer_to_treasury`, which emits an SPL Memo CPI right before the transfer when the Memo program is given as a remaining account and requires it for a Token-2022 treasury that enforces incoming memos (new error `TreasuryMemoProgramMissing`); the instruction accounts are unchanged.
- Addresses CertiK preliminary review finding COT-05: `set_settle_caps` also reduces each field of `window_used` to its new cap, so after a cap is lowered no field stays above it and every field drains to zero within one window, whatever zero-amount settlements happen meanwhile.
- Addresses CertiK preliminary review finding COT-06: covered by the same `set_settle_caps` change; with retained usage never above the current cap, every channel recovers within one window even when settlements in other channels refresh the shared timestamp, so no per-channel timestamp was added.
- Addresses CertiK preliminary review finding COT-07: a new V4 claim voucher (domain `COT_CLAIM_V4`) signs the lot count of the withdrawal, and its fee floor allows one cent per signed lot (1 to `MAX_CLAIM_LOTS`, new error `InvalidLotCount`) instead of a fixed eight cents; V3 vouchers are accepted only during the transition and will be removed in a following upgrade, after V4 is turned on.
- Addresses CertiK preliminary review finding COT-08: `cancel_nonce` requires `now > expiry + voucher_max_ttl_secs` instead of `now > expiry`, so a cancellation can no longer move `last_nonce` past a lower-nonce voucher of the same wallet that is still live; lowering `voucher_max_ttl_secs` requires waiting the previous TTL before new cancellations, and the voucher issuer assigns each wallet's nonces in increasing order.
- Addresses CertiK preliminary review finding COT-09: `reanchor_ledger_head` rejects an epoch earlier than `last_epoch` once the head has settled epochs (new error `ReanchorEpochBackwards`), so epochs already settled can never be settled again.
- Addresses CertiK preliminary review finding COT-10: no behaviour change, by design; `settle_epoch` has no lateness bound on-chain because each epoch chains on the previous one and moves tokens, so an on-chain deadline would lock the settlement of the whole backlog after an outage (at the mainnet launch the backfill took up to 65 hours); the deadline of 2 h 10 min after the epoch closes is a public rule of the verifier, which marks a late settlement as late.
- Addresses CertiK preliminary review finding COT-11: no behaviour change, by design; in `spend`, `profile` only splits the amount the player pays and `kind` is informational; the game server requires wallet, `order_seq`, amount, `kind` and `profile` equal to those of the order before crediting it, and the mapping from kind to profile depends on game rules that change with every version (more than 140 kinds), so binding it on-chain would need a multisig transaction for each change.
- Addresses CertiK preliminary review finding COT-12: `cancel_nonce` emits `PlayerRegistered` when it creates the `PlayerState`, the same event as `init_player`.
