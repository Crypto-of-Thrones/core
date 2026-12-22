# Security policy

## Reporting a vulnerability

Please report vulnerabilities privately, by e-mail to **security@cot.gg** with the subject
`security`. Do not open a public issue, pull request or discussion for a vulnerability before it
is fixed.

Include, as far as you can:

- the affected file, function and commit (or release tag);
- the steps to reproduce, or a proof of concept;
- the impact you expect (for example a draw that can be predicted, a ledger entry that verifies
  while it should not, or a program instruction that moves funds it should not);
- whether the issue is already public or known to others.

## Report rules

These follow sections 3 and 7 of the security policy at https://cot.gg/security:

- One researcher is one person with one payout wallet. Accounts that share a payout wallet count as one
  researcher: one reward per bug and one shared report limit.
- At most 3 reports per researcher in 24 hours. Extra reports are closed without review.
- A reward needs a reproducible proof of concept run on localnet or a local fork, with evidence (the commit
  tested, the transaction signature or the ledger seq). Reports without a working PoC, including reports from
  automated tools or models, are closed without reply.
- Repeated invalid or automated reports lead to a ban from the program.
- For duplicates, only the first complete report with a working PoC counts.
- The classes listed as not eligible in section 3 of the policy are closed without reply.

## Response times

| Step | Target |
|---|---|
| Acknowledgement of your report | within 24 hours for critical reports, within 72 hours for all others |
| First assessment (valid or not, severity) | within 3 days for critical reports, within 7 days for all others |
| Status updates until the fix ships | at least every 14 days |
| Reward payment | within 14 days after the fix is confirmed and the payout check is complete |

These are the same times as the security policy at https://cot.gg/security, which also holds the reward table.

We tell you when the fix is released and, with your permission, credit you in the release notes.

## Scope

In scope:

- the draw derivation and beacon verification (`web/js/drand.js`);
- the ledger hash chain, Merkle epochs and verifier (`web/js/net.js`, `web/js/ledgerverify.js`,
  `tools/verify/verify.mjs`);
- the deterministic engine and the rule modules under `web/js/`, and the hunt replay
  (`tools/replay-hunt.mjs`);
- the on-chain program under `programs/cot_core/` and its verifiable build script, deployed on
  Solana mainnet-beta as `Cyz7fwhJomMxGtNtj752YcuoSvKASRaYTzrxhHu31FaC` (and on devnet, for the
  public beta, as `9Ba34xzmNb9WP8YrhRi2brwnFJLdNsAZrQmgA6FRK5k4`).

Out of scope:

- the game servers, the website, the game client and its interface (report those to the same
  address, but they are not covered by this repository);
- third-party code in `web/vendor/` (report upstream; tell us if it affects the game);
- denial of service by volume, social engineering, physical attacks, and reports from automated
  scanners without a demonstrated impact.

The bounty target is the live build (play.cot.gg and its API) at the time of the report. This
repository is the reading reference and is updated after each batch of fixes; a finding that only
exists in an older published release of this repository and is already fixed in the live build is
out of scope.

## Safe harbor

We will not pursue or support legal action against you for security research that:

- is done in good faith to find and report a vulnerability in the scope above;
- avoids privacy violations, data destruction and service disruption, and uses only accounts you
  own or have permission to use;
- does not move, lock or withdraw funds that are not yours, and does not exploit an issue beyond
  what is needed to show it;
- gives us reasonable time to fix the issue before any public disclosure.

If in doubt about whether a test is acceptable, ask first at security@cot.gg.
