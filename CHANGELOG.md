# Changelog

All notable changes to this repository are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.22.5] - 2026-12-29

### What is new

- **Trade port, orders from 2026-12-30 00:00 UTC**: the 150 COT order of the ship asks for jewels, horses
  and equipment in turn, one kind a day (`PORT_HARD_FROM` and `PORT` in `web/js/data.js`): 8 Rare, 4 Epic
  or 2 Legendary jewels of any type and forge level, 8 Common or 5 Uncommon horses, and 4 Legendary or 10
  Rare pieces of equipment. From the same ship on the medium order asks for 50 Beers or 50 Clothes instead
  of 10, for the same pay. The easy order does not change.
- **What the verifier checks in such a sale**: the entry names each jewel (`piecesIn`, `slotsIn`) or each
  horse (`horsesIn`). Their number must be the one the ship asked for, with none twice. A sale fails when
  the record shows that one of them had already left the account, or was of another type or rarity.
- **Foals bred with the war balance**: the port does not buy a foal whose breeding was paid with the war
  balance. The verifier refuses a sale of a horse that the record shows to be one, by the entry of its
  birth, by the listing it was bought from, or by a breeding paid that way from 2026-12-30 00:00 UTC on.
- **What it does not prove**: a jewel, a piece or a horse that no entry of the record names is not proven
  and not refused. A correct sale reads as signature only, like the other sales to the port.
- **Shield repairs from 2026-12-30 03:00 UTC** (`REPAIR_TEN_FROM` and `REPAIR_TEN` in `web/js/data.js`): a
  full repair of a MINT1k or a MINT200 mercenary costs about 10% of what it farms in a day, by rarity.
  Potions count with two decimals. A repair made before that moment keeps the price it had, and a
  Recruit keeps its own.
- **Farm limit and repairs**: what a repair takes off the count toward the farm limit of a mercenary
  follows the same date (`REPAIR_COT_TEN` and `REPAIR_COT_200_TEN` in `web/js/mercdeath.js`). The
  verifier reads each repair at the price of its own time.
- **Raid (Pale Vigil) from the fight of 2026-12-31 00:00 UTC** (`VIGIL_GEAR_FROM` in `web/js/raidrules.js`): the
  gear, the jewels and the horse of a champion count in its damage (`geared`). Their ATK adds to its attack and
  the SPD of the horse to its critical chance. Every piece and jewel counts at its T0 numbers
  (`VIGIL_GEAR_TIERS` in `web/js/gear.js`). A fight that starts before that keeps the damage without them.
- **What the verifier checks in such a fight**: the damage of a champion may not be above the one of the same
  mercenary at its top level with the best set and horse at T0 (`vigilDpsOk`). It does not work out which
  pieces a champion wore. The server reads them at signup.
- **Market purchases from 2026-12-29 00:00 UTC** (`MARKET_SPENT` in `web/js/marketrules.js`): a purchase paid
  from the wallet no longer counts as spent in the game. Its entry says so with `noInvest` true and `roiInv` 0.
  A purchase paid from the Hunt chest does not change, and an older purchase keeps what it counted.
- **What the verifier checks in such a purchase**: the time of the entry decides, not the time of the payment.
  The mark before that instant fails, and so does a purchase from the wallet without it from that instant on.
- **Stake withdrawals** (`unstakeOk` in `web/js/ledgerverify.js`): until now the verifier refused every
  withdrawal from the stake, honest ones too. It now rebuilds the lots from the account's own rows and
  checks the amount, the exit fee and the pocket each lot goes back to. A lot can leave only once.
- **Program**: `programs/` does not change in this release.

A draw or a purchase that the game recorded under another `rules` commit than the one in
`core-manifest.json` reads as recorded under other rules. To replay it with this code, add
`--rules-ref any`.

### Changed

- **Verifier**: changed `web/js/ledgerverify.js`.
- **Rules**: changed `web/js/data.js`, `web/js/gear.js`, `web/js/gearfusion.js`, `web/js/horses.js`, `web/js/marketrules.js`, `web/js/mercdeath.js`, `web/js/raidrules.js`.

## [0.1.22.4] - 2026-12-28

### What is new

- **Trade port, equipment order**: the ship of 2026-12-29 00:00 UTC also brings an order for equipment
  that pays 150 COT: 10 Rare pieces (`PORT` in `web/js/data.js`). The other two orders and their pay do
  not change. The orders of the ships from 2026-12-30 00:00 UTC on come with a later release: do not
  use this one to check a sale to them.
- **What the verifier checks in such a sale**: the entry names each piece (`piecesIn`) and its type
  (`slotsIn`). The number of pieces must be the one the ship asked for, with no piece twice, and each
  must be a weapon, helm, armour or boots. A sale fails when the record shows that a piece had already
  left the account, or that it had another type, another rarity or an Upgrade.
- **What it does not prove**: a piece that no entry of the record names is not proven and not refused.
  A correct sale therefore reads as signature only, like the other sales to the port.
- **Limit of a ship**: from the ship of 2026-12-29 on, one ship pays at most 25,000 COT to all accounts
  together (`dayMax` in `PORT`). The record of one account can not show that total, so the verifier
  does not judge a sale by it.
- **Pieces sold to the port** count as gone from the account in the checks of equipment fusion, repair
  and use that come after the sale.
- **Pieces of the Season pass and of the Market**: a merge or a fusion with a piece the Season pass gave,
  whose entry does not name it, is no longer refused for that piece. A piece bought on the Market is
  followed by the id it has in the account that bought it.
- **Equipment of a mercenary that leaves**: when a mercenary is listed on the Market, fused or offered
  for rent, its equipment comes off at that moment. The verifier now stops counting the wear of those
  pieces there, so a hunt after the mercenary comes back is no longer refused for it.
- **Draws**: the entry that charges a draw may not hold the result of its drand round, which exists only
  later. An entry that does is `bad (draw)`.
- **Hunt**: a part of a hunt with no mercenary in it no longer carries the bonus for time without a
  withdrawal. It paid nothing before and pays nothing now.
- **Market**: mercenaries are no longer sold between players (`heroTrade` in `MARKET`, `web/js/data.js`).
  Entries of earlier sales are read as before.
- **Farm**: every dish takes 48 minutes to cook, so a batch takes 48 minutes times the dishes it makes,
  and a Beer takes 24 minutes (`HOMESTEAD` in `web/js/data.js`). An order keeps the time it had when it
  was placed. The verifier does not read cooking times, so no entry reads in another way.
- **Program**: `programs/` does not change in this release.

A draw or a purchase that the game recorded under another `rules` commit than the one in
`core-manifest.json` reads as recorded under other rules. To replay it with this code, add
`--rules-ref any`.

### Changed

- **Verifier**: changed `web/js/ledgerverify.js`.
- **CLI**: changed `tools/replay-hunt-test.mjs`.
- **Rules**: changed `web/js/data.js`, `web/js/gearfusion.js`, `web/js/huntengine.js`.

## [0.1.22.3] - 2026-12-27

### What is new

- **Castles**: the farm speed bonus of a castle ended on 2026-12-27 03:00 UTC (`CASTLE_PACE_END` in
  `web/js/data.js`). From that moment a castle of tier II to VI in service gives its mercenaries a
  longer farm limit instead: 2.5%, 5%, 8%, 11.5% and 15% more (`CASTLE_LIFE` in
  `web/js/mercdeath.js`). Hours hunted before it keep the bonus they were recorded with. What a
  mercenary farmed toward its limit from 2026-12-26 03:00 UTC to that moment, with a castle in
  service, gets the same extra: the difference comes off its count in one `castleLife` entry, and
  the verifier recomputes that amount when the record is complete.
- **Trade port**: the verifier reads a new kind of entry, `port`, the sale of one order of goods to
  the ship of the day for a fixed amount (`PORT` in `web/js/data.js`). It checks the day, the goods,
  the amount and that an account sells once to each ship. It does not prove that the goods were in
  stock, so such an entry reads as signature only.
- **Two prices**: for the fusion of mercenaries, equipment and horses, a pair in the Stable, the Hero
  Box, boats, speed-ups, the Upgrade of equipment, the spins of the Daily Wheel, the training of the
  Hero and the repair of equipment, an entry charged before 2026-12-29 00:00 UTC may carry the price
  used until now or a tenth of it (`TENTH_CUT_AT` in `web/js/data.js`). From that moment on the
  verifier takes only the lower one.
- **Market prices**: since 2026-12-26 18:00 UTC the lowest and highest prices of mercenaries,
  horses, equipment, jewels and gems are a tenth of what they were (`MARKET_CUT` in
  `web/js/marketrules.js`). The lowest price of an Uncommon jewel is 15 COT.
- **Farm**: since 2026-12-26 12:00 UTC only workers of the Workers' Hall work on the Farm. A mercenary
  who was there leaves deactivated when the time already paid for ends, at 12:00 UTC at the latest.
- **Deactivated mercenaries**: the verifier now follows the time a mercenary spent deactivated through
  hunts, fusions and Market sales, and refuses an entry that gives it more than its record allows.
- **Stricter entries**: for entries dated from 2026-12-27 00:00 UTC, amounts must be whole numbers, or
  finite numbers where a price can have decimals, and flags must be true or false. The terms of a
  rented mercenary and the mark of a trainee must match the entry that brought them. Entries before
  that date are read as before.
- **Program**: `programs/` does not change in this release.

A draw or a purchase that the game recorded under another `rules` commit than the one in
`core-manifest.json` reads as recorded under other rules. To replay it with this code, add
`--rules-ref any`.

### Changed

- **Verifier**: changed `web/js/ledgerverify.js`.
- **Rules**: changed `web/js/balance.js`, `web/js/data.js`, `web/js/gear.js`, `web/js/gearfusion.js`, `web/js/homestead.js`, `web/js/huntengine.js`, `web/js/marketrules.js`, `web/js/mercdeath.js`.

## [0.1.22.2] - 2026-12-26

### What is new

- **MINT200**: the rules and the verifier read the MINT200 mercenary, on sale from 2026-12-26 03:00
  UTC to 2027-01-09 03:00 UTC. The verifier checks its price, its sale dates, its draws, its farm and
  its farm limit, and follows its tier through hunts, fusions and Market sales. What it does not
  check is listed in the README, under "What a run proves".
- **Common mercenaries**: the farm table that starts on 2026-12-26 03:00 UTC keeps the Common at 162.5
  days, and its life is 175 days. The other rarities do not change in this release.
- **Deactivated mercenaries**: every mercenary already in the game at 2026-12-26 03:00 UTC starts
  deactivated, and loses no days of life and does not hunt until its lord activates it (`startOff` in
  `web/js/mercdeath.js`). Trainees, rented mercenaries and those at work on the Farm stay active.
- **Workers' Hall**: a worker lives 30 days from the moment it was summoned or traded for, never
  counted from before 2026-12-27 03:00 UTC (`WORKER_LIFE` in the rules). In the Quarry
  and the Lumber mill the verifier stops the output of a worker at its death, and refuses a post of
  a worker that is already dead. On the Farm a task already started can still be collected; the
  verifier does not check the Farm for this rule.
- **Program**: the source in `programs/` is the one on mainnet since 2026-12-25 19:17 UTC, slot
  485910858. The README gives its hashes and the commands that reproduce them. `programs/` does not
  change in this release.
- **Reports**: the text for a draw proven only in part now says that its row names the cause when the
  record can tell.

### Changed

- **Verifier**: changed `web/js/ledgerverify.js`.
- **CLI**: changed `tools/fixtures/replay-hunt-golden.json`, `tools/replay-hunt-test.mjs`, `tools/verify/verify.mjs`.
- **Rules**: changed `web/js/data.js`, `web/js/fusion.js`, `web/js/gear.js`, `web/js/homestead.js`, `web/js/hunt.js`, `web/js/huntengine.js`, `web/js/huntsim.js`, `web/js/joust.js`, `web/js/mercdeath.js`; 1 more rule module the verifier imports.
- **Repository**: changed `README.md`.

## [0.1.22.1] - 2026-12-24

### Changed

- **Verifier**: changed `web/js/chainevents.js`, `web/js/ledgerverify.js`.
- **CLI**: changed `tools/verify/verify.mjs`.
- **Rules**: changed `web/js/data.js`, `web/js/huntengine.js`.
- **Repository**: changed `README.md`.

## [0.1.22] - 2026-12-23

### Changed

- **Verifier**: changed `web/js/chainevents.js`, `web/js/ledgerverify.js`.
- **CLI**: changed `tools/verify/verify.mjs`.
- **Program**: changed `programs/cot_core/idl/cot_core.json`, `programs/cot_core/src/constants.rs`, `programs/cot_core/src/errors.rs`, `programs/cot_core/src/events.rs`, `programs/cot_core/src/instructions/admin.rs`, `programs/cot_core/src/instructions/cancel.rs`, `programs/cot_core/src/instructions/claim.rs`, `programs/cot_core/src/instructions/settle.rs`, `programs/cot_core/src/lib.rs`, `programs/cot_core/src/math.rs`, `programs/cot_core/src/state.rs`, `programs/cot_core/src/voucher.rs`, `programs/cot_core/tests/cu.rs`, `programs/cot_core/tests/litesvm_cot_core.rs`.
- **Rules**: changed `web/js/data.js`, `web/js/fusion.js`, `web/js/marketrules.js`.
- **Repository**: changed `README.md`.

### Program changes, not deployed yet

The source in `programs/` is newer than the program on mainnet, which is still the v0.1.16 build.
The changes below take effect only after a program upgrade signed through the multisig.

- `update_config` accepts `epoch_duration_secs` only when it equals the stored value and otherwise
  fails with `EpochDurationOutOfBounds`. The function that rescaled the usage of a running epoch is
  removed.
- `MAX_VOUCHER_TTL_SECS` goes from 86,400 to 900 seconds. `update_config` refuses a larger
  `voucher_max_ttl_secs`, and `claim_with_voucher` bounds the voucher expiry by the smaller of the
  two, so a larger value stored earlier has no effect.
- `cancel_nonce` requires `now > expiry + MAX_VOUCHER_TTL_SECS`. It no longer reads the configured
  limit, so changing that limit cannot shorten the wait.
- `set_settle_caps` never reduces the use its window holds. It drains the window with the old caps up
  to the current time and refuses a cap below what is left (new error `SettleCapBelowWindowUse`,
  6070), so lowering and raising a cap frees no second window.
- `reanchor_ledger_head` takes `prev_hash` as its last argument and recomputes the epoch hash
  (`EpochHashMismatch`). A move forward must chain to the stored head over at most 24 empty epochs
  (`PrevHashMismatch`, `SettleGapTooLarge`). A repair at the same epoch must keep the predecessor the
  stored hash commits to (`PrevHashMismatch`). Only a head with no settled epoch has no stored chain
  to compare with. After two or more bad anchors in a row, or a single one that skips an epoch
  that had entries, the head can only be repaired by a program upgrade.
- Claim vouchers are accepted in the V4 format only, for a claim and for `cancel_nonce`. The fee floor
  always follows the signed lot count. The deployed program accepts V3 and V4.
- The `LedgerReanchored` event gains `prev_hash` as its last field. The account layouts do not change.
- `security.txt` names this release and the contact security@cot.gg.

### Verifier changes

- `web/js/chainevents.js` decodes `LedgerReanchored` with and without `prev_hash`.
- With `--mainnet`, a raid marked as a revenge and dated 2026-12-02 00:00 UTC or later fails, and the
  legs of a hunt must fill its whole span with no hole.
- A login dated before the day of the last login fails, as one dated on that day already did.
- A Vigil prize must name a known boss, and its record must carry the start and the number of its
  fight id. A Vigil record served with public ids reads `SIG`, not `FAIL`: its seal covers account ids.
- A hunt paid with an equipment set that has a piece no ledger entry gives reads `SIG`, not `PASS`.
- `tools/verify/verify.mjs` hashes and parses each entry once per run, prints its progress on stderr
  and ends a network request with no answer after 60 seconds.

### Documentation

- `README.md` says what the `kind` and `profile` of a payment prove and what they do not, that in-game
  balances are kept by the server and not by the program, how long a large account takes to verify,
  and which release reproduces the deployed program.

### Fixed

- External reports, listed with their researchers in the release notes.

## [0.1.21] - 2026-12-22

### Changed

- **Verifier**: changed `web/js/chainevents.js`, `web/js/claimref.js`, `web/js/ledgerverify.js`.
- **CLI**: changed `tools/replay-hunt-test.mjs`, `tools/replay-hunt.mjs`, `tools/verify/verify.mjs`.
- **Guard**: changed `tools/guard/guard.config.json`.
- **Rules**: changed `web/js/data.js`, `web/js/fusion.js`, `web/js/huntengine.js`, `web/js/joust.js`, `web/js/pagepromo.js`, `web/js/worldboss.js`.
- **Repository**: changed `README.md`.

## [0.1.20] - 2026-12-22

### Changed

- **Verifier**: changed `web/js/ledgerverify.js`, `web/js/net.js`.
- **CLI**: changed `tools/replay-hunt-test.mjs`.
- **Rules**: changed `web/js/claims.js`, `web/js/data.js`, `web/js/duelsim.js`, `web/js/gear.js`, `web/js/hero.js`, `web/js/homestead.js`, `web/js/huntengine.js`, `web/js/huntsim.js`, `web/js/joust.js`, `web/js/marketrules.js`, `web/js/mercdeath.js`, `web/js/promos.js`, `web/js/stakerules.js`, `web/js/worldboss.js`; 2 more rule modules the verifier imports.
- **Repository**: changed `.github/ISSUE_TEMPLATE/config.yml`, `.github/ISSUE_TEMPLATE/draw-divergence.yml`, `.github/ISSUE_TEMPLATE/verification-bug.yml`, `CODE_OF_CONDUCT.md`, `LICENSE`, `README.md`, `SECURITY.md`.

## [0.1.19] - 2026-12-18

### Changed

- **Verifier**: changed `web/js/chainevents.js`, `web/js/claimref.js`, `web/js/ledgerverify.js`.
- **CLI**: changed `tools/fixtures/replay-hunt-golden.json`.
- **Rules**: changed `web/js/data.js`, `web/js/descentrank.js`, `web/js/duelsim.js`, `web/js/gearfusion.js`, `web/js/grant.js`, `web/js/huntengine.js`, `web/js/huntsim.js`; added `web/js/mercdeath.js`.

## [0.1.18] - 2026-12-16

### Changed

- **Verifier**: changed `web/js/ledgerverify.js`.
- **CLI**: changed `tools/fixtures/replay-hunt-golden.json`.
- **Rules**: changed `web/js/data.js`, `web/js/fusion.js`, `web/js/gear.js`, `web/js/horserace.js`, `web/js/huntengine.js`, `web/js/tasks.js`; added `web/js/freehero.js`, `web/js/gearset.js`.

### Fixed

- External reports, listed with their researchers in the release notes.

## [0.1.17] - 2026-12-15

### Changed

- **Verifier**: changed `web/js/claimref.js`, `web/js/drand.js`, `web/js/ledgerverify.js`.
- **CLI**: changed `tools/replay-hunt-test.mjs`, `tools/replay-hunt.mjs`, `tools/verify/verify.mjs`.
- **Rules**: changed `web/js/claims.js`, `web/js/cup.js`, `web/js/data.js`, `web/js/expedition.js`, `web/js/homestead.js`, `web/js/huntengine.js`, `web/js/huntsim.js`, `web/js/marketrules.js`, `web/js/raidrules.js`, `web/js/solauction.js`, `web/js/worldboss.js`; 1 new file; rule modules the verifier imports for modes that are not open in the game yet.
- **Repository**: changed `README.md`.

### Fixed

- External reports, listed with their researchers in the release notes.

## [0.1.16] - 2026-12-13

### Changed

- **Verifier**: changed `web/js/ledgerverify.js`; 1 new file.
- **CLI**: changed `tools/verify/verify.mjs`.
- **Program**: SBPF v3 build in `programs/scripts/verifiable-build.sh`; `security.txt` in `programs/cot_core/src/lib.rs` names this release; the LiteSVM tests (`tests/cu.rs`, `tests/litesvm_cot_core.rs`) run with the mainnet deployment rules, and the new `tests/sbpfv3_upgrade.rs` checks the upgrade.
- **Rules**: changed `web/js/gear.js`, `web/js/solauction.js`, `web/js/worldboss.js`.
- **Repository**: changed `README.md` (deployed program, audit scope and the SBPF v3 verify commands).
- **Security notes**: new `docs/security/sol-auction-pause.md`, which SOL auction instructions work while the program is paused, and why.

### Fixed

- External reports, listed with their researchers in the release notes.

## [0.1.15] - 2026-12-12

### Changed

- **Verifier**: changed `web/js/ledgerverify.js`.
- **CLI**: changed `tools/replay-hunt-test.mjs`, `tools/verify/verify.mjs`.
- **Program**: changed `programs/cot_core/idl/cot_core.json`, `programs/cot_core/src/constants.rs`, `programs/cot_core/src/errors.rs`, `programs/cot_core/src/instructions/admin.rs`, `programs/cot_core/src/instructions/cancel.rs`, `programs/cot_core/src/instructions/claim.rs`, `programs/cot_core/src/instructions/settle.rs`, `programs/cot_core/src/instructions/spend.rs`, `programs/cot_core/src/lib.rs`, `programs/cot_core/src/math.rs`, `programs/cot_core/src/state.rs`, `programs/cot_core/src/token_ops.rs`, `programs/cot_core/src/voucher.rs`, `programs/cot_core/tests/cu.rs`, `programs/cot_core/tests/litesvm_cot_core.rs`.
- **Rules**: changed `web/js/claims.js`, `web/js/data.js`, `web/js/gear.js`, `web/js/homestead.js`, `web/js/horses.js`, `web/js/huntengine.js`, `web/js/lottery.js`, `web/js/marketrules.js`, `web/js/raidrules.js`, `web/js/tasks.js`, `web/js/worldboss.js`.
- **Repository**: changed `README.md`; 1 new file.

### Program changes

The changes below are in the program source of this release. They take effect on mainnet only after a
program upgrade signed through the multisig; until then the program deployed on mainnet does not
include them.

- `init_ledger_head` and `set_settle_caps` reject any settlement cap above `MAX_SETTLE_CAP` (2,000,000 tokens per field per window), with the new error `SettleCapAboveMax`.
- `update_config` keeps the epoch claim counter when `epoch_duration_secs` is sent unchanged, and carries it into the new scale (`rescale_epoch_usage`) when the epoch length changes.
- `set_settle_caps` drains `window_used` with the old caps up to the current time before it writes the new caps, and reduces each field of `window_used` to its new cap.
- `spend` and `settle_epoch` send treasury transfers through `transfer_to_treasury`, which supports a Token-2022 treasury that requires incoming memos (new error `TreasuryMemoProgramMissing`).
- A new V4 claim voucher (domain `COT_CLAIM_V4`) signs the lot count of the withdrawal, and its fee floor follows that count (1 to `MAX_CLAIM_LOTS`, new error `InvalidLotCount`). V3 vouchers are accepted during the transition.
- `cancel_nonce` requires `now > expiry + voucher_max_ttl_secs`, and emits `PlayerRegistered` when it creates the `PlayerState`.
- `reanchor_ledger_head` rejects an epoch earlier than `last_epoch` once the head has settled epochs (new error `ReanchorEpochBackwards`).

Section reworded on December 22, 2026.

### Fixed

- External reports, listed with their researchers in the release notes.

## [0.1.14] - 2026-12-10

### Changed

- **Verifier**: changed `web/js/ledgerverify.js`.
- **CLI**: changed `tools/replay-hunt-test.mjs`, `tools/verify/verify.mjs`.
- **Rules**: changed `web/js/cup.js`, `web/js/data.js`, `web/js/homestead.js`, `web/js/horses.js`, `web/js/huntengine.js`, `web/js/lottery.js`, `web/js/marketrules.js`, `web/js/passrules.js`, `web/js/promos.js`.
- **Repository**: changed `README.md`.

### Fixed

- External reports, listed with their researchers in the release notes.

## [0.1.13] - 2026-12-09

### Changed

- **Verifier**: changed `web/js/claimref.js`, `web/js/ledgerverify.js`.
- **CLI**: changed `tools/replay-hunt-test.mjs`, `tools/replay-hunt.mjs`, `tools/verify/verify.mjs`.
- **Rules**: changed `web/js/data.js`, `web/js/duel.js`, `web/js/duelsim.js`, `web/js/gear.js`, `web/js/homestead.js`, `web/js/horses.js`, `web/js/huntengine.js`, `web/js/huntsim.js`, `web/js/joust.js`, `web/js/promos.js`, `web/js/pvprules.js`, `web/js/raidrules.js`.

## [0.1.12] - 2026-12-09

### Changed

- **Verifier**: changed `web/js/claimref.js`, `web/js/ledgerverify.js`.
- **CLI**: changed `tools/replay-hunt-test.mjs`, `tools/verify/verify.mjs`.
- **Rules**: changed `web/js/data.js`, `web/js/gear.js`, `web/js/hero.js`, `web/js/homestead.js`, `web/js/horses.js`, `web/js/hunt.js`, `web/js/huntengine.js`, `web/js/marketrules.js`, `web/js/pvprules.js`, `web/js/raidrules.js`, `web/js/squire.js`; 3 new files; rule modules the verifier imports for modes that are not open in the game yet.
- **Repository**: changed `README.md`.

### Fixed

- External reports, listed with their researchers in the release notes.

## [0.1.11] - 2026-12-06

### Changed

- `programs/`: a new build of the on-chain program, with new instructions for a mode that is not
  open in the game yet. The existing instructions are unchanged. `security.txt` names `v0.1.11`. Verifiable build hashes in
  the release notes. `programs/scripts/verifiable-build.sh` exits 1 when a `SET-AT-DEPLOY`
  placeholder is left in the binary.
- `web/js/ledgerverify.js`: `checkAnchor` reads the `settle_epoch` of this epoch in a multi-epoch
  transaction; the in-game verifier holds every anchor to the anchoring window (`anchorLate`); a
  proof check that throws, answers nothing or answers an error fails the Merkle step.
- `web/js/ledgerverify.js`: timed draws bind the exact drand round the act records; an action draw
  bound past `BIND_SLACK_MS` reads `sig`, and more than five minutes past its act it fails.
- `tools/verify/verify.mjs`: with `--mainnet`, a ledger not read from the official game API exits
  3 on any hidden entry or pending anchor; a `--from` or `--days` run that did not reach seq 1 is
  never final (`window`).
- Rule code of the live game: Hero Stake (`web/js/herostake.js`), stake locks and US$ tiers, World
  Boss, gear Upgrade and fusion, Duel, Market and auction rules.

### Added

- `KNOWN_LATE_ANCHORS`: the one mainnet anchor that landed past its window (epoch 498959) reads
  `UNCHECKED` and `NOT VERIFIED` (exit 3), never `ok`. Any other late anchor stays refused.
- `tools/verify/verify.mjs --descent-log`: replays a Dungeon Descent run from the player's input
  log.
- README: threat model section and the largest accepted backdate (3 h 25 min).

### Fixed

- External reports: the null ledger salt (VH2-42), the multi-epoch anchor, the in-game late anchor,
  `heroBefore` after a rank up, VERIFIER-ARK-BINDING, VERIFIER-OFFER-SOL, VERIFIER-WHEEL-FREE,
  VERIFIER-BATCH-K, VERIFIER-HUNTLIVE-CAP, VERIFIER-HERO-QUOTE and VERIFIER-BIND-PIN, listed with
  their researchers in the release notes. Each was checked against the public ledgers of both
  networks and refuses no honest entry.
- The v0.1.10 notes listed VH2-47 (late anchor) under `web/js/ledgerverify.js`; it is enforced by
  `tools/verify/verify.mjs`.

Release notes: [docs/releases/v0.1.11.md](docs/releases/v0.1.11.md).

## [0.1.10] - 2026-12-03

### Changed

- `web/js/ledgerverify.js`: the Merkle step refuses an entry dated more than 10 minutes before the
  hour whose epoch sealed it (`merkle: ts`, from epoch 498486); a speed-up's rebind must name a
  round of its own time (at least `actionRound(ts)`, at most 60 seconds after it); a Vigil prize
  from 2026-11-21 must draw the round of its fight's scheduled start (`fightsOfDay`).

- `tools/verify/verify.mjs`: every anchor is required in every mode, including `--file`. A run
  where an entry's anchor was not read on chain (`skip` or `unchecked`), or where no anchor was
  read at all (every hour still `pending`), prints a `NOT VERIFIED` line (`anchorSkip`) and exits 3.
  A new account reads `NOT VERIFIED` until its first hour is anchored, about 2 hours.
- `web/js/ledgerverify.js` `checkAnchor`: a Memo anchor (devnet beta) is held to the game's
  anchoring key (`--anchor-key`, else the build profile's `MEMO_ANCHOR_KEY`). Signed by another
  key it reads `bad`; with no key to compare it reads `unchecked` (exit 3), never `ok`.
- `tools/verify/verify.mjs`: with `--mainnet`, a `HIDDEN` entry that moves value prints a
  `NOT VERIFIED` line (`hiddenValue`) and exits 3.
- The public proof route serves the leaf's `seqFrom`, `seqTo` and `headHash` again (never the
  account id), so a run with `--acct` checks the Merkle step and the anchor. An entry with a
  redacted entry between it and its leaf head reads `unbound` (not `ok`, no anchor read, exit 3).

### Added

- `GET /api/ledger/realm/proof/<seq>`: the Merkle inclusion proof of a realm log entry in its
  epoch.
- Anchor time check: from epoch 498735, a `settle_epoch` anchor whose `blockTime` is more than
  10 minutes past `anchorDue` fails as `bad`, and an anchor transaction with no `blockTime` fails.
- `tools/verify/verify.mjs --context` also reads the realm log's Fight Hour commitment of a day and
  its Merkle proof, so a hunt hour with a Fight Hour window can replay.

### Fixed

- External report: a Fight Hour window is held to the realm log's commitment of its day through
  that entry's Merkle proof (`GET /api/ledger/realm/proof/<seq>`): its epoch must close before the
  day's round and be anchored on chain, never through the entry's own `ts` alone. A later epoch, a
  broken proof or a bad anchor fails (`rule`); no proof or no anchor read leaves the hour `sig`.
- External report: a Lottery draw fails (`rule`) when the sealed list does not hold the verifying
  lord with exactly the tickets his entry records, and a Vigil prize when the list's row for his
  champion differs from his own `start` entry. The other lords' rows are proven by their own
  ledgers only.
- External report: an achievement Claim all fails (`rule`) when it lists one ladder tier more than
  once, lists a held tier twice, or releases an owed tier twice or together with its own claim; a
  pass Claim all fails (`rule`) when it lists one reward twice. An achievement entry that claims a
  tier, or releases an owed tier, that an earlier entry of the account already did fails (`bound`).
- External reports: the VERIFIER-HARDENING-2 rules (VH2-01 to VH2-48) and CLI checks (C1 to C12,
  H1 to H4), and the review batches VERIFIER-BATCH-A, B, C1, D, E, F, G and VERIFIER-RECORD-BIND,
  listed one by one in the release notes. Each was checked against the public ledgers of both
  networks and refuses no honest entry.

### Security policy

- `SECURITY.md`: response times aligned with the public security policy, and the bounty target is
  the live build at the time of the report.

Release notes: [docs/releases/v0.1.10.md](docs/releases/v0.1.10.md).

## [0.1.9] - 2026-11-28

### Fixed

- External report: identical copies of one collective record (`dragonBox`, `lotteryDraw`,
  `bossPrize`, `vigilPrize`) fail as `bad` (`bound`).
- External report: an act whose `rules` label names another commit, and its reveals, end `rules`,
  never `ok`.
- External report: hunt and away returns hold `0 <= roiVault <= roiCut <= earned`.
- External report: a replayed hunt hour needs ordered, non-overlapping legs inside the hour, realm
  factors in (0, 1] and a castle bonus and `farmDays` table the game paid with.
- External report: a Fight Hour day listed twice in `refs.fight` fails.
- External report: a Hero Box reveal reads exactly the uniforms of its box and opens on the rarity
  the box before it left.
- External report: PvP rerolls, Farm worker summons and lake trips are priced.
- External report: a cancel that voids a live act must be dated before the act's round.
- External report: with `--mainnet`, a lottery day before the pinned rule fails, the pre-launch
  branches are off, and every hunt hour carries the fixed factor and each leg its tables.
- External report: with `--mainnet`, a run whose anchor step was skipped prints a `NOT VERIFIED`
  line (`anchorSkip`) and exits 3.

### Changed

- `tools/verify/verify.mjs` retries a 503 of the public audit route for the whole deploy window
  (up to 330 s).
- A Squire can be listed on the Market between 10,000 and 10,000,000 tokens (`MARKET.squireFloor`,
  `MARKET.squireTop`); selling one needs the season's pass.
- A shield repair opens only at 90% of its max or below (`POTIONS.repairAtPct`, `repairOpen`).
- The on-chain program is unchanged from v0.1.4.

Release notes: [docs/releases/v0.1.9.md](docs/releases/v0.1.9.md).

## [0.1.8] - 2026-11-27

### Fixed

- External report: `marketSale`, `marketBuy` and `huntLive` entries are held to the exact balance
  change the game books (`STATIC_PAID`), not only to their `refs`; a mismatch is `bad` (`amount`).
  Such an entry that carries a draw is `bad` (`draw`), never `wait`.
- External report: with `--mainnet` a sale pays only the Hunt chest and a wallet purchase is
  accepted only as an on-chain order; the test wallet pocket fails.
- External report: a cancelled Duel or Joust reveal must move no balance at all.

### Changed

- The Market sale tax is checked by the entry's time: 10% in one team row from 2026-11-27 00:00
  UTC (`MARKET_TAX10_FROM`), 12% in the previous two rows before it; an undated wallet purchase
  fails.
- A queue Joust match where both lords paid may pay the foe's win to the winner (`refs.foeWin`,
  capped, with `refs.foeEntry`).
- A Squire act with a live quote (`refs.quote`) is priced at `quote.cot`.
- A Mint 1k summon paid from the new war balance is priced at the Mint 1k price.
- Farm hunger: a hunt leg recorded with `hungerHunt` replays the food rule (one meal keeps a
  mercenary fed for `barHours` hours, with an opening grace).
- New `horseBreed` reveal rule (horse breeding is not open in the game).
- Pass owners claim the boat reward at any level; the Pale Vigil reward seed is 168,000 base.
- The on-chain program is unchanged from v0.1.4.

Release notes: [docs/releases/v0.1.8.md](docs/releases/v0.1.8.md).

## [0.1.7] - 2026-11-26

### Fixed

- External report (byfor): a hunt hour that overlaps a Fight Hour window replays in full only
  against the realm log commitment of its day, published before the drand round of the window.
  Without that record the entry is `SIG` (`why: fight record not read`), never `PASS`.
- Internal review: each reveal is held to one paid act of its own kind and credits only what its
  payout rule gives.
- Internal review: a Duel or Joust bind needs the paid queue join of its lord; one join backs one
  bind.
- Internal review: every action entry must use the current (v2) format once the account's chain
  uses it, and always on mainnet.
- Internal review: the live Field Luck rule of a raid is chosen from the era of its drand round.
- Internal review: an act whose reveal is served masked ends as `hidden`, never `PASS`.
- Internal review: an on-chain order whose signature is served masked reads `hidden`, not `bad`.
- Internal review: after a raid hold is released (`pvpDefense` cancel) and held again, its
  reveal binds to the live act, not the cancelled one.
- Internal review: grants and credits are re-checked against the rule of their kind (fixed
  tables, Hero Box pity, raid and hold inputs, lake trip catch size, Duel time limit, on-chain
  order signature, balance stamp era); an unanchored hour dated in the future fails.

### Changed

- An entry with no rule to re-run passes only when its kind moves no value (`INERT_KINDS`) and
  it holds only its written fields; its row says `rule=none` and `(no value moved)` and the
  summary counts these on a `NOTE:` line. Any other such entry is `SIG` with `why: no rule`
  (`norule` reason). An entry that carries a draw is never `no rule`, so it counts in the
  `replayed X of N draw entries` line.
- README: new section "What a run proves".
- privacy: on-chain withdrawal references no longer link a wallet to a game account; earlier withdrawals keep the previous form
- The on-chain program is unchanged from v0.1.4.

Release notes: [docs/releases/v0.1.7.md](docs/releases/v0.1.7.md).

## [0.1.6.1] - 2026-11-25

### Changed

- The game server records, in each `pvpRaid` and `pvpDefense` reveal, the upset threshold
  (`refs.u`), and in each `pvpRaid` reveal the counted floor (`refs.countedMin`). The verifier
  requires `refs.u` to equal the threshold of the entry's era and checks the counted flag against
  `refs.countedMin`. Entries without these fields verify as before.
- `resolveRaid` (`web/js/pvprules.js`) takes an optional `{ rule, countedFlat }` and returns
  `floor`; `countedMin` takes an optional flat floor. `web/js/data.js` adds
  `PVP_COUNTED_FLAT_BASE`.
- Hunt engine: Squire farm order (CRY-718). When the player opts in, the Squire can staff
  mercenaries by farm rate instead of rarity; the default order is unchanged. The replay reads the
  recorded `squireFarm`.
- Lottery: the pot is the sum of what each ticket was sold for (`potOf`, `web/js/lottery.js`).
- The on-chain program is unchanged from v0.1.4.

### Added

- Recruit Grant rules (`web/js/grant.js`) and their verifier check (`checkGrant`): the program is
  not enabled on mainnet.

### Fixed

- A list of account ids masked to `hidden` (for example `refs.rows` and `refs.pool` of a
  `pvpReroll` reveal) shows its mask: the row is `hidden`, not a forged row.
- A chain run stopped by another row marked redacted with no mask answers `why: chain/mask` with
  `at`, instead of `why: chain`.
- Raids are replayed with the Field Luck rule of their era (`FIELD_LUCK_RULES`, `luckRulesAt`).
- A Hero Box charge from before 2026-11-14 07:28:40 UTC with no `refs.price` is held to the
  catalog price of its balance era.
- A raid stamped with a balance version from before the 2026-11-19 reward factor settles its
  counted floor at factor 1.

Release notes: [docs/releases/v0.1.6.1.md](docs/releases/v0.1.6.1.md).

## [0.1.6] - 2026-11-25

### Changed

- The Squire act carries a US$ reference (`refs.usd`). The verifier checks it against the
  published daily price record (hash, average price, age of at most 2 days, no newer clean record
  in force) and recomputes the Squire price from it, with the page promotion price when the act
  names one.
- Requirements are now Node.js 20.19+ or 22+. A new root `package.json` with
  `{ "type": "module" }` loads every `.js` file as an ES module. There are still no dependencies.
- The on-chain program is unchanged from v0.1.4.

### Added

- Page promotion price module (`web/js/pagepromo.js`), imported by the verifier.
- Every run prints `replayed X of N draw entries (Y signature only, Z other rules)` before its
  verdict, and `--json` carries the same counts in `replay`.

### Fixed

- A hunt or away reveal from 2026-11-14 00:00 UTC on must publish `refs.engine` (report 4).
- The summon act's `n` must be a safe integer equal to the reveal's `n` (report 5).
- The Joust win is capped by the current entry fee minus the pool share; the older fixed cap
  applies only to entries charged before the price change (report 6).
- Summon and Joust reveals whose paid act is not in a partial download are reported as `wait`
  instead of replayed without it.
- A passing run with draw entries and no replayed draw prints `NOT VERIFIED`, and exits with
  code 3 instead of 0 (R1).
- The export tool normalizes allowlist paths before its deny and exclude checks (R2) and denies
  the anti-cheat tools (R3). The exported files are unchanged by these fixes.
- The README examples take the public audit id, and the README documents that the Merkle step
  needs `--acct` (R1, R6).

Release notes: [docs/releases/v0.1.6.md](docs/releases/v0.1.6.md).

## [0.1.5] - 2026-11-25

### Changed

- Game rules follow the live game: withdrawal minimum; referral, invite and free spin
  thresholds; Battle Pass gates on the second and third Dungeon and voyage slot and on the daily
  raid limit; a new mint tier for new mercenaries; mercenaries on the Farm; ranged mercenaries
  and duel posts in the hunt; Squire sends in the hunt mission; achievement ladders gated on the
  first spend; banned realms out of prize draws; PvP Protect lock after the PvP opening; random
  world boss room codes.
- The public view masks account ids embedded in public strings, and the verifier reports
  redacted or shortened rows as hidden instead of verifying them.
- The on-chain program is unchanged from v0.1.4.

### Added

- PvP Ark rule module (`web/js/pvpark.js`) and market rules (`web/js/marketrules.js`), imported
  by the verifier.
- The verifier replays a Duel from its published fight log; a Duel with no readable log is
  `SIG`, never `PASS`.

### Fixed

- The anchor cache is keyed by the whole proof, not the epoch only, so a second proof of the same
  hour never reuses the on-chain check of the first one.
- A draw rebind is accepted only from the single speed-up of the same send, at most one per
  send, and a rebind on a masked row never supports a `PASS`.
- Audit reads retry on HTTP 503 with `Retry-After`.

Release notes: [docs/releases/v0.1.5.md](docs/releases/v0.1.5.md).

## [0.1.4] - 2026-11-23

### Changed

- The on-chain program tree is the one deployed on Solana mainnet-beta on 2026-11-20: the
  mainnet program id `Cyz7fwhJomMxGtNtj752YcuoSvKASRaYTzrxhHu31FaC` in `declare_id!` and
  `Anchor.toml`, and the filled `security.txt` (contact, source code, release, revision, audit
  status). Its verifiable build reproduces the on-chain executable hash. The program logic and
  the IDL are unchanged from v0.1.3.
- Game rules follow the live game: token prices and token rewards scaled by
  `BALANCE.price.factor` and `BALANCE.reward.factor`, withdrawal limits, Battle Pass seasons and
  prices, daily tasks and chest, horses, the Squire bench and rest rule, fusion and invite rules.
- README: deployed program table (program id, executable hash, binary SHA-256, upgrade
  authority model), audit scope of the program, reproduction steps and the mainnet verifier
  command. SECURITY.md names the deployed program ids.

### Added

- Rule modules of the Duel (`web/js/duelsim.js`) and of the Dungeon Descent training mode
  (`web/js/descentsim.js`).
- The verifier reports `SIG` for a draw checked by its drand signature only (a kind without a
  replay rule, or whose public record cannot be read), and a pass with such draws says so.

### Fixed

- The verifier replays entries recorded before the price and reward factors with the rules of
  their time (boxes, Duel wins, price checks), and replays the Vigil prize.

Release notes: [docs/releases/v0.1.4.md](docs/releases/v0.1.4.md).

## [0.1.3] - 2026-11-19

### Changed

- `spl-token-2022-interface` 4.0.0 in the on-chain program (still on the Solana 3.x crates that
  Anchor 1.2.2 uses). The instruction interface (IDL) is unchanged.
- Test dependencies: `ed25519-dalek` 3, `rand` 0.10, `solana-clock` 4 and `solana-instruction` 4.
- CI: `actions/checkout` 7.0.1, pinned by commit SHA.

### Security

- The three advisories reported for `curve25519-dalek` 3.2.0, `ed25519-dalek` 1.0.1 and `rand`
  0.7.3 reach only the LiteSVM test harness (`litesvm` 0.18.2, a dev-dependency) and are not
  linked into the program. They will clear when a `litesvm` release drops them.

Release notes: [docs/releases/v0.1.3.md](docs/releases/v0.1.3.md).

## [0.1.2] - 2026-11-19

### Fixed

- The verifier refuses an epoch proof whose leaf belongs to another account, in the command line
  tool and in the browser check.
- A drawn reveal that carries no `draw` field now fails instead of skipping the rule replay.
- The verifier no longer reports a false failure on an active account whose newest entries land
  while it downloads the days.
- The hunt client keeps each duel area bound to the right unit when a mercenary is replaced in the
  same post, so a resumed hunt matches a live one.

Release notes: [docs/releases/v0.1.2.md](docs/releases/v0.1.2.md).

## [0.1.1] - 2026-11-19

### Added

- `core-manifest.json` records `rules`, the commit the release was exported from, the same value
  the game server stamps on every ledger entry. The verifier uses it as the commit of the code it
  runs, so draws recorded under the release's rules are replayed in this repository.
- `--json` output of the verifier has a `reasons` array that says why a pass is not final.

### Fixed

- The verifier no longer tells you to `git checkout` a commit that does not exist in this
  repository; it names the release to run, or `--rules-ref any`.
- A pass that is not final names its real reason: entries under other rules are no longer
  reported as "anchors pending or not read on chain".
- The repository guard accepts the header line Cargo writes into `Cargo.lock`, so dependency
  updates are no longer blocked, and the guard no longer flags its own source.

Release notes: [docs/releases/v0.1.1.md](docs/releases/v0.1.1.md).

## [0.1.0] - 2026-11-19

### Added

- drand quicknet beacon verification (BLS12-381) and the derivation of draw uniforms.
- Hash-chained public ledger, hourly Merkle epochs and the per-entry verifier.
- Command line ledger verifier (`tools/verify/verify.mjs`).
- Deterministic hunt engine, hunt hour replay and golden replay tests.
- Game rule modules and the tables they read.
- Solana program `cot_core` (Anchor), its IDL and the verifiable build script.
- Repository guard for commits, pushes and CI.
- Documentation: README with diagrams, security policy, contributing guide, code of conduct,
  issue and pull request templates.

Release notes: [docs/releases/v0.1.0.md](docs/releases/v0.1.0.md).

[Unreleased]: https://github.com/Crypto-of-Thrones/core/compare/v0.1.4...HEAD
[0.1.4]: https://github.com/Crypto-of-Thrones/core/releases/tag/v0.1.4
[0.1.3]: https://github.com/Crypto-of-Thrones/core/releases/tag/v0.1.3
[0.1.2]: https://github.com/Crypto-of-Thrones/core/releases/tag/v0.1.2
[0.1.1]: https://github.com/Crypto-of-Thrones/core/releases/tag/v0.1.1
[0.1.0]: https://github.com/Crypto-of-Thrones/core/releases/tag/v0.1.0
