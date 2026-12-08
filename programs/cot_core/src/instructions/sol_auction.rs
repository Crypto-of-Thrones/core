












































use anchor_lang::prelude::*;
use anchor_lang::system_program::{self, Transfer};

use crate::constants::*;
use crate::errors::CotError;
use crate::events::{
    SolAuctionCancelled, SolAuctionExpired, SolAuctionOpened, SolAuctionSettled, SolBidPlaced, SolBidRefunded,
};
use crate::state::{Config, SolAuction, SolAuctionHouse};


pub const REFUND_OUTBID: u8 = 0;
pub const REFUND_LAPSED: u8 = 1;
pub const REFUND_CANCELLED: u8 = 2;













fn pay_from_escrow(from: &AccountInfo, to: &AccountInfo, amount: u64) -> Result<bool> {
    if amount == 0 {
        return Ok(false);
    }
    if to.executable {
        return Ok(true);
    }
    let from_after = from.lamports().checked_sub(amount).ok_or(CotError::MathOverflow)?;
    let to_after = to.lamports().checked_add(amount).ok_or(CotError::MathOverflow)?;
    **from.try_borrow_mut_lamports()? = from_after;
    **to.try_borrow_mut_lamports()? = to_after;
    Ok(false)
}



fn check_escrow(info: &AccountInfo, auction: &SolAuction) -> Result<()> {
    let need = Rent::get()?
        .minimum_balance(info.data_len())
        .checked_add(auction.leader_amount)
        .and_then(|v| v.checked_add(auction.stranded_lamports))
        .ok_or(CotError::MathOverflow)?;
    require!(info.lamports() >= need, CotError::EscrowShort);
    Ok(())
}



fn leader_account<'a, 'info>(
    auction: &SolAuction,
    passed: &'a Option<UncheckedAccount<'info>>,
) -> Result<Option<&'a UncheckedAccount<'info>>> {
    match (auction.has_leader(), passed) {
        (true, Some(a)) if a.key() == auction.leader => Ok(Some(a)),
        (false, None) => Ok(None),
        _ => err!(CotError::PreviousBidderMismatch),
    }
}



fn refund_leader(
    auction_info: &AccountInfo,
    auction: &mut SolAuction,
    house: &mut SolAuctionHouse,
    to: &AccountInfo,
    amount: u64,
    reason: u8,
    now: i64,
) -> Result<()> {
    let stranded = pay_from_escrow(auction_info, to, amount)?;
    if stranded {
        auction.stranded_lamports = auction
            .stranded_lamports
            .checked_add(amount)
            .ok_or(CotError::MathOverflow)?;
        house.total_stranded = house.total_stranded.checked_add(amount).ok_or(CotError::MathOverflow)?;
    } else {
        house.total_refunded = house.total_refunded.checked_add(amount).ok_or(CotError::MathOverflow)?;
    }
    emit!(SolBidRefunded {
        id: auction.id,
        bidder: *to.key,
        amount,
        reason,
        stranded,
        ts: now,
    });
    Ok(())
}





#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct OpenSolAuctionArgs {

    pub run_ref: [u8; 32],

    pub min_bid: u64,
    pub start_ts: i64,
    pub end_ts: i64,
}

#[derive(Accounts)]
#[instruction(auction_id: u64)]
pub struct OpenSolAuction<'info> {


    #[account(mut)]
    pub settler: Signer<'info>,

    #[account(
        seeds = [CONFIG_SEED],
        bump = config.bump,
        has_one = settler @ CotError::NotSettler,
    )]
    pub config: Box<Account<'info, Config>>,



    #[account(
        init_if_needed,
        payer = settler,
        space = 8 + SolAuctionHouse::INIT_SPACE,
        seeds = [SOL_AUCTION_HOUSE_SEED],
        bump,
    )]
    pub house: Box<Account<'info, SolAuctionHouse>>,

    #[account(
        init,
        payer = settler,
        space = 8 + SolAuction::INIT_SPACE,
        seeds = [SOL_AUCTION_SEED, auction_id.to_le_bytes().as_ref()],
        bump,
    )]
    pub auction: Box<Account<'info, SolAuction>>,

    pub system_program: Program<'info, System>,
}

pub fn open_sol_auction_handler(ctx: Context<OpenSolAuction>, auction_id: u64, args: OpenSolAuctionArgs) -> Result<()> {
    require!(!ctx.accounts.config.paused, CotError::Paused);
    let now = Clock::get()?.unix_timestamp;

    let house = &mut ctx.accounts.house;
    if house.version == 0 {
        house.version = SOL_AUCTION_VERSION;
        house.bump = ctx.bumps.house;
    }
    require!(auction_id == house.next_id, CotError::AuctionIdMismatch);
    house.next_id = house.next_id.checked_add(1).ok_or(CotError::MathOverflow)?;


    let earliest = now.checked_sub(SOL_AUCTION_START_SKEW_SECS).ok_or(CotError::MathOverflow)?;
    let latest = now.checked_add(SOL_AUCTION_MAX_AHEAD_SECS).ok_or(CotError::MathOverflow)?;
    let from = args.start_ts.max(now);
    let len = args.end_ts.checked_sub(from).ok_or(CotError::MathOverflow)?;
    require!(
        args.min_bid >= SOL_AUCTION_MIN_STEP_LAMPORTS
            && (earliest..=latest).contains(&args.start_ts)
            && args.end_ts > args.start_ts
            && (SOL_AUCTION_MIN_LEN_SECS..=SOL_AUCTION_MAX_LEN_SECS).contains(&len),
        CotError::InvalidAuctionParams
    );

    let a = &mut ctx.accounts.auction;
    a.version = SOL_AUCTION_VERSION;
    a.bump = ctx.bumps.auction;
    a.id = auction_id;
    a.run_ref = args.run_ref;
    a.min_bid = args.min_bid;
    a.start_ts = args.start_ts;
    a.end_ts = args.end_ts;
    a.orig_end_ts = args.end_ts;
    a.leader = Pubkey::default();
    a.leader_amount = 0;
    a.bid_count = 0;
    a.stranded_lamports = 0;

    emit!(SolAuctionOpened {
        id: auction_id,
        run_ref: args.run_ref,
        opener: ctx.accounts.settler.key(),
        min_bid: args.min_bid,
        start_ts: args.start_ts,
        end_ts: args.end_ts,
        ts: now,
    });
    Ok(())
}





#[derive(Accounts)]
pub struct BidSol<'info> {
    #[account(mut)]
    pub bidder: Signer<'info>,

    #[account(seeds = [CONFIG_SEED], bump = config.bump)]
    pub config: Box<Account<'info, Config>>,

    #[account(mut, seeds = [SOL_AUCTION_HOUSE_SEED], bump = house.bump)]
    pub house: Box<Account<'info, SolAuctionHouse>>,

    #[account(
        mut,
        seeds = [SOL_AUCTION_SEED, auction.id.to_le_bytes().as_ref()],
        bump = auction.bump,
    )]
    pub auction: Box<Account<'info, SolAuction>>,





    #[account(mut)]
    pub previous_bidder: Option<UncheckedAccount<'info>>,

    pub system_program: Program<'info, System>,
}

pub fn bid_sol_handler(ctx: Context<BidSol>, amount: u64) -> Result<()> {
    require!(!ctx.accounts.config.paused, CotError::Paused);
    let now = Clock::get()?.unix_timestamp;
    let bidder = ctx.accounts.bidder.key();

    let a = &ctx.accounts.auction;
    require!(now >= a.start_ts, CotError::AuctionNotStarted);
    require!(now < a.end_ts, CotError::AuctionEnded);
    require!(amount >= a.least_bid()?, CotError::BidTooLow);

    let prev = a.leader;
    let prev_amount = a.leader_amount;
    let self_raise = a.has_leader() && prev == bidder;


    let refund_to = if self_raise {
        require!(ctx.accounts.previous_bidder.is_none(), CotError::PreviousBidderMismatch);
        None
    } else {
        leader_account(a, &ctx.accounts.previous_bidder)?
    };
    let paid = if self_raise {
        amount.checked_sub(prev_amount).ok_or(CotError::MathOverflow)?
    } else {
        amount
    };


    let end_ts = a.extended_end(now)?;
    let a = &mut ctx.accounts.auction;
    a.leader = bidder;
    a.leader_amount = amount;
    a.bid_count = a.bid_count.checked_add(1).ok_or(CotError::MathOverflow)?;
    a.end_ts = end_ts;


    system_program::transfer(
        CpiContext::new(
            ctx.accounts.system_program.key(),
            Transfer {
                from: ctx.accounts.bidder.to_account_info(),
                to: ctx.accounts.auction.to_account_info(),
            },
        ),
        paid,
    )?;

    let auction_info = ctx.accounts.auction.to_account_info();
    if let Some(prev_account) = refund_to {
        refund_leader(
            &auction_info,
            &mut ctx.accounts.auction,
            &mut ctx.accounts.house,
            &prev_account.to_account_info(),
            prev_amount,
            REFUND_OUTBID,
            now,
        )?;
    }
    check_escrow(&auction_info, &ctx.accounts.auction)?;

    let a = &ctx.accounts.auction;
    emit!(SolBidPlaced {
        id: a.id,
        bidder,
        amount,
        paid,
        previous_leader: prev,
        previous_amount: prev_amount,
        end_ts: a.end_ts,
        bid_count: a.bid_count,
        ts: now,
    });
    Ok(())
}





#[derive(Accounts)]
pub struct SettleSol<'info> {

    pub winner: Signer<'info>,

    #[account(seeds = [CONFIG_SEED], bump = config.bump, has_one = treasury_sol)]
    pub config: Box<Account<'info, Config>>,

    #[account(mut, seeds = [SOL_AUCTION_HOUSE_SEED], bump = house.bump)]
    pub house: Box<Account<'info, SolAuctionHouse>>,


    #[account(
        mut,
        seeds = [SOL_AUCTION_SEED, auction.id.to_le_bytes().as_ref()],
        bump = auction.bump,
        close = treasury_sol,
    )]
    pub auction: Box<Account<'info, SolAuction>>,



    #[account(mut)]
    pub treasury_sol: SystemAccount<'info>,
}





pub fn settle_sol_handler(ctx: Context<SettleSol>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let a = &ctx.accounts.auction;
    require!(
        a.has_leader() && a.leader == ctx.accounts.winner.key(),
        CotError::NotAuctionWinner
    );
    require!(now >= a.end_ts, CotError::AuctionNotEnded);
    require!(now < a.claim_deadline()?, CotError::ClaimWindowClosed);

    let amount = a.leader_amount;
    let total = ctx.accounts.auction.to_account_info().lamports();
    let rest = total.checked_sub(amount).ok_or(CotError::MathOverflow)?;
    let house = &mut ctx.accounts.house;
    house.total_settled = house.total_settled.checked_add(amount).ok_or(CotError::MathOverflow)?;

    emit!(SolAuctionSettled {
        id: a.id,
        winner: a.leader,
        amount,
        rest,
        treasury_sol: ctx.accounts.treasury_sol.key(),
        ts: now,
    });
    Ok(())
}





#[derive(Accounts)]
pub struct ExpireSolAuction<'info> {
    #[account(seeds = [CONFIG_SEED], bump = config.bump, has_one = treasury_sol)]
    pub config: Box<Account<'info, Config>>,

    #[account(mut, seeds = [SOL_AUCTION_HOUSE_SEED], bump = house.bump)]
    pub house: Box<Account<'info, SolAuctionHouse>>,

    #[account(
        mut,
        seeds = [SOL_AUCTION_SEED, auction.id.to_le_bytes().as_ref()],
        bump = auction.bump,
        close = treasury_sol,
    )]
    pub auction: Box<Account<'info, SolAuction>>,



    #[account(mut)]
    pub leader: Option<UncheckedAccount<'info>>,

    #[account(mut)]
    pub treasury_sol: SystemAccount<'info>,
}

pub fn expire_sol_auction_handler(ctx: Context<ExpireSolAuction>) -> Result<()> {
    require!(!ctx.accounts.config.paused, CotError::Paused);
    let now = Clock::get()?.unix_timestamp;
    let a = &ctx.accounts.auction;
    require!(now >= a.end_ts, CotError::AuctionNotEnded);
    let leader_acc = leader_account(a, &ctx.accounts.leader)?;
    let (leader, amount) = (a.leader, a.leader_amount);

    let mut forfeit = 0;
    if let Some(to) = leader_acc {
        require!(now >= a.claim_deadline()?, CotError::ClaimWindowOpen);


        forfeit = ((amount as u128 * SOL_AUCTION_FORFEIT_BPS as u128) / BPS_DENOMINATOR as u128) as u64;
        let refund = amount.checked_sub(forfeit).ok_or(CotError::MathOverflow)?;
        let auction_info = ctx.accounts.auction.to_account_info();
        refund_leader(
            &auction_info,
            &mut ctx.accounts.auction,
            &mut ctx.accounts.house,
            &to.to_account_info(),
            refund,
            REFUND_LAPSED,
            now,
        )?;
        let house = &mut ctx.accounts.house;
        house.total_forfeited = house.total_forfeited.checked_add(forfeit).ok_or(CotError::MathOverflow)?;
    }

    emit!(SolAuctionExpired {
        id: ctx.accounts.auction.id,
        leader,
        amount,
        forfeit,
        to_treasury: ctx.accounts.auction.to_account_info().lamports(),
        ts: now,
    });
    Ok(())
}





#[derive(Accounts)]
pub struct CancelSolAuction<'info> {
    pub authority: Signer<'info>,

    #[account(seeds = [CONFIG_SEED], bump = config.bump, has_one = treasury_sol)]
    pub config: Box<Account<'info, Config>>,

    #[account(mut, seeds = [SOL_AUCTION_HOUSE_SEED], bump = house.bump)]
    pub house: Box<Account<'info, SolAuctionHouse>>,

    #[account(
        mut,
        seeds = [SOL_AUCTION_SEED, auction.id.to_le_bytes().as_ref()],
        bump = auction.bump,
        close = treasury_sol,
    )]
    pub auction: Box<Account<'info, SolAuction>>,



    #[account(mut)]
    pub leader: Option<UncheckedAccount<'info>>,

    #[account(mut)]
    pub treasury_sol: SystemAccount<'info>,
}


pub fn cancel_sol_auction_handler(ctx: Context<CancelSolAuction>) -> Result<()> {
    let by = ctx.accounts.authority.key();
    require!(
        by == ctx.accounts.config.settler || by == ctx.accounts.config.admin,
        CotError::NotSettlerOrAdmin
    );
    let now = Clock::get()?.unix_timestamp;
    let a = &ctx.accounts.auction;
    let leader_acc = leader_account(a, &ctx.accounts.leader)?;
    let (leader, amount) = (a.leader, a.leader_amount);

    if let Some(to) = leader_acc {
        let auction_info = ctx.accounts.auction.to_account_info();
        refund_leader(
            &auction_info,
            &mut ctx.accounts.auction,
            &mut ctx.accounts.house,
            &to.to_account_info(),
            amount,
            REFUND_CANCELLED,
            now,
        )?;
    }

    emit!(SolAuctionCancelled {
        id: ctx.accounts.auction.id,
        by,
        leader,
        amount,
        to_treasury: ctx.accounts.auction.to_account_info().lamports(),
        ts: now,
    });
    Ok(())
}
