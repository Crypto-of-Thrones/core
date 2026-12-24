



























use anchor_lang::prelude::*;

pub mod constants;
pub mod errors;
pub mod events;
pub mod instructions;
pub mod math;
pub mod state;
pub mod token_ops;
pub mod voucher;

pub use instructions::*;
pub use state::SettleAmounts;
pub use voucher::ClaimVoucher;







#[cfg(feature = "devnet")]
declare_id!("9Ba34xzmNb9WP8YrhRi2brwnFJLdNsAZrQmgA6FRK5k4");
#[cfg(not(feature = "devnet"))]
declare_id!("Cyz7fwhJomMxGtNtj752YcuoSvKASRaYTzrxhHu31FaC");
























#[cfg(not(feature = "no-entrypoint"))]
solana_security_txt::security_txt! {
    name: "Crypto of Thrones - cot_core",
    project_url: "https://cot.gg",


    contacts: "email:security@cot.gg",
    policy: "https://cot.gg/security",
    preferred_languages: "pt,en",
    source_code: "https://github.com/Crypto-of-Thrones/core",
    source_release: "v0.1.22",
    source_revision: "e4b910242f747e2a9250e5282de79f82abdd9d6f",

    auditors: "CertiK (audit in progress)"
}

#[program]
pub mod cot_core {
    use super::*;




    pub fn initialize(ctx: Context<Initialize>, params: InitializeParams) -> Result<()> {
        initialize_handler(ctx, params)
    }



    pub fn update_config(ctx: Context<UpdateConfig>, params: UpdateConfigParams) -> Result<()> {
        update_config_handler(ctx, params)
    }


    pub fn accept_admin(ctx: Context<AcceptAdmin>) -> Result<()> {
        accept_admin_handler(ctx)
    }


    pub fn pause(ctx: Context<Pause>) -> Result<()> {
        pause_handler(ctx)
    }


    pub fn unpause(ctx: Context<Unpause>) -> Result<()> {
        unpause_handler(ctx)
    }


    pub fn init_player(ctx: Context<InitPlayer>) -> Result<()> {
        init_player_handler(ctx)
    }



    pub fn spend(ctx: Context<Spend>, amount: u64, kind: u8, order_seq: u64, profile: u8) -> Result<()> {
        spend_handler(ctx, amount, kind, order_seq, profile)
    }



    pub fn pay_sol(ctx: Context<PaySol>, kind: u8, order_seq: u64, lamports: u64) -> Result<()> {
        pay_sol_handler(ctx, kind, order_seq, lamports)
    }




    pub fn claim_with_voucher(ctx: Context<ClaimWithVoucher>, voucher: ClaimVoucher) -> Result<()> {
        claim_with_voucher_handler(ctx, voucher)
    }


    pub fn fund_vault(ctx: Context<FundVault>, amount: u64) -> Result<()> {
        fund_vault_handler(ctx, amount)
    }



    pub fn init_ledger_head(ctx: Context<InitLedgerHead>, caps: SettleAmounts) -> Result<()> {
        init_ledger_head_handler(ctx, caps)
    }



    pub fn set_settle_caps(ctx: Context<SetSettleCaps>, caps: SettleAmounts) -> Result<()> {
        set_settle_caps_handler(ctx, caps)
    }





    pub fn settle_epoch(ctx: Context<SettleEpoch>, args: SettleEpochArgs) -> Result<()> {
        settle_epoch_handler(ctx, args)
    }










    pub fn cancel_nonce(ctx: Context<CancelNonce>, voucher: ClaimVoucher) -> Result<()> {
        cancel_nonce_handler(ctx, voucher)
    }




    pub fn reanchor_ledger_head(ctx: Context<ReanchorLedgerHead>, args: ReanchorArgs) -> Result<()> {
        reanchor_ledger_head_handler(ctx, args)
    }







    pub fn open_sol_auction(ctx: Context<OpenSolAuction>, auction_id: u64, args: OpenSolAuctionArgs) -> Result<()> {
        open_sol_auction_handler(ctx, auction_id, args)
    }



    pub fn bid_sol(ctx: Context<BidSol>, amount: u64) -> Result<()> {
        bid_sol_handler(ctx, amount)
    }




    pub fn settle_sol(ctx: Context<SettleSol>) -> Result<()> {
        settle_sol_handler(ctx)
    }



    pub fn expire_sol_auction(ctx: Context<ExpireSolAuction>) -> Result<()> {
        expire_sol_auction_handler(ctx)
    }



    pub fn cancel_sol_auction(ctx: Context<CancelSolAuction>) -> Result<()> {
        cancel_sol_auction_handler(ctx)
    }



    pub fn set_voucher_signers(ctx: Context<SetVoucherSigners>, signers: [Pubkey; 3], enabled: bool) -> Result<()> {
        set_voucher_signers_handler(ctx, signers, enabled)
    }
}
