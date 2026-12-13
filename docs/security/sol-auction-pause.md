# SOL auction and the program pause

The `cot_core` program has a pause switch (`Config.paused`). This note lists which SOL auction
instructions (`programs/cot_core/src/instructions/sol_auction.rs`) work while the program is
paused, and why. It repeats the documentation in that source file, whose comments are not part of
the published code.

| Instruction | While paused | Who signs |
|---|---|---|
| `open_sol_auction` | refused (`Paused`) | the auction settler |
| `bid_sol` | refused (`Paused`) | the bidder |
| `expire_sol_auction` | refused (`Paused`) | anyone |
| `settle_sol` | works | the winner |
| `cancel_sol_auction` | works | the settler or the admin |

## Why `settle_sol` works while paused

The winner has 24 hours after the end of an auction to pay (`SOL_AUCTION_CLAIM_SECS` =
`SECONDS_PER_DAY`). That window keeps running during a pause. When it lapses, `expire_sol_auction`
sends 10% of the winning bid (`SOL_AUCTION_FORFEIT_BPS`, 1000) to `Config.treasury_sol` and gives the rest back to the winner, and it works
again right after the unpause. If `settle_sol` were refused during a pause, a pause could make a
winner lose 10% of the bid without any fault of the winner.

Letting `settle_sol` run while paused is safe because:

- only the winner can sign it;
- the only destination of the funds is `Config.treasury_sol`, pinned by `has_one`;
- the escrow closes in the same instruction.

## Why `cancel_sol_auction` works while paused

It gives the whole highest bid back to the bidder the auction records (checked against
`SolAuction.leader`) and closes the escrow to `Config.treasury_sol`.

## Why the others are refused

Opening an auction, bidding and expiring an auction start or change a sale. They wait for the
unpause.
