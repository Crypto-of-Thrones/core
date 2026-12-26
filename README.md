<p align="center">
  <img src=".github/assets/banner.png" alt="Crypto of Thrones core" width="100%">
</p>

<h1 align="center">Crypto of Thrones · core</h1>

<p align="center">
  <strong>Verifiable draws · Hash-chained ledger · Deterministic game rules</strong>
</p>

<p align="center">
  <a href="https://github.com/Crypto-of-Thrones/core/actions/workflows/guard.yml"><img src="https://github.com/Crypto-of-Thrones/core/actions/workflows/guard.yml/badge.svg" alt="guard"></a>
</p>

This repository holds the code that decides what a player of [Crypto of Thrones](https://cot.gg)
earns and spends: every random draw, every recorded action and every on-chain payment rule. It is
published so that anyone, player or auditor, can recompute the game's results on their own machine
and check them against the public record, without trusting the game servers.

## Contents

- [What this repository is](#what-this-repository-is)
- [What it is not](#what-it-is-not)
- [Quickstart](#quickstart)
- [How a draw is verifiable](#how-a-draw-is-verifiable)
- [The hash-chained ledger](#the-hash-chained-ledger)
- [The deterministic engine and replay](#the-deterministic-engine-and-replay)
- [The on-chain program and its verifiable build](#the-on-chain-program-and-its-verifiable-build)
- [Verification pipeline](#verification-pipeline)
- [Repository layout](#repository-layout)
- [Trust model](#trust-model)
- [Threat model](#threat-model)
- [Audit FAQ](#audit-faq)
- [Security reviews](#security-reviews)
- [Contributing and security](#contributing-and-security)
- [License](#license)
- [Official links](#official-links)

## What this repository is

- **The draw derivation.** How a public [drand](https://drand.love) beacon round becomes the
  uniform numbers of a draw, with the beacon's BLS signature checked locally.
- **The ledger verifier.** The hash chain of every account's public ledger, the hourly Merkle
  epochs anchored on Solana, and a checker that re-runs the rule of each recorded action.
- **The deterministic game rules.** The hunt engine and the rule modules (summons, fusion,
  training, boxes, lottery, raids, joust, world boss, expeditions, homestead and more), with the
  tables and percentages they read. The game server imports these same modules.
- **The on-chain program.** The Solana program (Anchor) that holds the game's token vaults, checks signed
  vouchers, splits fees and settles the ledger epochs, with a reproducible build script. In-game
  balances are kept by the server and recorded in the ledger, not by the program.

## What it is not

- It is not the game client, its art or its interface.
- It is not the game server, the signing service, the back office or any operational tooling.
- It is not an SDK or a library with a stable API. Module paths and exports follow the game.
- It does not contain keys, credentials, wallet setup or deployment procedures, and never will.
- It is not open source in the OSI sense. See [License](#license).

## Quickstart

Requirements: [Node.js](https://nodejs.org) 20.19+ or 22+. No `npm install` is needed: the code has
no dependencies besides the vendored, pinned BLS library in `web/vendor/noble-bls/`. The root
`package.json` only marks every `.js` file as an ES module.

```sh
git clone https://github.com/Crypto-of-Thrones/core.git
cd core

# 1. Run the hunt replay tests against the frozen golden hours
node tools/replay-hunt-test.mjs

# 2. Replay the math of one hunt hour (a ledger entry or its engine input, as JSON). This does
#    NOT authenticate the ledger (signatures, anchors, hash chain): step 3 does.
node tools/replay-hunt.mjs hour.json

# 3. Verify the whole public ledger of an account on mainnet (<audit-id>: the account's public
#    audit id, 32 characters of a-z and 2-7, as in the game's public audit links). Add
#    --acct ACCT (the account's own id) to check the Merkle step and the anchor: without it the
#    run ends NOT VERIFIED with exit code 3.
node tools/verify/verify.mjs <audit-id> --mainnet --base https://api.cot.gg \
  --rpc https://api.mainnet-beta.solana.com --program Cyz7fwhJomMxGtNtj752YcuoSvKASRaYTzrxhHu31FaC \
  --context

# 3b. The same, limited to the entries of the last day (a quicker check; a cut run is never final)
node tools/verify/verify.mjs <audit-id> --mainnet --base https://api.cot.gg --rpc https://api.mainnet-beta.solana.com --program Cyz7fwhJomMxGtNtj752YcuoSvKASRaYTzrxhHu31FaC --days 1
```

`verify.mjs` downloads the account's public ledger, checks the hash chain, the Merkle proof of
every entry (only with `--acct`: without it the `merkle` step is reported as `skip`, and with it
the anchor step is skipped too), the anchoring transaction on Solana, every drand beacon, and
re-runs the rule of each entry. It checks every entry to the end, prints one line per entry and a
summary, and then exits with code 1 if any check failed (0 when everything passed, 2 on a usage
error or when the ledger cannot be read, 3 when every check passed but some part of the proof did
not run: no draw replayed, an anchor not read on chain, no anchor on chain yet, or, with
`--mainnet`, the public record of a collective prize not read, a hidden entry that moves value, or
any hidden entry when the ledger was not read from the official game API, see below).

A large account takes minutes, not seconds. The time depends mostly on how fast the game API and your
RPC answer. While it runs, `verify.mjs` prints on stderr, every 10 seconds, the step it is in and how
many entries are done; stdout holds only the result. A request with no answer within 60 seconds fails
with an error that names the server: the run then ends with that error, or the entry it was for is
reported without a `PASS` (`FAIL`, `WAIT` or `SIG`). Run it again.

Useful flags:

| Flag | Meaning |
|---|---|
| `--base URL` | The game server that serves the public ledger (`https://api.cot.gg` on mainnet; the beta and devnet servers are for the team only) |
| `--rpc URL` | Any Solana JSON-RPC endpoint; the anchors are read on chain through it |
| `--mainnet` | Mainnet rules: `--rpc` is required (and `--program` with the mainnet id, since this tree's build profile pins the devnet one), only `settle_epoch` anchors are accepted, and a hidden entry that moves value exits 3, as does any hidden entry when the ledger was not read from `https://api.cot.gg` (a `--file`, or another `--base`) (every anchor must be read on chain in every mode, see below) |
| `--acct ACCT` | The account's own id (40 hex characters), needed for the Merkle step and so for the anchor step; the public proof leaves it out, so a run without it exits 3 |
| `--file entries.json` | Verify a saved copy of the ledger instead of downloading it |
| `--from YYYY-MM-DD`, `--days N` | Limit the time window |
| `--known SEQ:HASH` | Pin an entry you saved earlier; a rewritten history then fails |
| `--program ID` | The program id whose ledger head anchors the epochs |
| `--anchor-key PUBKEY[,PUBKEY...]` | The key that must sign the anchoring transactions. When the key that settles the hours was replaced, give the old key and the new one together, separated by a comma with no spaces: an hour signed by either passes, and one signed by a key outside the list fails and names the key seen. An empty, malformed or repeated key is an error (exit 2). A Memo anchor (devnet beta) always needs one: anyone can send a Memo with the right text, so without the game's anchoring key a Memo anchor reads `unchecked` and the run exits 3. A game build passes its own key by itself (the build profile's `MEMO_ANCHOR_KEY`); this repository's profile leaves it out, so give the key here |
| `--bridge-from TOKEN_ACCOUNT` | Pin the token account a bridge withdrawal (`refs.bridge`) must be paid from. Without it, a payout that matches the withdrawal (net, wallet, memo, game mint, one sender) only shows that someone paid it, not that the game did: the row stays `WAIT` (why `bridgePin`) and the run is never final. Closing a bridge withdrawal for good needs a run pinned by the team to the game's payout account; this repository does not publish that account |
| `--context` | Read the public record a collective prize replays from (the Lottery day, the World Boss event, the Vigil fight), as the Statement does; required by `--mainnet` for those prizes |
| `--rules-ref COMMIT` | The commit of the rule code you are running (see below) |
| `--json` | Machine-readable output |

Each draw entry names the commit of the rule code that produced it (its `rules` field). That
commit belongs to the game's source repository, which this repository does not share: its history
starts fresh at each export. So every release records the commit it was exported from in the
`rules` field of `core-manifest.json`, and the verifier uses that value as the commit of the code
you run (none when a file under `web/js/` no longer matches the SHA-256 the manifest lists). It
replays a draw only when the entry's commit and yours match; any other draw reports `rule=other`
and names its commit. To replay those draws, run the verifier from the release whose
`core-manifest.json` has that `rules` value, or pass `--rules-ref any` to replay every draw with
the code you have (a rule changed between the two commits then shows as a failed replay, not as
fraud by itself). `--rules-ref COMMIT` sets the commit of the code you run explicitly.

A run where every check passed but something is still open ends with `PASS, NOT FINAL` and the
reason: entries recorded under other rules (their replay was not run), anchors still pending or
not read on chain, entries still waiting for a step, or a run limited by `--from` or `--days`
that did not reach seq 1 (the checks that a reward is paid only once cannot see the entries
before the window). With `--json` the same reasons are in the `reasons` array (`code` `rules`
with the `commits`, `anchors` with `pending` and `unchecked`, `wait`, `bridgePin` for a bridge
withdrawal whose payout source was not pinned with `--bridge-from`, or `window`). A `PASS, NOT FINAL` run exits with code 0 only when none of the `NOT VERIFIED` rules
below applies; each of them prints its own `NOT VERIFIED` line and exits with code 3, never 0.

- **No draw replayed.** When the account has draws and none of them was replayed (all recorded
  under other rules, or checked by signature only), no outcome was verified: the run prints a
  `NOT VERIFIED: 0 of N draw entries replayed` line (`noReplay` in `--json`). Each server deploy
  records its own commit, so a release often matches none of them: re-run with the release named
  in that line, or with `--rules-ref any`.
- **An anchor not read on chain.** Every anchor is mandatory, in every mode (mainnet, devnet beta)
  and for `--file` too. A run in which every check passed but the anchor step of some entry did not
  run (`skip` or `unchecked`: no `--acct`, no `--rpc`, a proof route that serves only the leaf hash,
  or a Merkle step that reads `unbound`, see below) prints a
  `NOT VERIFIED: K of N entries had no anchor read on chain` line (`anchorSkip` in `--json`).
- **No anchor on chain yet.** A run in which no anchor at all was read on chain, because every
  entry's hour is still inside its anchoring window (`pending`), authenticates nothing and prints a
  `NOT VERIFIED: none of the N entries has its anchor on chain yet` line (`anchorSkip` in `--json`).
  A brand new account therefore reads `NOT VERIFIED` for its first 2 hours or so, until its first
  hour is anchored: run again after that. A `pending` anchor stays a not-final pass (exit 0) only
  while at least one other anchor of the same run was read on chain. With `--mainnet`, when the
  ledger was not read from the official game API (a `--file` run, or a `--base` other than
  `https://api.cot.gg`), any `pending` entry prints a `NOT VERIFIED: K of N entries are not
  anchored yet` line (`anchorSkip` in `--json`) and exits 3: run again after the hour is anchored.
- **A collective prize record not read** (with `--mainnet`). A Lottery, World Boss or Vigil prize
  whose public record was not read (no `--context`) or not served has no replayed outcome: the run
  prints a `NOT VERIFIED: K prizes with the public record not read` line (`recordSkip` in
  `--json`). Pass `--context` to read those records. The World Boss record is served to the public
  with public ids in place of the account ids its seal covers, so a run with `--context` checks the
  event's seeds but cannot replay the prize: it says so on its own `NOT VERIFIED` line, and the
  account replays the prize in its Statement.
- **A hidden entry** (with `--mainnet`). A `HIDDEN` row is taken with the hash it is served with,
  because its masked or withheld data cannot be hashed again, so nothing served for it is bound:
  not its data, not its value change, not even its kind. Which hidden entries count depends on
  where the ledger came from:
  - **Read from the official game API** (`--base https://api.cot.gg`, exactly, and no `--file`).
    What the official API serves is the game server's own word, and a server that lies is out of
    scope of this tool (bounty policy, section 3). A `HIDDEN` row whose masked data still shows a
    value change (a masked or nonzero `delta`, a withdrawal for one) is a payment the
    public view does not let the run check: it prints a `NOT VERIFIED: K hidden entries move value`
    line (`hiddenValue` in `--json`). A `HIDDEN` row that moves nothing (a wallet swap, a social
    link) gets the `WARNING` line and the exit code is not changed.
  - **Read from anywhere else**: a mirror (any other `--base`) or a `--file` someone handed you. A
    third party could keep a withdrawal's real hash, so the chain, the leaf and the anchor still
    match, and serve it as a row that moves nothing, or as a wallet swap. Every `HIDDEN` row then
    counts: the run prints a
    `NOT VERIFIED: K hidden entries the public view does not let this run check` line, which says
    the ledger was not read from the official game API (`hiddenValue` in `--json`).

  The account checks its hidden entries in the game's Statement. Without `--mainnet` the run
  prints a `WARNING` line and the exit code is not changed.

The public proof route (`GET /api/ledger/proof/<audit-id>/<seq>`) serves the leaf's `seqFrom`,
`seqTo`, `headHash` and `hash`, but never the account id (`acct`), the one leaf field a wallet
guess could be tested against. So a run with `--acct` checks the Merkle step and the anchor from
outside the game. A run without `--acct` still checks the chain, the drand beacons and the rule
replays, and reports them, but ends with the anchor line above and exit code 3; the account owner
checks the Merkle step and the anchor in the game's Statement. When a redacted entry lies between
an entry and its leaf head, the leaf proves the head but not that entry: its Merkle step reads
`unbound` (not a failure, never `ok`), its anchor is not read, and the run exits with code 3
through the anchor rule.

The realm's own log (the Fight Hour commits) has its public proof route too:
`GET /api/ledger/realm/proof/<seq>` answers the Merkle inclusion proof of realm log entry `seq` in
its epoch, the same proof an account entry gets, so it is checked against the anchored root with
`checkProof` in `web/js/ledgerverify.js`.

From epoch 498735 (2026-11-23 15:00 UTC) the anchor step also checks when the `settle_epoch`
transaction landed: its `blockTime` must be no later than the anchoring window (`anchorDue`, the
epoch's close plus 2 hours) plus a 10 minute slack. A later anchor reads `bad` (an hour rebuilt
long after it closed must not pass), and a transaction with no `blockTime` reads `fail` (read it
again through another RPC). Memo anchors and older epochs are not held to this rule: the launch
backfill anchored epochs up to 498734 late. Two later mainnet anchors, epochs 498959 and 499273,
landed past the deadline after an operational delay. `KNOWN_LATE_ANCHORS` in
`web/js/ledgerverify.js` lists their exact records: they read `UNCHECKED` and `NOT VERIFIED`
(exit 3), never `ok`.

Read the `replayed X of N draw entries (Y signature only, Z other rules)` line that every run prints
before its verdict (`replay` in `--json`, with `replayed`, `total`, `signatureOnly` and
`otherRules`). N counts ledger entries that carry a draw, so a paid act and its reveal are 2
entries. Exit code 0 only says that every check that ran passed: a run that replayed 1 of
50 draw entries also exits 0. Only the X replayed entries had their outcome recomputed; the others were
checked by their drand signature or left for the release of their rules. A `SIG` entry whose row
says `rule=ok` counts once, as replayed: its outcome was recomputed, but the ledger cannot prove a
part of it (its row names the cause when the record can tell), so the run stays `NOT FINAL`.

### What a run proves

A `PASS` row means the entry is in the account's hash chain, in an anchored epoch, and that a rule
of this repository re-ran it: a drand draw replayed to the same outcome, a fixed reward table, the
catalog price of a paid action, or the queue join that paid a match. One kind of `PASS` re-runs
nothing: an entry of a kind that moves no value at all (equipping owned gear, wearing a cosmetic,
an invite or social record, the account's opening entry) passes when it has no balance change and
only the fields its kind is written with. Its row says `rule=none` and `(no value moved)`, and the
summary counts these entries on a `NOTE:` line, apart from the replayed ones.

Every other entry that no rule here re-runs yet (a hunt send, a drop, a quest reward, an invite
commission, a dungeon or voyage collect, a beta grant, a lottery ticket, a trial grant, a US$
return conversion, and more) is covered only by its hash chain, and by its anchor when the run
read it on chain (a run that read no anchor exits 3, `NOT VERIFIED`). It reports `SIG` with
`(no rule)`, and the run ends `PASS, NOT FINAL` with the `norule` reason. Many accounts therefore
do not reach a final `PASS` today. That is the honest state of the verifier, not a regression: an
entry is called fully proven only when a rule re-ran it, and each new rule turns its kind's rows
into `PASS` without any change to the ledger. An entry with no draw that a rule could check only in
part (its row names the cause when the record can tell) counts under `norule` too, never as a draw. When
`SIG` entries, with a rule or without one, credit tokens that this run could not fully prove, the
`credits` reason says how many do, the total and the largest one. The amount is what each entry adds
to a balance: what it takes from another balance is not deducted, so a move between two balances of
the account counts in full.

The amount of a meal is not checked: a meal, a level up or another entry that sets the energy of a
mercenary explains any rise in it between two parts of a hunt, whatever its size.

The cap of 15 living MINT200 mercenaries per account is not checked: the server refuses the 16th, and
the verifier checks the price, the sale dates, the farm, the farm limit and the draws of every MINT200,
but it does not count how many an account holds. The ledger does not record when an on-chain MINT200
order was paid. One confirmed up to 30 minutes after the sale ended reports `PASS` without proof of that
time, and a later one reports `SIG`.

The mint tier of a mercenary bought on the Market is read from the purchase in the account's own ledger.
Where the public view hides that purchase the tier is not checked, and the tier of a Joust rival is taken
as the entry records it, since it is in another account's ledger.

The 30-day life of a worker is checked in the Quarry and the Lumber mill only, from the entry that gave
the worker. The verifier does not check whether a worker on the Farm was still alive: the game server
does. Where the public view hides part of that history, the post of a worker is not checked.

To build the on-chain program reproducibly (needs Docker and Rust):

```sh
cd programs && bash scripts/verifiable-build.sh
```

## How a draw is verifiable

Every random outcome in the game (a summon, a box, a training roll, a lottery, a raid, a hunt
drop) comes from a public randomness beacon that nobody, including the game, can predict or
change: the drand **quicknet** chain of the League of Entropy (`web/js/drand.js`).

1. **Commit before the randomness exists.** When a player acts, the server records an `act` entry
   in the player's ledger that charges the action and names a drand round a few seconds in the
   future (`roundAt` and `drawRound` in `drand.js`; quicknet publishes one round every 3 seconds).
   Scheduled draws, such as the daily lottery, pin their round from the draw time in the same way.
2. **Wait for the beacon.** The round is published by drand as `{ round, randomness, signature }`.
3. **Check the beacon.** The signature is a BLS12-381 short signature (scheme
   `bls-unchained-g1-rfc9380`) over `SHA-256(round as 8 big-endian bytes)`, verified against the
   quicknet public key pinned in `QUICKNET`. The randomness must equal `SHA-256(signature)`.
4. **Derive the uniforms.** For draw id `id` in context `kind`, block `b` of the seed is
   `HMAC-SHA256(key = randomness, message = JSON ["cot-draw/v1", kind, id, b])`. Each 32-byte block
   gives eight uniforms in `[0, 1)`, one per 4 bytes read as a big-endian `uint32 / 2^32`.
5. **Apply the rule.** The action's own pure rule function (for example `summonBatch` or
   `rollTraining`) turns the uniforms into the outcome. The verifier runs the same function and
   compares the result with what the ledger recorded.

```mermaid
sequenceDiagram
    autonumber
    participant P as Player
    participant S as Game server
    participant L as Public ledger
    participant D as drand quicknet
    participant V as Verifier (this repo)
    P->>S: action (summon, box, lottery ticket...)
    S->>L: "act" entry: charge and future round R
    D-->>S: round R published: randomness, BLS signature
    S->>L: "reveal" entry: outcome, beacon proof
    V->>L: download entries
    V->>D: fetch round R (any relay)
    V->>V: verify BLS signature and randomness = SHA-256(signature)
    V->>V: uniforms = HMAC-SHA256(randomness, ["cot-draw/v1", kind, id, block])
    V->>V: re-run the rule function and compare with the recorded outcome
```

Because the round is named before it exists and the derivation is public, the server cannot
choose a favorable outcome (within the backdating limit the Audit FAQ describes). Because the rule function is public, it cannot apply a different rule.

## The hash-chained ledger

Each account has an append-only public ledger. Every entry `{ seq, ts, kind, data, prev, hash }`
is bound to the one before it (`web/js/net.js`):

```
hash = SHA-256(prev + "\n" + seq + "\n" + ts + "\n" + kind + "\n" + data)
```

The first entry links to a genesis value of 64 zeros. Changing, removing or reordering any entry
breaks every hash after it.

Every hour the server closes an **epoch**: each account's range of entries becomes a leaf
(`COT-LEDGER-LEAF-v1`, account, first and last seq, head hash), the leaves form a Merkle tree
(domain-separated: `0x00` prefix for leaves, `0x01` for nodes), and the epoch hash chains the root
to the previous epoch (`COT-LEDGER-EPOCH-v1`). The epoch is then anchored on Solana: on mainnet
through the program's `settle_epoch` instruction. The devnet beta anchored through a Memo
transaction until epoch 498515 and through `settle_epoch` from epoch 498516 on.
When a chain moves from Memo anchors to `settle_epoch` anchors, its first settled epoch starts a
new segment at the genesis value, because the program's first `settle_epoch` must chain to
genesis. The last hash of the earlier segment stays committed: a realm entry of kind
`ledgerSegment` (fields `epoch`, `prevEpoch`, `prevHash`) records it inside a leaf of the new
segment. The devnet beta has one such restart, at epoch 498516.
`web/js/ledgerverify.js` checks the leaf, the Merkle path, the epoch hash and the anchoring
transaction.

```mermaid
flowchart LR
    G["genesis<br/>000...000"] --> E1["entry 1<br/>hash 1"]
    E1 --> E2["entry 2<br/>hash 2"]
    E2 --> E3["..."]
    E3 --> EN["entry n<br/>head hash"]
    EN --> LF["epoch leaf<br/>account, seq range, head"]
    LF --> MR["Merkle root<br/>of all accounts"]
    MR --> EH["epoch hash<br/>chained to previous epoch"]
    EH --> SOL[("Solana<br/>settle_epoch")]
```

## The deterministic engine and replay

The hunt (the game's main income) runs through a deterministic engine, `web/js/huntengine.js`.
Given the same input it always produces the same result, with no clock, no randomness of its own
and no network. The server pays every hunt hour through `runLeg`, run on the leg inputs it builds
for that hour, and those inputs are published inside the hunt entry of the ledger. `checkHour` is
the audit replay: it runs the same `runLeg` on the published inputs and compares the result with
what was recorded.

- `tools/replay-hunt.mjs` takes one hunt entry (or its engine input) and recomputes the hour: the
  entry hash, the spread drawn from the beacon, the map drops rolled again from their uniforms, and
  the engine result. It also prints the SHA-256 of the engine input, which anyone can compare with
  the published one. `--mainnet` (the default of a mainnet build) also holds the hour to the mainnet
  rule: paid at the fixed factor, each leg recording its farm table and, with a castle, its bonus.
  Exit code 0 when the whole hour replayed, 1 when a check failed, 2 on a usage error, and 3 when
  nothing failed but a check did not run: a spread with no draw and no fixed factor, map drops with
  no rolls or no draw to roll them, or a Fight Hour window (held to the realm log, which this tool
  does not read; `verify.mjs` and the Statement check it). The last line then reads
  `ENGINE OK (... not checked): not a full replay (exit code 3)`.
  The tool only replays the hunt math. It does NOT authenticate the ledger: it checks no server
  signature, no Solana anchor and no hash chain between entries, so its `OK: hunt math replayed`
  line and exit code 0 say nothing about whether the entry is the one the game recorded. Run
  `tools/verify/verify.mjs` (with `--mainnet` on mainnet) for that.
- `tools/replay-hunt-test.mjs` replays frozen golden hours (`tools/fixtures/replay-hunt-golden.json`)
  and checks that the engine's import closure stays inside `web/js/` and holds no secret.

## The on-chain program and its verifiable build

`programs/cot_core/` is the Solana program, written with [Anchor](https://www.anchor-lang.com).
It keeps the token vaults and, for each wallet, an account with its nonces, order number and daily
limits (`PlayerState`, no balance), spends and pays with fee splits checked in integer math,
accepts claims only with a voucher signed by the game's signer and a unique nonce, and settles the
hourly ledger epochs (`settle_epoch`). `programs/cot_core/idl/cot_core.json` is its interface;
its `address` fields carry the mainnet program id below (the export writes it there, since a build
with default features names that id in `declare_id!`).

The `Config` counter `total_claim_tax` is the lot fee of each claim (the batch claim tax), which
stays in the reward vault; the name is kept from the first version of the program.

The `kind` and `profile` of a `spend`, and the `kind` of a `pay_sol`, are chosen by whoever signs the
transaction. The program accepts any `kind` and any active `profile`, which only selects how the paid
amount is split, and copies them into the `Spent` and `SolPaid` events. They do not prove which game
action was paid. The game server credits a `Spent` event only when its five fields `player`,
`order_seq`, `amount`, `kind` and `profile` all equal those of the order the server created.

### Deployed program

| | |
|---|---|
| Cluster | Solana mainnet-beta (live since 2026-11-20) |
| Program id | `Cyz7fwhJomMxGtNtj752YcuoSvKASRaYTzrxhHu31FaC` |
| Framework | Anchor 1.2.2, Solana 3.1.10 toolchain (`programs/Anchor.toml`) |
| Executable hash (`solana-verify get-program-hash`) | `fb46733724b8c0a600bf5726c114a80e5ee1b81742b565798bd89fd522e2d231` (build of core v0.1.22, SBPF v3) |
| SHA-256 of the deployed `cot_core.so` (683,856 bytes) | `0516586d48a22b91edf7eb93912c6cf6e7632892749691605eb77243d0d43bf8` |
| Upgrade authority | a Squads multisig vault (2 of 3 signers, 48 hour time lock); read it on chain with `solana program show <program id>` |
| Devnet beta program | `9Ba34xzmNb9WP8YrhRi2brwnFJLdNsAZrQmgA6FRK5k4` (built with the cargo feature `devnet`) |

**The program source in `programs/` is the one on mainnet**, since the upgrade signed through the
multisig on 2026-12-25 at 19:17 UTC, in slot 485910858 (`solana program show <program id>` prints it
as "Last Deployed In Slot"). Before it mainnet ran the build of core v0.1.16, executable hash
`a6052efd769d1663a478ee60bbd6bb9b8b9abca6c28cc2f5e67c185ffebd0653`. [CHANGELOG.md](CHANGELOG.md)
lists what changed.

### Audit scope of the program

Everything under `programs/cot_core/`: about 5,100 lines of Rust in `src/`, the instruction
interface in `idl/cot_core.json`, and the tests in `tests/` (LiteSVM integration tests, a
compute budget test and a program upgrade test, all on a VM with the mainnet feature set).

- Instructions: `initialize`, `accept_admin`, `update_config`, `set_settle_caps`, `pause`,
  `unpause`, `fund_vault`, `init_player`, `spend`, `pay_sol`, `claim_with_voucher`,
  `cancel_nonce`, `init_ledger_head`, `settle_epoch`, `reanchor_ledger_head`, `open_sol_auction`,
  `bid_sol`, `settle_sol`, `expire_sol_auction`, `cancel_sol_auction`.
- Accounts: `Config`, `PlayerState`, `LedgerHead`, `SolAuctionHouse`, `SolAuction`, plus the
  program-derived token vaults.
- Points worth the closest look: the ed25519 voucher check and nonce replay protection
  (`voucher.rs`, `instructions/claim.rs`, `instructions/cancel.rs`), the fee split and integer
  math (`math.rs`, `instructions/spend.rs`), the token transfers (`token_ops.rs`, Token and
  Token-2022), the settlement window and its per-hour caps (`instructions/settle.rs`), the
  admin and pause paths (`instructions/admin.rs`), and the SOL auctions
  (`instructions/sol_auction.rs`: escrow, deadlines, penalty, pause; see
  `docs/security/sol-auction-pause.md`).

### Reproduce the deployed binary

`programs/scripts/verifiable-build.sh` builds the program with
[solana-verify](https://github.com/solana-foundation/solana-verifiable-build) 0.5.2 inside the
official Docker image pinned by digest, so the same tree always gives the same program hash.
Needs Docker and Rust.

The program is built for SBPF v3 (`--arch v3`), the only version mainnet still accepts for a new
deployment or upgrade (feature `B8JJXCy5amZyWG9r7EnUYLwzXSXTxG7GZ1qZ1qggo83g`). The image ships
platform-tools v1.52, which cannot build SBPF v3, so the script uses platform-tools v1.53 (same
Rust 1.89.0 and LLVM 20): it downloads the official `platform-tools-linux-x86_64.tar.bz2` of the
[v1.53 release](https://github.com/anza-xyz/platform-tools/releases/tag/v1.53), refuses it unless
its SHA-256 is `876b5c294a38d41d40bed4592911091e92cc3f399dd17a0f9cac87b1df9ab120`, and makes
`cargo-build-sbf` use that copy instead of downloading its own. If you run `solana-verify`
yourself instead of the script (`build`, `verify-from-repo`), pass the same arguments, and
`cargo-build-sbf` downloads the same asset. The commands below use v0.1.22, the release whose
program is deployed (`03b441b199ed44337bd6f945777d18c7fa27080c` is its commit):

```sh
solana-verify verify-from-repo --mount-path programs --library-name cot_core \
  --program-id Cyz7fwhJomMxGtNtj752YcuoSvKASRaYTzrxhHu31FaC \
  --commit-hash 03b441b199ed44337bd6f945777d18c7fa27080c \
  --arch v3 "--cargo-build-sbf-args=--tools-version v1.53" \
  https://github.com/Crypto-of-Thrones/core
```

After the result the tool offers to upload the verification data on-chain. Answer `n`: the check is already done, and uploading needs a funded key.

```sh
git clone --branch v0.1.22 https://github.com/Crypto-of-Thrones/core.git && cd core/programs
bash scripts/verifiable-build.sh          # mainnet build, default features
solana-verify get-program-hash -u https://api.mainnet-beta.solana.com \
  Cyz7fwhJomMxGtNtj752YcuoSvKASRaYTzrxhHu31FaC
```

Built on the release whose program is the one deployed (see "Deployed program"), the executable
hash the script prints must equal the on-chain one; a release whose program build is still
pending the upgrade gives that pending hash instead. Every token of the Rust
sources keeps the line and column it had in the tree the program was deployed from (only
comments were removed), so the file and line locations compiled into the binary are the same.

The program embeds a `security.txt` (`programs/cot_core/src/lib.rs`, read it with
`query-security-txt`). Its `source_release` is the tag of the release in this repository that holds the deployed program source. Its
`source_revision` is the commit of the game's own repository that holds the program source the
deployed binary was built from.
That history is not public, so the binding between this repository and the deployed program is
the reproduced hash above, not the commit id: the `source_revision` of the deployed program is a
commit of the game's repository, not of this one, and looking it up here finds nothing. The field changes only with a program upgrade,
signed through the multisig. The `auditors` field names the external auditor and the state of the audit when the deployed binary was built.
The deployed program and the source in `programs/` both name `v0.1.22` and read
`CertiK (audit in progress)`.

## Verification pipeline

Every entry goes through the same steps, reported in this order (`verifyEntry` in
`web/js/ledgerverify.js`). A step that does not apply to an entry is reported as `skip`; the
`merkle` step runs only when `--acct` is given, and is `skip` otherwise; the `anchor` step reads
the epoch the Merkle step proved, so it is `skip` too without `--acct`. Every entry is checked;
the run ends with a summary and exits with code 1 if any entry failed, or with code 3 when every
check passed but an anchor was not read on chain (see the `NOT VERIFIED` rules above).

```mermaid
flowchart TD
    A["Public ledger<br/>GET entries of an account"] --> B{"chain<br/>links and hashes"}
    B -- ok --> E{"beacon<br/>drand BLS signature"}
    E -- ok --> F{"bound<br/>round named before it existed"}
    F -- ok --> G{"rule<br/>same function, same outcome"}
    G -- ok --> C{"merkle<br/>leaf, path, epoch hash"}
    C -- ok --> D{"anchor<br/>epoch root on Solana"}
    D -- ok --> H(["entry verified"])
    B -- bad --> X(["entry failed"])
    E -- bad --> X
    F -- bad --> X
    G -- bad --> X
    C -- bad --> X
    D -- bad --> X
    H --> S(["next entry, then summary<br/>exit 1 if any entry failed"])
    X --> S
```

## Repository layout

```
.
├── web/js/                 game rules, draw derivation and ledger verifier (ES modules)
│   ├── drand.js            beacon rounds, BLS verification, uniforms
│   ├── net.js              ledger entry hash, chain check, Merkle root
│   ├── ledgerverify.js     per-entry verification: chain, beacon, bound, rule, Merkle, anchor
│   ├── huntengine.js       deterministic hunt engine (checkHour, replayHour)
│   ├── data.js, balance.js tables, prices, chances and fee split
│   └── ...                 one module per game system
├── web/vendor/noble-bls/   pinned third-party BLS12-381 (MIT), byte for byte
├── tools/
│   ├── verify/verify.mjs   command line ledger verifier
│   ├── replay-hunt.mjs     hunt hour replay
│   ├── replay-hunt-test.mjs, fixtures/
│   └── guard/              repository guard (hooks and CI)
├── programs/               Solana program (Anchor) and verifiable build script
├── core-manifest.json      SHA-256 of every file and of the whole tree
└── docs/releases/          release notes
```

Two modules are published as reduced versions of the game's own files. `web/js/buildprofile.js`
keeps only the constants the rules and the verifier read (network, program id, mode switches).
`web/js/launchplan.js` keeps only the feature-opening logic of the features whose opening changes
an exported rule (the daily task draw and the daily chest). Neither change alters a rule.

## Trust model

| You trust | Because |
|---|---|
| drand quicknet | A threshold network of independent organizations; any single member cannot bias a round |
| SHA-256, HMAC-SHA256, BLS12-381 | Standard primitives; the BLS code is vendored with its upstream hash |
| Solana | The epoch anchors and the program state are read from the chain through any RPC you choose |
| This repository | Only to the extent you read it; the verifier needs nothing else from us |

You do **not** need to trust the game server: it cannot rewrite history (hash chain and on-chain
anchors), cannot choose a draw (future round, public derivation) and cannot apply another rule
(public rule functions re-run by the verifier). What the verifier cannot see: actions that never
reach the ledger, and the game client's display. If the client shows something the ledger does
not hold, the ledger is what counts.

## Threat model

**In scope.** The verifier must catch a ledger copy that did not come from the official game API
(a file someone hands you, a third-party mirror or another `--base`); an entry forged or altered by
anyone other than the game server; a wrong draw replay; a Merkle proof or anchor a third party
could fake; and any wrong verdict on an entry the honest server writes (an honest entry refused,
or an entry passed that the server's rules would not allow). On mainnet the anchor is a
`settle_epoch` transaction that only the program's settler key can sign, so a third party cannot
anchor anything.

**Out of scope by design** (section 3 of the bug bounty policy). The game server or its operator
writing false records and anchoring them: a verifier cannot tell a dishonest signer from an honest
one. The backdate window of up to 3 h 25 min described in the Audit FAQ is one example. Another is a
second leaf of the same account in one hour: a proof shows only its own leaf, so two readers served
two histories cannot tell from one run each. A saved receipt (`--known`) that the other history
does not hold exposes it.

**Still in scope on the server side.** A player action that makes the honest server write a record
it should not is a game bug, covered by the game server part of the policy.

## Audit FAQ

**Which commit is live?** For the program, the one whose verifiable build gives the on-chain
executable hash (see [Deployed program](#deployed-program)); the release notes say which release
that is. For the game rules, each ledger entry names its rule commit, and the `rules` field of
`core-manifest.json` names the commit this tree was exported from. `core-manifest.json` also lists
the SHA-256 of every file and a `tree` hash of the whole set.

**Can the server pick a good round?** Only within a window of minutes. The `act` entry that
charges the player names a round, and the verifier (the `bound` step) checks that this round is
the one of the act's own time or of its job's end: never earlier than the first round the server
may bind at the entry's `ts`, and at most 60 seconds after the later of that `ts` and the job's
end. It also refuses an entry whose `ts` is more than 300 seconds before the entry it follows.
With the account id (`--acct`), the Merkle step also refuses an entry dated more than 10 minutes
before the hour whose epoch sealed it. A speed-up that moves a send's draw is held to the same
60-second window, and a Vigil prize to the round of its scheduled start. What the chain does not
prove is the `ts` inside that window: the hourly anchor fixes the order and content of the hour's
entries, not the moment each one was written, so a dishonest server could still date an entry back
within its anchored hour and bind a round it had already seen. The largest backdate a verified run
can accept is 3 h 25 min: the Merkle step refuses an entry dated more than 10 minutes before the
start of the hour that sealed it (`EPOCH_TS_SLACK_MS` in `web/js/ledgerverify.js`), and the hour's
root can be built until its anchor lands, which the CLI allows up to the hour, its 5-minute close,
the 2-hour anchoring window and a 10-minute late slack (`anchorLate` in `tools/verify/verify.mjs`,
for hours from 2026-11-23 15:00 UTC on); 10 + 60 + 5 + 120 + 10 minutes. Only the party that seals
and anchors the hour, the game server with its settler key, can use this window, so it is out of
scope under section 3 of the bug bounty policy. Closing that gap needs an on-chain commitment finer
than the hour; until then that part rests on the server's honesty.

**Why are there no comments in the code?** The modules are exported from the game's repository
with comments removed. Rust files keep every token on its original line and column, so the
locations compiled into the program do not move.

**Why does a modified module or a stub not change results?** The two reduced modules only drop
constants and features that no exported rule reads; the full test suite of the export runs on the
reduced tree.

**Some ledger entries come without data. Why?** A few entry kinds that name personal identifiers
(a wallet change, an old social link row) are published redacted. Their hash is still bound by
the next entry and by the epoch proof. A draw, a payment or a reward is never published without
its data, but in the public view a field that names another account or a wallet can be masked,
and a row with a masked field is a `HIDDEN` row: not verified by this tool (see "A hidden entry"
under [Quickstart](#quickstart)). With `--mainnet`, a hidden row that shows a
value change exits 3 when the ledger is read from the official game API, and every hidden row
exits 3 when it comes from a `--file` or another `--base`. The account verifies its hidden rows
in full in the game's Statement.

**I found a divergence. What now?** Open a "Draw divergence" or "Verification bug" issue with the
account, the entry `seq` and the verifier output. If it could be exploited, write to security@cot.gg
first (see [SECURITY.md](SECURITY.md)).

## Security reviews

- **CertiK smart contract audit**, in progress. The final report will be shared as CertiK's rules
  allow; see [docs/security/certik-preliminary.md](docs/security/certik-preliminary.md). A program
  change takes effect on mainnet only after an upgrade signed through the multisig, so check the
  deployed program hash above before relying on one.

## Contributing and security

- [CONTRIBUTING.md](CONTRIBUTING.md): how to report a verification divergence and propose a change.
- [SECURITY.md](SECURITY.md): private vulnerability reports, scope, response times and safe harbor.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md): Contributor Covenant 2.1.
- [CHANGELOG.md](CHANGELOG.md) and [release notes](docs/releases/).

## License

This repository is licensed under the **Business Source License 1.1** ([LICENSE](LICENSE)).

In plain words:

- **You may** read the code, audit it, compile it, run the tests, rebuild the program
  reproducibly, run the ledger verifier and the hunt replay, and publish your findings. Modified
  copies are fine for these purposes.
- **You may not** run this code, or a derivative of it, as part of a game, service or on-chain
  program offered to others.
- **On the Change Date** (2030-11-18), each version becomes available under the Apache License 2.0.

This is the "Additional Use Grant" of the license. The license text is authoritative; for other
uses, write to legal@cot.gg.

## Official links

- Website: [cot.gg](https://cot.gg)
- Wiki: [cot.gg/wiki](https://cot.gg/wiki)
- Security policy: [cot.gg/security](https://cot.gg/security)
- Contact: hi@cot.gg (vulnerability reports: security@cot.gg; player support: support@cot.gg;
  licensing: legal@cot.gg)
- drand quicknet: [docs.drand.love](https://docs.drand.love)
