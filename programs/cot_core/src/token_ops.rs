


















use anchor_lang::prelude::*;
use anchor_lang::solana_program::instruction::Instruction;
use anchor_lang::solana_program::program::invoke;
use anchor_spl::token_interface::{self, BurnChecked, Mint, TokenAccount, TokenInterface, TransferChecked};
use spl_token_2022_interface::extension::memo_transfer::memo_required;
use spl_token_2022_interface::extension::StateWithExtensions;

use crate::constants::VAULT_AUTHORITY_SEED;
use crate::errors::CotError;



pub const MEMO_PROGRAM_IDS: [Pubkey; 2] = [
    pubkey!("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr"),
    pubkey!("Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo"),
];


pub const TREASURY_MEMO: &[u8] = b"cot_core treasury transfer";




pub fn treasury_requires_memo(treasury: &AccountInfo) -> Result<bool> {
    if *treasury.owner != anchor_spl::token_2022::ID {
        return Ok(false);
    }
    let data = treasury.try_borrow_data()?;
    let state = StateWithExtensions::<spl_token_2022_interface::state::Account>::unpack(&data)
        .map_err(|_| error!(anchor_lang::error::ErrorCode::AccountDidNotDeserialize))?;
    Ok(memo_required(&state))
}








#[allow(clippy::too_many_arguments)]
pub fn transfer_to_treasury<'info, 'r>(
    token_program: &Interface<'info, TokenInterface>,
    from: &InterfaceAccount<'info, TokenAccount>,
    treasury: &InterfaceAccount<'info, TokenAccount>,
    mint: &InterfaceAccount<'info, Mint>,
    vault_authority: &UncheckedAccount<'info>,
    vault_authority_bump: u8,
    amount: u64,
    remaining_accounts: &[AccountInfo<'r>],
) -> Result<()> {
    if amount == 0 {
        return Ok(());
    }






    let memo_program = remaining_accounts.iter().find(|a| MEMO_PROGRAM_IDS.contains(a.key));
    if memo_program.is_none() && treasury_requires_memo(&treasury.to_account_info())? {
        return err!(CotError::TreasuryMemoProgramMissing);
    }
    if let Some(memo_program) = memo_program {
        invoke(
            &Instruction {
                program_id: *memo_program.key,
                accounts: vec![],
                data: TREASURY_MEMO.to_vec(),
            },
            &[memo_program.clone()],
        )?;
    }
    transfer_from_vault(
        token_program,
        from,
        treasury,
        mint,
        vault_authority,
        vault_authority_bump,
        amount,
    )
}


pub fn transfer_from_user<'info>(
    token_program: &Interface<'info, TokenInterface>,
    from: &InterfaceAccount<'info, TokenAccount>,
    to: &InterfaceAccount<'info, TokenAccount>,
    mint: &InterfaceAccount<'info, Mint>,
    authority: &Signer<'info>,
    amount: u64,
) -> Result<()> {
    if amount == 0 {
        return Ok(());
    }
    token_interface::transfer_checked(
        CpiContext::new(
            token_program.key(),
            TransferChecked {
                from: from.to_account_info(),
                mint: mint.to_account_info(),
                to: to.to_account_info(),
                authority: authority.to_account_info(),
            },
        ),
        amount,
        mint.decimals,
    )
}


pub fn transfer_from_vault<'info>(
    token_program: &Interface<'info, TokenInterface>,
    from: &InterfaceAccount<'info, TokenAccount>,
    to: &InterfaceAccount<'info, TokenAccount>,
    mint: &InterfaceAccount<'info, Mint>,
    vault_authority: &UncheckedAccount<'info>,
    vault_authority_bump: u8,
    amount: u64,
) -> Result<()> {
    if amount == 0 {
        return Ok(());
    }
    let bump = [vault_authority_bump];
    let seeds: &[&[u8]] = &[VAULT_AUTHORITY_SEED, &bump];
    let signer: &[&[&[u8]]] = &[seeds];
    token_interface::transfer_checked(
        CpiContext::new_with_signer(
            token_program.key(),
            TransferChecked {
                from: from.to_account_info(),
                mint: mint.to_account_info(),
                to: to.to_account_info(),
                authority: vault_authority.to_account_info(),
            },
            signer,
        ),
        amount,
        mint.decimals,
    )
}


pub fn burn_from_vault<'info>(
    token_program: &Interface<'info, TokenInterface>,
    from: &InterfaceAccount<'info, TokenAccount>,
    mint: &InterfaceAccount<'info, Mint>,
    vault_authority: &UncheckedAccount<'info>,
    vault_authority_bump: u8,
    amount: u64,
) -> Result<()> {
    if amount == 0 {
        return Ok(());
    }
    let bump = [vault_authority_bump];
    let seeds: &[&[u8]] = &[VAULT_AUTHORITY_SEED, &bump];
    let signer: &[&[&[u8]]] = &[seeds];
    token_interface::burn_checked(
        CpiContext::new_with_signer(
            token_program.key(),
            BurnChecked {
                mint: mint.to_account_info(),
                from: from.to_account_info(),
                authority: vault_authority.to_account_info(),
            },
            signer,
        ),
        amount,
        mint.decimals,
    )
}
