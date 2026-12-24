

















#![cfg(feature = "test-sbf")]

mod mainnet_like;

use anchor_lang::prelude::Pubkey;
use anchor_lang::solana_program::instruction::Instruction as CoreInstruction;
use anchor_lang::{
    AccountDeserialize, AccountSerialize, AnchorDeserialize, AnchorSerialize, Discriminator, InitSpace, InstructionData, Space,
    ToAccountMetas,
};
use ed25519_dalek::{Signer as DalekSigner, SigningKey};
use litesvm::LiteSVM;
use solana_account::Account;
use solana_address::Address;
use solana_clock::Clock;
use solana_instruction::{AccountMeta, Instruction};
use solana_keypair::Keypair;
use solana_signer::Signer;
use solana_transaction::Transaction;

use cot_core::constants::*;
use cot_core::errors::CotError;
use cot_core::events::{
    Claimed, ConfigUpdated, EpochSettled, LedgerReanchored, NonceCancelled, PlayerRegistered, SettleCapsUpdated, SolPaid,
    Spent, VoucherSignersUpdated,
};
use cot_core::instructions::settle::{epoch_hash, SettleEpochArgs};
use cot_core::state::{ClaimTax, Config, FeeSplit, LedgerHead, PlayerState, SettleAmounts};
use cot_core::voucher::{build_message_v4, check_two_signature_instruction, ClaimVoucher};

const TOKEN_PROGRAM: &str = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const SYSTEM_PROGRAM: &str = "11111111111111111111111111111111";
const ED25519_PROGRAM: &str = "Ed25519SigVerify111111111111111111111111111";
const DECIMALS: u8 = 6;
const ONE: u64 = 1_000_000;
const START_TS: i64 = 1_800_000_000;
const TOKEN_2022_PROGRAM: &str = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const MEMO_PROGRAM: &str = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";

const MAX_TTL: i64 = 600;



const CANCEL_WAIT: i64 = 300 + MAX_VOUCHER_TTL_SECS + 1;
const SOL: u64 = 1_000_000_000;

const LOTS: u8 = MAX_CLAIM_LOTS as u8;

const CLAIM_FEE_FLOOR_SLACK: u64 = MAX_CLAIM_LOTS * FEE_CENT_BASE_UNITS;


const STANDARD: u8 = 0;
const MARKET: u8 = 1;
const LOTTERY: u8 = 2;
const BURN: u8 = 3;
const UNUSED: u8 = 5;





fn to_addr(p: &Pubkey) -> Address {
    Address::new_from_array(p.to_bytes())
}
fn to_pk(a: &Address) -> Pubkey {
    Pubkey::new_from_array(a.to_bytes())
}
fn pk_of(k: &Keypair) -> Pubkey {
    to_pk(&k.pubkey())
}
fn addr(s: &str) -> Address {
    s.parse().unwrap()
}
fn pda(seeds: &[&[u8]]) -> Pubkey {
    Pubkey::find_program_address(seeds, &cot_core::ID).0
}

fn convert_metas(metas: Vec<anchor_lang::prelude::AccountMeta>) -> Vec<AccountMeta> {
    metas
        .into_iter()
        .map(|m| AccountMeta {
            pubkey: Address::new_from_array(m.pubkey.to_bytes()),
            is_signer: m.is_signer,
            is_writable: m.is_writable,
        })
        .collect()
}

fn ix(accounts: impl ToAccountMetas, data: impl InstructionData) -> Instruction {
    Instruction {
        program_id: to_addr(&cot_core::ID),
        accounts: convert_metas(accounts.to_account_metas(None)),
        data: data.data(),
    }
}






fn base64_decode(s: &str) -> Vec<u8> {
    fn val(c: u8) -> u32 {
        match c {
            b'A'..=b'Z' => (c - b'A') as u32,
            b'a'..=b'z' => (c - b'a' + 26) as u32,
            b'0'..=b'9' => (c - b'0' + 52) as u32,
            b'+' => 62,
            b'/' => 63,
            _ => panic!("bad base64 byte {c}"),
        }
    }
    let bytes: Vec<u8> = s.bytes().filter(|c| *c != b'=').collect();
    let mut out = Vec::with_capacity(bytes.len() * 3 / 4);
    for chunk in bytes.chunks(4) {
        let mut acc = 0u32;
        for (i, c) in chunk.iter().enumerate() {
            acc |= val(*c) << (18 - 6 * i);
        }
        let n = chunk.len() * 6 / 8;
        for i in 0..n {
            out.push((acc >> (16 - 8 * i)) as u8);
        }
    }
    out
}


fn events<T: Discriminator + AnchorDeserialize>(logs: &[String]) -> Vec<T> {
    logs.iter()
        .filter_map(|l| l.strip_prefix("Program data: "))
        .map(base64_decode)
        .filter(|d| d.len() >= 8 && &d[..8] == T::DISCRIMINATOR)
        .map(|d| T::deserialize(&mut &d[8..]).expect("event layout"))
        .collect()
}





fn pack_mint(authority: &Pubkey, supply: u64) -> Vec<u8> {
    let mut d = vec![0u8; 82];
    d[0..4].copy_from_slice(&1u32.to_le_bytes());
    d[4..36].copy_from_slice(authority.as_ref());
    d[36..44].copy_from_slice(&supply.to_le_bytes());
    d[44] = DECIMALS;
    d[45] = 1;

    d
}

fn pack_token_account(mint: &Pubkey, owner: &Pubkey, amount: u64) -> Vec<u8> {
    let mut d = vec![0u8; 165];
    d[0..32].copy_from_slice(mint.as_ref());
    d[32..64].copy_from_slice(owner.as_ref());
    d[64..72].copy_from_slice(&amount.to_le_bytes());
    d[108] = 1;
    d
}

fn token_amount(svm: &LiteSVM, a: &Pubkey) -> u64 {
    let acc = svm.get_account(&to_addr(a)).expect("token account");
    u64::from_le_bytes(acc.data[64..72].try_into().unwrap())
}

fn token_owner(svm: &LiteSVM, a: &Pubkey) -> Pubkey {
    let acc = svm.get_account(&to_addr(a)).expect("token account");
    Pubkey::new_from_array(acc.data[32..64].try_into().unwrap())
}

fn mint_supply(svm: &LiteSVM, m: &Pubkey) -> u64 {
    let acc = svm.get_account(&to_addr(m)).expect("mint");
    u64::from_le_bytes(acc.data[36..44].try_into().unwrap())
}

fn lamports(svm: &LiteSVM, a: &Pubkey) -> u64 {
    svm.get_account(&to_addr(a)).map(|a| a.lamports).unwrap_or(0)
}

fn read<T: AccountDeserialize>(svm: &LiteSVM, a: &Pubkey) -> T {
    let acc = svm.get_account(&to_addr(a)).expect("account");
    T::try_deserialize(&mut acc.data.as_slice()).expect("deserialize")
}





struct Env {
    svm: LiteSVM,
    deployer: Keypair,
    admin: Keypair,
    guardian: Keypair,
    settler: Keypair,
    treasury_sol: Keypair,
    voucher_key: SigningKey,


    token_program: Pubkey,
    mint: Pubkey,
    treasury: Pubkey,
    config: Pubkey,
    vault_authority: Pubkey,
    rewards_vault: Pubkey,
    referral_vault: Pubkey,
    events_vault: Pubkey,
}

struct Player {
    kp: Keypair,
    token: Pubkey,
    state: Pubkey,
}

fn split(burn: u16, rewards: u16, treasury: u16, referral: u16, events: u16) -> FeeSplit {
    FeeSplit {
        burn_bps: burn,
        rewards_bps: rewards,
        treasury_bps: treasury,
        referral_bps: referral,
        events_bps: events,
    }
}




fn profiles() -> [FeeSplit; MAX_SPLIT_PROFILES] {
    let mut p = [FeeSplit::default(); MAX_SPLIT_PROFILES];
    p[STANDARD as usize] = split(2_000, 5_000, 1_500, 1_000, 500);
    p[MARKET as usize] = split(600, 8_800, 600, 0, 0);
    p[LOTTERY as usize] = split(0, 10_000, 0, 0, 0);
    p[BURN as usize] = split(10_000, 0, 0, 0, 0);
    p
}

fn default_params(env: &Env) -> cot_core::InitializeParams {
    cot_core::InitializeParams {
        admin: pk_of(&env.admin),
        guardian: pk_of(&env.guardian),
        voucher_signer: env.voucher_signer(),
        settler: pk_of(&env.settler),
        treasury_sol: pk_of(&env.treasury_sol),
        split_profiles: profiles(),
        daily_claim_cap: 1_000 * ONE,
        epoch_claim_cap: 5_000 * ONE,
        epoch_duration_secs: 86_400,

        claim_tax: ClaimTax {
            start_bps: 1_500,
            floor_bps: 300,
            decay_bps_per_day: 200,
        },
        voucher_max_ttl_secs: MAX_TTL,
        min_claim: ONE,
        min_wallet_balance: 2_500 * ONE,
        withdraw_fee_lamports: SOL / 100,
        claim_cooldown_secs: 86_400,
        claim_max_fee_bps: 1_500,
    }
}

impl Env {

    fn send_logs(&mut self, ixs: &[Instruction], payer: &Keypair, extra: &[&Keypair]) -> Result<Vec<String>, String> {
        self.svm.expire_blockhash();
        let mut signers: Vec<&Keypair> = vec![payer];
        signers.extend_from_slice(extra);
        let tx = Transaction::new_signed_with_payer(
            ixs,
            Some(&payer.pubkey()),
            &signers,
            self.svm.latest_blockhash(),
        );
        self.svm
            .send_transaction(tx)
            .map(|m| m.logs)
            .map_err(|e| format!("{:?}\n{}", e.err, e.meta.logs.join("\n")))
    }

    fn send(&mut self, ixs: &[Instruction], payer: &Keypair, extra: &[&Keypair]) -> Result<(), String> {
        self.send_logs(ixs, payer, extra).map(|_| ())
    }

    fn now(&self) -> i64 {
        self.svm.get_sysvar::<Clock>().unix_timestamp
    }

    fn warp(&mut self, secs: i64) {
        let mut c = self.svm.get_sysvar::<Clock>();
        c.unix_timestamp += secs;
        c.slot += 1;
        self.svm.set_sysvar::<Clock>(&c);
    }

    fn set_token_account(&mut self, owner: &Pubkey, amount: u64) -> Pubkey {
        let key = Pubkey::new_unique();
        self.svm
            .set_account(
                to_addr(&key),
                Account {
                    lamports: 2_039_280,
                    data: pack_token_account(&self.mint, owner, amount),
                    owner: to_addr(&self.token_program),
                    executable: false,
                    rent_epoch: 0,
                },
            )
            .unwrap();
        key
    }


    fn deploy() -> Env {
        Env::deploy_with(TOKEN_PROGRAM)
    }




    fn deploy_with(token_program: &str) -> Env {
        Env::deploy_in(mainnet_like::svm(), token_program)
    }



    fn deploy_in(svm: LiteSVM, token_program: &str) -> Env {
        Env::deploy_elf(svm, token_program, &built_elf())
    }


    fn deploy_elf(mut svm: LiteSVM, token_program: &str, elf: &[u8]) -> Env {
        svm.add_program(to_addr(&cot_core::ID), elf).expect("load the program");

        let deployer = Keypair::new();
        let admin = Keypair::new();
        let guardian = Keypair::new();
        let settler = Keypair::new();
        let treasury_sol = Keypair::new();
        for k in [&deployer, &admin, &guardian, &settler, &treasury_sol] {
            svm.airdrop(&k.pubkey(), 100_000_000_000).unwrap();
        }



        let program = svm.get_account(&to_addr(&cot_core::ID)).unwrap();
        let programdata = Address::new_from_array(program.data[4..36].try_into().unwrap());
        let mut pd = svm.get_account(&programdata).unwrap();

        pd.data[12] = 1;
        pd.data[13..45].copy_from_slice(deployer.pubkey().as_ref());
        svm.set_account(programdata, pd).unwrap();

        let mut c = svm.get_sysvar::<Clock>();
        c.unix_timestamp = START_TS;
        svm.set_sysvar::<Clock>(&c);

        let mint = Pubkey::new_unique();
        svm.set_account(
            to_addr(&mint),
            Account {
                lamports: 1_461_600,
                data: pack_mint(&Pubkey::new_unique(), u64::MAX / 2),
                owner: addr(token_program),
                executable: false,
                rent_epoch: 0,
            },
        )
        .unwrap();

        let voucher_key = SigningKey::from_bytes(&[7u8; 32]);
        let mut env = Env {
            svm,
            deployer,
            admin,
            guardian,
            settler,
            treasury_sol,
            voucher_key,
            token_program: to_pk(&addr(token_program)),
            mint,
            treasury: Pubkey::default(),
            config: pda(&[CONFIG_SEED]),
            vault_authority: pda(&[VAULT_AUTHORITY_SEED]),
            rewards_vault: pda(&[REWARDS_VAULT_SEED]),
            referral_vault: pda(&[REFERRAL_VAULT_SEED]),
            events_vault: pda(&[EVENTS_VAULT_SEED]),
        };
        let admin_pk = pk_of(&env.admin);
        env.treasury = env.set_token_account(&admin_pk, 0);
        env
    }

    fn voucher_signer(&self) -> Pubkey {
        Pubkey::new_from_array(self.voucher_key.verifying_key().to_bytes())
    }

    fn initialize_ix(&self, authority: &Pubkey, params: cot_core::InitializeParams) -> Instruction {
        let program = svm_programdata(&self.svm);
        ix(
            cot_core::accounts::Initialize {
                authority: *authority,
                config: self.config,
                vault_authority: self.vault_authority,
                mint: self.mint,
                rewards_vault: self.rewards_vault,
                referral_vault: self.referral_vault,
                events_vault: self.events_vault,
                treasury: self.treasury,
                program: cot_core::ID,
                program_data: program,
                token_program: self.token_program,
                system_program: to_pk(&addr(SYSTEM_PROGRAM)),
            },
            cot_core::instruction::Initialize { params },
        )
    }


    fn initialize(&mut self, params: cot_core::InitializeParams) -> Result<Vec<String>, String> {
        let deployer = self.deployer.insecure_clone();
        let i = self.initialize_ix(&pk_of(&deployer), params);
        self.send_logs(&[i], &deployer, &[])
    }



    fn ready() -> Env {
        Env::ready_with(TOKEN_PROGRAM)
    }



    fn ready_with(token_program: &str) -> Env {
        Env::ready_in(mainnet_like::svm(), token_program)
    }



    fn ready_in(svm: LiteSVM, token_program: &str) -> Env {
        let mut env = Env::deploy_in(svm, token_program);
        env.set_up();
        env
    }


    fn set_up(&mut self) {
        let params = default_params(self);
        self.initialize(params).expect("initialize");

        let admin = self.admin.insecure_clone();
        let funder_token = self.set_token_account(&pk_of(&admin), 1_000_000 * ONE);
        let f = ix(
            cot_core::accounts::FundVault {
                funder: pk_of(&admin),
                config: self.config,
                mint: self.mint,
                funder_token,
                rewards_vault: self.rewards_vault,
                token_program: self.token_program,
            },
            cot_core::instruction::FundVault { amount: 100_000 * ONE },
        );
        self.send(&[f], &admin, &[]).expect("fund vault");
    }

    fn new_player(&mut self) -> Player {
        let kp = Keypair::new();
        self.svm.airdrop(&kp.pubkey(), 10_000_000_000).unwrap();
        let p = pk_of(&kp);
        let token = self.set_token_account(&p, 100_000 * ONE);
        let state = pda(&[PLAYER_SEED, p.as_ref()]);
        let i = ix(
            cot_core::accounts::InitPlayer {
                player: p,
                player_state: state,
                system_program: to_pk(&addr(SYSTEM_PROGRAM)),
            },
            cot_core::instruction::InitPlayer {},
        );
        self.send(&[i], &kp, &[]).expect("init player");
        Player { kp, token, state }
    }

    fn next_seq(&self, player: &Player) -> u64 {
        let ps: PlayerState = read(&self.svm, &player.state);
        ps.last_order_seq + 1
    }

    fn spend_ix(&self, player: &Player, amount: u64, order_seq: u64, profile: u8) -> Instruction {
        ix(
            cot_core::accounts::Spend {
                player: pk_of(&player.kp),
                config: self.config,
                player_state: player.state,
                mint: self.mint,
                player_token: player.token,
                vault_authority: self.vault_authority,
                rewards_vault: self.rewards_vault,
                referral_vault: self.referral_vault,
                events_vault: self.events_vault,
                treasury: self.treasury,
                token_program: self.token_program,
            },
            cot_core::instruction::Spend { amount, kind: 1, order_seq, profile },
        )
    }

    fn spend_with(&mut self, player: &Player, amount: u64, order_seq: u64, profile: u8) -> Result<Vec<String>, String> {
        let i = self.spend_ix(player, amount, order_seq, profile);
        let kp = player.kp.insecure_clone();
        self.send_logs(&[i], &kp, &[])
    }


    fn spend(&mut self, player: &Player, amount: u64) -> Result<(), String> {
        let seq = self.next_seq(player);
        self.spend_with(player, amount, seq, STANDARD).map(|_| ())
    }

    fn pay_sol_ix(&self, player: &Player, order_seq: u64, lamports: u64, treasury_sol: Pubkey) -> Instruction {
        ix(
            cot_core::accounts::PaySol {
                player: pk_of(&player.kp),
                config: self.config,
                player_state: player.state,
                treasury_sol,
                system_program: to_pk(&addr(SYSTEM_PROGRAM)),
            },
            cot_core::instruction::PaySol { kind: 7, order_seq, lamports },
        )
    }

    fn pay_sol(&mut self, player: &Player, order_seq: u64, lamports: u64) -> Result<Vec<String>, String> {
        let i = self.pay_sol_ix(player, order_seq, lamports, pk_of(&self.treasury_sol));
        let kp = player.kp.insecure_clone();
        self.send_logs(&[i], &kp, &[])
    }


    fn ed25519_ix(key: &SigningKey, msg: &[u8]) -> Instruction {
        let pk = key.verifying_key().to_bytes();
        let sig = key.sign(msg).to_bytes();
        let mut data = vec![1u8, 0u8];
        for v in [48u16, u16::MAX, 16, u16::MAX, 112, msg.len() as u16, u16::MAX] {
            data.extend_from_slice(&v.to_le_bytes());
        }
        data.extend_from_slice(&pk);
        data.extend_from_slice(&sig);
        data.extend_from_slice(msg);
        Instruction {
            program_id: addr(ED25519_PROGRAM),
            accounts: vec![],
            data,
        }
    }



    fn voucher(&self, amount: u64, nonce: u64) -> ClaimVoucher {
        ClaimVoucher {
            amount,
            fee: amount * 3 / 100,
            lots_hash: [0x11; 32],
            ledger_ref: [0x22; 32],
            nonce,
            expiry: self.now() + 300,
        }
    }

    fn claim_ix(&self, player: &Player, voucher: ClaimVoucher) -> Instruction {
        ix(
            cot_core::accounts::ClaimWithVoucher {
                player: pk_of(&player.kp),
                config: self.config,
                player_state: player.state,
                mint: self.mint,
                player_token: player.token,
                vault_authority: self.vault_authority,
                rewards_vault: self.rewards_vault,
                treasury_sol: pk_of(&self.treasury_sol),
                instructions_sysvar: to_pk(&addr("Sysvar1nstructions1111111111111111111111111")),
                token_program: self.token_program,
                system_program: to_pk(&addr(SYSTEM_PROGRAM)),
            },
            cot_core::instruction::ClaimWithVoucher { voucher },
        )
    }



    fn claim_ixs(&self, player: &Player, signed: &ClaimVoucher, sent: ClaimVoucher) -> [Instruction; 2] {
        let msg = build_message_v4(&cot_core::ID, &pk_of(&player.kp), signed, LOTS);
        [Self::ed25519_ix(&self.voucher_key, &msg), self.claim_ix(player, sent)]
    }


    fn claim_with(&mut self, player: &Player, voucher: ClaimVoucher) -> Result<Vec<String>, String> {
        let ixs = self.claim_ixs(player, &voucher, voucher);
        let kp = player.kp.insecure_clone();
        self.send_logs(&ixs, &kp, &[])
    }


    fn claim(&mut self, player: &Player, amount: u64, nonce: u64) -> Result<(), String> {
        let v = self.voucher(amount, nonce);
        self.claim_with(player, v).map(|_| ())
    }

    fn pause(&mut self, by: &Keypair) -> Result<(), String> {
        let i = ix(
            cot_core::accounts::Pause {
                authority: pk_of(by),
                config: self.config,
            },
            cot_core::instruction::Pause {},
        );
        self.send(&[i], by, &[])
    }

    fn unpause(&mut self, by: &Keypair) -> Result<(), String> {
        let i = ix(
            cot_core::accounts::Unpause {
                admin: pk_of(by),
                config: self.config,
            },
            cot_core::instruction::Unpause {},
        );
        self.send(&[i], by, &[])
    }

    fn update_config(&mut self, by: &Keypair, params: cot_core::UpdateConfigParams) -> Result<(), String> {
        let i = ix(
            cot_core::accounts::UpdateConfig {
                admin: pk_of(by),
                config: self.config,
                mint: self.mint,
                new_treasury: None,
                token_program: self.token_program,
            },
            cot_core::instruction::UpdateConfig { params },
        );
        self.send(&[i], by, &[])
    }
}


fn built_elf() -> Vec<u8> {
    let so = concat!(env!("CARGO_MANIFEST_DIR"), "/../target/deploy/cot_core.so");
    std::fs::read(so).expect("build the program first: target/deploy/cot_core.so")
}

fn svm_programdata(svm: &LiteSVM) -> Pubkey {
    let program = svm.get_account(&to_addr(&cot_core::ID)).unwrap();
    Pubkey::new_from_array(program.data[4..36].try_into().unwrap())
}

#[track_caller]
fn expect_err<T>(r: Result<T, String>, needle: &str) {
    match r {
        Ok(_) => panic!("expected failure containing {needle:?}, got success"),
        Err(e) => assert!(e.contains(needle), "expected {needle:?} in:\n{e}"),
    }
}





#[test]
fn initialize_only_by_upgrade_authority_and_only_once() {
    let mut env = Env::deploy();
    let params = default_params(&env);


    let attacker = Keypair::new();
    env.svm.airdrop(&attacker.pubkey(), 10_000_000_000).unwrap();
    let i = env.initialize_ix(&pk_of(&attacker), params.clone());
    expect_err(env.send(&[i], &attacker, &[]), "NotUpgradeAuthority");

    let logs = env.initialize(params.clone()).unwrap();
    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!(cfg.version, CONFIG_VERSION);
    assert_eq!(cfg.admin, pk_of(&env.admin));
    assert_eq!(cfg.settler, pk_of(&env.settler));
    assert_eq!(cfg.treasury_sol, pk_of(&env.treasury_sol));
    assert_eq!(cfg.split_profiles, profiles());
    assert_eq!(cfg.split_profiles[0].total_bps(), 10_000);
    assert_eq!(cfg.withdraw_fee_lamports, SOL / 100);
    assert_eq!(cfg.claim_cooldown_secs, 86_400);
    assert_eq!(cfg.claim_max_fee_bps, 1_500);
    assert_eq!(cfg.min_claim, ONE);
    assert_eq!(cfg.min_wallet_balance, 2_500 * ONE);


    for v in [env.rewards_vault, env.referral_vault, env.events_vault] {
        assert_eq!(token_owner(&env.svm, &v), env.vault_authority);
        assert_eq!(token_amount(&env.svm, &v), 0);
    }


    let ev = events::<ConfigUpdated>(&logs);
    assert_eq!(ev.len(), 1);
    assert!(ev[0].initial);
    assert_eq!(ev[0].mint_decimals, MINT_DECIMALS);
    assert_eq!(ev[0].split_profiles, profiles());
    assert_eq!(ev[0].settler, pk_of(&env.settler));
    assert_eq!(ev[0].treasury_sol, pk_of(&env.treasury_sol));
    assert_eq!(ev[0].withdraw_fee_lamports, SOL / 100);


    expect_err(env.initialize(params), "already in use");
}

#[test]
fn initialize_rejects_bad_split_profiles() {
    let mut env = Env::deploy();


    let mut params = default_params(&env);
    params.split_profiles[0].burn_bps = 1_999;
    expect_err(env.initialize(params), "FeeSplitNotFullBps");


    let mut params = default_params(&env);
    params.split_profiles[6] = split(100, 0, 0, 0, 0);
    expect_err(env.initialize(params), "FeeSplitNotFullBps");


    let mut params = default_params(&env);
    params.split_profiles[0] = FeeSplit::default();
    expect_err(env.initialize(params), "InvalidSplitProfile");
}

#[test]
fn initialize_rejects_wrong_mint_decimals() {
    let mut env = Env::deploy();


    let mut mint = env.svm.get_account(&to_addr(&env.mint)).unwrap();
    mint.data[44] = 9;
    env.svm.set_account(to_addr(&env.mint), mint).unwrap();
    let params = default_params(&env);
    expect_err(env.initialize(params), "MintDecimalsMismatch");
}

#[test]
fn initialize_rejects_mint_with_freeze_authority() {
    let mut env = Env::deploy();
    let mut mint = env.svm.get_account(&to_addr(&env.mint)).unwrap();
    mint.data[46..50].copy_from_slice(&1u32.to_le_bytes());
    mint.data[50..82].copy_from_slice(Pubkey::new_unique().as_ref());
    env.svm.set_account(to_addr(&env.mint), mint).unwrap();
    let params = default_params(&env);
    expect_err(env.initialize(params), "MintHasFreezeAuthority");
}

#[test]
fn initialize_bounds_withdrawal_rules_and_new_keys() {
    let mut env = Env::deploy();
    let cases: Vec<(Box<dyn Fn(&mut cot_core::InitializeParams)>, &str)> = vec![
        (Box::new(|p| p.withdraw_fee_lamports = MAX_WITHDRAW_FEE_LAMPORTS + 1), "WithdrawFeeOutOfBounds"),
        (Box::new(|p| p.claim_cooldown_secs = MAX_CLAIM_COOLDOWN_SECS + 1), "ClaimCooldownOutOfBounds"),
        (Box::new(|p| p.claim_cooldown_secs = -1), "ClaimCooldownOutOfBounds"),
        (Box::new(|p| p.claim_max_fee_bps = MAX_CLAIM_FEE_BPS + 1), "ClaimFeeBoundsOutOfBounds"),

        (Box::new(|p| p.claim_max_fee_bps = 299), "ClaimFeeBoundsOutOfBounds"),
        (Box::new(|p| p.min_claim = 0), "InvalidMinClaim"),
        (Box::new(|p| p.min_claim = p.daily_claim_cap + 1), "InvalidMinClaim"),
        (Box::new(|p| p.settler = Pubkey::default()), "ZeroKey"),
        (Box::new(|p| p.treasury_sol = Pubkey::default()), "ZeroKey"),
    ];
    for (edit, needle) in cases {
        let mut params = default_params(&env);
        edit(&mut params);
        expect_err(env.initialize(params), needle);
    }

    let mut params = default_params(&env);
    params.withdraw_fee_lamports = MAX_WITHDRAW_FEE_LAMPORTS;
    params.claim_cooldown_secs = MAX_CLAIM_COOLDOWN_SECS;
    params.claim_max_fee_bps = MAX_CLAIM_FEE_BPS;
    env.initialize(params).unwrap();
}





#[test]
fn update_config_admin_only_and_bounded() {
    let mut env = Env::ready();
    let guardian = env.guardian.insecure_clone();
    let admin = env.admin.insecure_clone();

    expect_err(
        env.update_config(&guardian, cot_core::UpdateConfigParams { daily_claim_cap: Some(1), ..Default::default() }),
        "NotAdmin",
    );
    expect_err(
        env.update_config(
            &admin,
            cot_core::UpdateConfigParams {
                claim_tax: Some(ClaimTax { start_bps: 3_001, floor_bps: 400, decay_bps_per_day: 200 }),
                ..Default::default()
            },
        ),
        "ClaimTaxOutOfBounds",
    );
    let mut bad = profiles();
    bad[MARKET as usize].burn_bps = 601;
    expect_err(
        env.update_config(&admin, cot_core::UpdateConfigParams { split_profiles: Some(bad), ..Default::default() }),
        "FeeSplitNotFullBps",
    );
    expect_err(
        env.update_config(
            &admin,
            cot_core::UpdateConfigParams { daily_claim_cap: Some(10_000 * ONE), ..Default::default() },
        ),
        "InvalidClaimCaps",
    );
    expect_err(
        env.update_config(
            &admin,
            cot_core::UpdateConfigParams { withdraw_fee_lamports: Some(MAX_WITHDRAW_FEE_LAMPORTS + 1), ..Default::default() },
        ),
        "WithdrawFeeOutOfBounds",
    );
    expect_err(
        env.update_config(&admin, cot_core::UpdateConfigParams { settler: Some(Pubkey::default()), ..Default::default() }),
        "ZeroKey",
    );

    expect_err(
        env.update_config(&admin, cot_core::UpdateConfigParams { min_claim: Some(1_001 * ONE), ..Default::default() }),
        "InvalidMinClaim",
    );

    let new_settler = Pubkey::new_unique();
    let mut table = profiles();
    table[4] = split(0, 10_000, 0, 0, 0);
    env.update_config(
        &admin,
        cot_core::UpdateConfigParams {
            daily_claim_cap: Some(500 * ONE),
            settler: Some(new_settler),
            split_profiles: Some(table),
            withdraw_fee_lamports: Some(SOL / 50),
            claim_cooldown_secs: Some(12 * 3_600),
            claim_max_fee_bps: Some(1_300),
            min_wallet_balance: Some(0),
            ..Default::default()
        },
    )
    .unwrap();
    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!(cfg.daily_claim_cap, 500 * ONE);
    assert_eq!(cfg.settler, new_settler);
    assert_eq!(cfg.split_profiles, table);
    assert_eq!(cfg.withdraw_fee_lamports, SOL / 50);
    assert_eq!(cfg.claim_cooldown_secs, 12 * 3_600);
    assert_eq!(cfg.claim_max_fee_bps, 1_300);
    assert_eq!(cfg.min_wallet_balance, 0);
}

#[test]
fn guardian_pauses_only_admin_unpauses() {
    let mut env = Env::ready();
    let guardian = env.guardian.insecure_clone();
    let admin = env.admin.insecure_clone();
    let p = env.new_player();

    env.pause(&guardian).unwrap();
    expect_err(env.pause(&guardian), "AlreadyPaused");
    expect_err(env.spend(&p, 10 * ONE), "Paused");
    expect_err(env.pay_sol(&p, 1, SOL / 10), "Paused");
    expect_err(env.claim(&p, 10 * ONE, 1), "Paused");
    expect_err(env.unpause(&guardian), "NotAdmin");
    env.unpause(&admin).unwrap();
    expect_err(env.unpause(&admin), "NotPaused");
    env.spend(&p, 10 * ONE).unwrap();
    env.pay_sol(&p, 2, SOL / 10).unwrap();
}

#[test]
fn pause_does_not_block_vault_funding() {
    let mut env = Env::ready();
    let guardian = env.guardian.insecure_clone();
    let admin = env.admin.insecure_clone();
    env.pause(&guardian).unwrap();

    let funder_token = env.set_token_account(&pk_of(&admin), 10 * ONE);
    let vault0 = token_amount(&env.svm, &env.rewards_vault);
    let f = ix(
        cot_core::accounts::FundVault {
            funder: pk_of(&admin),
            config: env.config,
            mint: env.mint,
            funder_token,
            rewards_vault: env.rewards_vault,
            token_program: env.token_program,
        },
        cot_core::instruction::FundVault { amount: 10 * ONE },
    );
    env.send(&[f], &admin, &[]).unwrap();
    assert_eq!(token_amount(&env.svm, &env.rewards_vault), vault0 + 10 * ONE);
}





#[test]
fn spend_standard_profile_follows_data_js_split() {
    let mut env = Env::ready();
    let p = env.new_player();

    let amount = 1_000 * ONE;
    let supply0 = mint_supply(&env.svm, &env.mint);
    let vault0 = token_amount(&env.svm, &env.rewards_vault);
    let treasury0 = token_amount(&env.svm, &env.treasury);
    let player0 = token_amount(&env.svm, &p.token);

    let logs = env.spend_with(&p, amount, 1, STANDARD).unwrap();

    assert_eq!(token_amount(&env.svm, &p.token), player0 - amount);
    assert_eq!(mint_supply(&env.svm, &env.mint), supply0 - 200 * ONE, "20% burned");
    assert_eq!(token_amount(&env.svm, &env.rewards_vault), vault0 + 500 * ONE, "50% stays");
    assert_eq!(token_amount(&env.svm, &env.treasury), treasury0 + 150 * ONE, "15% treasury");
    assert_eq!(token_amount(&env.svm, &env.referral_vault), 100 * ONE, "10% invites vault");

    assert_eq!(token_amount(&env.svm, &env.events_vault), 50 * ONE, "5% events vault");

    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!(ps.last_order_seq, 1);
    assert_eq!(ps.total_spent, amount);
    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!(cfg.total_spent, amount);
    assert_eq!(cfg.total_burned, 200 * ONE);

    let ev = events::<Spent>(&logs);
    assert_eq!(ev.len(), 1);
    let e = &ev[0];
    assert_eq!(e.player, pk_of(&p.kp));
    assert_eq!((e.kind, e.profile, e.order_seq, e.amount), (1, STANDARD, 1, amount));
    assert_eq!(
        (e.burned, e.to_rewards, e.to_treasury, e.to_referral, e.to_events),
        (200 * ONE, 500 * ONE, 150 * ONE, 100 * ONE, 50 * ONE)
    );
}

#[test]
fn spend_other_profiles_route_as_configured() {
    let mut env = Env::ready();
    let p = env.new_player();
    let amount = 100 * ONE;


    let supply0 = mint_supply(&env.svm, &env.mint);
    let vault0 = token_amount(&env.svm, &env.rewards_vault);
    let treasury0 = token_amount(&env.svm, &env.treasury);
    env.spend_with(&p, amount, 1, MARKET).unwrap();
    assert_eq!(mint_supply(&env.svm, &env.mint), supply0 - 6 * ONE);
    assert_eq!(token_amount(&env.svm, &env.treasury), treasury0 + 6 * ONE);
    assert_eq!(token_amount(&env.svm, &env.rewards_vault), vault0 + 88 * ONE);
    assert_eq!(token_amount(&env.svm, &env.referral_vault), 0);
    assert_eq!(token_amount(&env.svm, &env.events_vault), 0);


    let supply0 = mint_supply(&env.svm, &env.mint);
    let vault0 = token_amount(&env.svm, &env.rewards_vault);
    let logs = env.spend_with(&p, amount, 2, LOTTERY).unwrap();
    assert_eq!(mint_supply(&env.svm, &env.mint), supply0);
    assert_eq!(token_amount(&env.svm, &env.rewards_vault), vault0 + amount);
    assert_eq!(events::<Spent>(&logs)[0].profile, LOTTERY);


    let supply0 = mint_supply(&env.svm, &env.mint);
    let vault0 = token_amount(&env.svm, &env.rewards_vault);
    env.spend_with(&p, amount, 3, BURN).unwrap();
    assert_eq!(mint_supply(&env.svm, &env.mint), supply0 - amount);
    assert_eq!(token_amount(&env.svm, &env.rewards_vault), vault0);


    expect_err(env.spend_with(&p, amount, 4, UNUSED), "InvalidSplitProfile");
    expect_err(env.spend_with(&p, amount, 4, MAX_SPLIT_PROFILES as u8), "InvalidSplitProfile");
    expect_err(env.spend_with(&p, amount, 4, u8::MAX), "InvalidSplitProfile");
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!(ps.last_order_seq, 3);
}

#[test]
fn spend_order_seq_is_strictly_increasing() {
    let mut env = Env::ready();
    let p = env.new_player();

    expect_err(env.spend_with(&p, ONE, 0, STANDARD), "OrderSeqNotIncreasing");
    env.spend_with(&p, ONE, 5, STANDARD).unwrap();

    expect_err(env.spend_with(&p, ONE, 5, STANDARD), "OrderSeqNotIncreasing");
    expect_err(env.spend_with(&p, ONE, 4, STANDARD), "OrderSeqNotIncreasing");

    env.spend_with(&p, ONE, 9, STANDARD).unwrap();

    let q = env.new_player();
    env.spend_with(&q, ONE, 1, STANDARD).unwrap();
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!(ps.last_order_seq, 9);
}

#[test]
fn spend_rejects_zero_amount_and_substituted_accounts() {
    let mut env = Env::ready();
    let p = env.new_player();
    let other = env.new_player();
    let kp = p.kp.insecure_clone();
    expect_err(env.spend_with(&p, 0, 1, STANDARD), "ZeroAmount");


    let va = env.vault_authority;
    let fake = env.set_token_account(&va, 0);
    for slot in [7usize, 8] {
        let mut i = env.spend_ix(&p, ONE, 1, STANDARD);
        i.accounts[slot].pubkey = to_addr(&fake);
        expect_err(env.send(&[i], &kp, &[]), "ConstraintSeeds");
    }


    let mut i = env.spend_ix(&p, ONE, 1, STANDARD);
    i.accounts[4].pubkey = to_addr(&other.token);
    expect_err(env.send(&[i], &kp, &[]), "ConstraintTokenOwner");


    let mut i = env.spend_ix(&p, ONE, 1, STANDARD);
    i.accounts[2].pubkey = to_addr(&other.state);
    expect_err(env.send(&[i], &kp, &[]), "ConstraintSeeds");


    let fake_treasury = env.set_token_account(&pk_of(&kp), 0);
    let mut i = env.spend_ix(&p, ONE, 1, STANDARD);
    i.accounts[9].pubkey = to_addr(&fake_treasury);
    expect_err(env.send(&[i], &kp, &[]), "ConstraintHasOne");

    env.spend_with(&p, ONE, 1, STANDARD).unwrap();
}





#[test]
fn pay_sol_moves_lamports_to_the_sol_treasury() {
    let mut env = Env::ready();
    let p = env.new_player();
    let t = pk_of(&env.treasury_sol);
    let t0 = lamports(&env.svm, &t);
    let price = SOL / 5;

    let logs = env.pay_sol(&p, 1, price).unwrap();
    assert_eq!(lamports(&env.svm, &t), t0 + price);
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!((ps.last_order_seq, ps.total_sol_paid), (1, price));
    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!(cfg.total_sol_paid, price);

    let ev = events::<SolPaid>(&logs);
    assert_eq!(ev.len(), 1);
    assert_eq!(ev[0].player, pk_of(&p.kp));
    assert_eq!((ev[0].kind, ev[0].order_seq, ev[0].lamports), (7, 1, price));
    assert_eq!(ev[0].treasury_sol, t);

    expect_err(env.pay_sol(&p, 2, 0), "ZeroAmount");
}

#[test]
fn pay_sol_and_spend_share_one_order_counter() {
    let mut env = Env::ready();
    let p = env.new_player();
    env.spend_with(&p, ONE, 1, STANDARD).unwrap();

    expect_err(env.pay_sol(&p, 1, SOL / 100), "OrderSeqNotIncreasing");
    env.pay_sol(&p, 2, SOL / 100).unwrap();
    expect_err(env.pay_sol(&p, 2, SOL / 100), "OrderSeqNotIncreasing");
    expect_err(env.spend_with(&p, ONE, 2, STANDARD), "OrderSeqNotIncreasing");
    env.spend_with(&p, ONE, 3, STANDARD).unwrap();
}

#[test]
fn pay_sol_only_reaches_the_configured_treasury() {
    let mut env = Env::ready();
    let admin = env.admin.insecure_clone();
    let p = env.new_player();
    let kp = p.kp.insecure_clone();


    let thief = Keypair::new();
    env.svm.airdrop(&thief.pubkey(), SOL).unwrap();
    let i = env.pay_sol_ix(&p, 1, SOL / 10, pk_of(&thief));
    expect_err(env.send(&[i], &kp, &[]), "ConstraintHasOne");


    let other = env.new_player();
    let mut i = env.pay_sol_ix(&p, 1, SOL / 10, pk_of(&env.treasury_sol));
    i.accounts[2].pubkey = to_addr(&other.state);
    expect_err(env.send(&[i], &kp, &[]), "ConstraintSeeds");


    let new_t = Keypair::new();
    env.svm.airdrop(&new_t.pubkey(), SOL).unwrap();
    env.update_config(&admin, cot_core::UpdateConfigParams { treasury_sol: Some(pk_of(&new_t)), ..Default::default() })
        .unwrap();
    expect_err(env.pay_sol(&p, 1, SOL / 10), "ConstraintHasOne");
    let before = lamports(&env.svm, &pk_of(&new_t));
    let i = env.pay_sol_ix(&p, 1, SOL / 10, pk_of(&new_t));
    env.send(&[i], &kp, &[]).unwrap();
    assert_eq!(lamports(&env.svm, &pk_of(&new_t)), before + SOL / 10);
}

#[test]
fn pay_sol_needs_a_registered_player() {
    let mut env = Env::ready();
    let kp = Keypair::new();
    env.svm.airdrop(&kp.pubkey(), SOL).unwrap();
    let i = ix(
        cot_core::accounts::PaySol {
            player: pk_of(&kp),
            config: env.config,
            player_state: pda(&[PLAYER_SEED, pk_of(&kp).as_ref()]),
            treasury_sol: pk_of(&env.treasury_sol),
            system_program: to_pk(&addr(SYSTEM_PROGRAM)),
        },
        cot_core::instruction::PaySol { kind: 7, order_seq: 1, lamports: SOL / 10 },
    );
    expect_err(env.send(&[i], &kp, &[]), "AccountNotInitialized");
}





#[test]
fn claim_pays_net_of_lot_fee_charges_sol_and_emits_event() {
    let mut env = Env::ready();
    let p = env.new_player();
    let t = pk_of(&env.treasury_sol);
    let (tok0, vault0, t0, sol0) = (
        token_amount(&env.svm, &p.token),
        token_amount(&env.svm, &env.rewards_vault),
        lamports(&env.svm, &t),
        lamports(&env.svm, &pk_of(&p.kp)),
    );



    let v = ClaimVoucher { fee: 10_500_000, ..env.voucher(110 * ONE, 1) };
    let logs = env.claim_with(&p, v).unwrap();
    let net = 110 * ONE - 10_500_000;
    assert_eq!(token_amount(&env.svm, &p.token), tok0 + net);

    assert_eq!(token_amount(&env.svm, &env.rewards_vault), vault0 - net);

    assert_eq!(lamports(&env.svm, &t), t0 + SOL / 100);
    assert!(lamports(&env.svm, &pk_of(&p.kp)) <= sol0 - SOL / 100);

    let ev = events::<Claimed>(&logs);
    assert_eq!(ev.len(), 1);
    let e = &ev[0];
    assert_eq!(e.player, pk_of(&p.kp));
    assert_eq!((e.gross, e.fee, e.net), (110 * ONE, 10_500_000, net));
    assert_eq!((e.lots_hash, e.ledger_ref), (v.lots_hash, v.ledger_ref));
    assert_eq!((e.nonce, e.sol_fee_lamports), (1, SOL / 100));
    assert_eq!(e.day, (env.now() / 86_400) as u64);

    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!((ps.last_nonce, ps.last_claim_ts, ps.claimed_today), (1, env.now(), 110 * ONE));
    assert_eq!((ps.total_claimed, ps.total_sol_paid), (net, SOL / 100));
    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!((cfg.total_claimed, cfg.total_claim_tax, cfg.total_sol_paid), (net, 10_500_000, SOL / 100));


    expect_err(env.claim_with(&p, v), "NonceNotIncreasing");
}

#[test]
fn claim_fee_must_lie_between_floor_and_ceiling() {
    let mut env = Env::ready();
    let p = env.new_player();
    let gross = 100 * ONE;


    let v = ClaimVoucher { fee: 15 * ONE + 1, ..env.voucher(gross, 1) };
    expect_err(env.claim_with(&p, v), "ClaimFeeAboveMax");

    let v = ClaimVoucher { fee: 3 * ONE - CLAIM_FEE_FLOOR_SLACK - 1, ..env.voucher(gross, 1) };
    expect_err(env.claim_with(&p, v), "ClaimFeeBelowFloor");
    let v = ClaimVoucher { fee: 0, ..env.voucher(gross, 1) };
    expect_err(env.claim_with(&p, v), "ClaimFeeBelowFloor");


    let v = ClaimVoucher { fee: 15 * ONE, ..env.voucher(gross, 1) };
    let before = token_amount(&env.svm, &p.token);
    env.claim_with(&p, v).unwrap();
    assert_eq!(token_amount(&env.svm, &p.token), before + 85 * ONE);


    env.warp(86_400);
    let v = ClaimVoucher { fee: 3 * ONE - CLAIM_FEE_FLOOR_SLACK, ..env.voucher(gross, 2) };
    env.claim_with(&p, v).unwrap();


    let admin = env.admin.insecure_clone();
    env.update_config(&admin, cot_core::UpdateConfigParams { claim_max_fee_bps: Some(1_000), ..Default::default() })
        .unwrap();
    env.warp(86_400);
    let v = ClaimVoucher { fee: 10 * ONE + 1, ..env.voucher(gross, 3) };
    expect_err(env.claim_with(&p, v), "ClaimFeeAboveMax");
}

#[test]
fn claim_enforces_minimum_and_lots_hash() {
    let mut env = Env::ready();
    let admin = env.admin.insecure_clone();
    let p = env.new_player();
    env.update_config(&admin, cot_core::UpdateConfigParams { min_claim: Some(100 * ONE), ..Default::default() })
        .unwrap();

    expect_err(env.claim(&p, 100 * ONE - 1, 1), "ClaimBelowMinimum");
    let v = ClaimVoucher { lots_hash: [0; 32], ..env.voucher(100 * ONE, 1) };
    expect_err(env.claim_with(&p, v), "MissingLotsHash");
    env.claim(&p, 100 * ONE, 1).unwrap();
}

#[test]
fn claim_once_per_cooldown() {
    let mut env = Env::ready();
    let p = env.new_player();
    env.claim(&p, 10 * ONE, 1).unwrap();
    let first = env.now();


    expect_err(env.claim(&p, 10 * ONE, 2), "ClaimCooldownActive");
    env.warp(86_400 - 1);
    expect_err(env.claim(&p, 10 * ONE, 2), "ClaimCooldownActive");

    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!((ps.last_claim_ts, ps.last_nonce), (first, 1));
    env.warp(1);
    env.claim(&p, 10 * ONE, 2).unwrap();
}

#[test]
fn claim_requires_minimum_wallet_balance() {
    let mut env = Env::ready();
    let p = env.new_player();
    let owner = pk_of(&p.kp);

    let low = Player { kp: p.kp.insecure_clone(), token: env.set_token_account(&owner, 2_500 * ONE - 1), state: p.state };
    expect_err(env.claim(&low, 10 * ONE, 1), "WalletBalanceTooLow");

    let exact = Player { kp: p.kp.insecure_clone(), token: env.set_token_account(&owner, 2_500 * ONE), state: p.state };
    env.claim(&exact, 10 * ONE, 1).unwrap();
}

#[test]
fn claim_sol_fee_only_reaches_the_configured_treasury() {
    let mut env = Env::ready();
    let admin = env.admin.insecure_clone();
    let p = env.new_player();
    let kp = p.kp.insecure_clone();


    let thief = Keypair::new();
    env.svm.airdrop(&thief.pubkey(), SOL).unwrap();
    let v = env.voucher(10 * ONE, 1);
    let mut ixs = env.claim_ixs(&p, &v, v);
    ixs[1].accounts[7].pubkey = thief.pubkey();
    expect_err(env.send(&ixs, &kp, &[]), "ConstraintHasOne");


    env.update_config(&admin, cot_core::UpdateConfigParams { withdraw_fee_lamports: Some(0), ..Default::default() })
        .unwrap();
    let t = pk_of(&env.treasury_sol);
    let t0 = lamports(&env.svm, &t);
    let logs = env.claim_with(&p, v).unwrap();
    assert_eq!(lamports(&env.svm, &t), t0);
    assert_eq!(events::<Claimed>(&logs)[0].sol_fee_lamports, 0);
}

#[test]
fn claim_fails_whole_when_the_player_cannot_pay_the_sol_fee() {
    let mut env = Env::ready();
    let p = env.new_player();
    let kp = p.kp.insecure_clone();

    let payer = Keypair::new();
    env.svm.airdrop(&payer.pubkey(), SOL).unwrap();
    let mut acc = env.svm.get_account(&kp.pubkey()).unwrap();
    acc.lamports = SOL / 100 - 1;
    env.svm.set_account(kp.pubkey(), acc).unwrap();

    let tok0 = token_amount(&env.svm, &p.token);
    let v = env.voucher(10 * ONE, 1);
    let ixs = env.claim_ixs(&p, &v, v);
    assert!(env.send(&ixs, &payer, &[&kp]).is_err());

    assert_eq!(token_amount(&env.svm, &p.token), tok0);
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!(ps.last_nonce, 0);
}

#[test]
fn claim_daily_and_epoch_caps() {
    let mut env = Env::ready();
    let admin = env.admin.insecure_clone();

    env.update_config(&admin, cot_core::UpdateConfigParams { claim_cooldown_secs: Some(0), ..Default::default() })
        .unwrap();
    let p = env.new_player();
    expect_err(env.claim(&p, 1_000 * ONE + 1, 1), "DailyCapExceeded");
    env.claim(&p, 600 * ONE, 1).unwrap();
    expect_err(env.claim(&p, 500 * ONE, 2), "DailyCapExceeded");
    env.claim(&p, 400 * ONE, 3).unwrap();


    let mut players = Vec::new();
    for _ in 0..5 {
        players.push(env.new_player());
    }
    for q in players.iter().take(4) {
        env.claim(q, 1_000 * ONE, 1).unwrap();
    }

    expect_err(env.claim(&players[4], 1 * ONE, 1), "EpochCapExceeded");


    env.warp(86_400);
    env.claim(&players[4], 1_000 * ONE, 1).unwrap();
}

#[test]
fn claim_rejects_bad_vouchers() {
    let mut env = Env::ready();
    let p = env.new_player();
    let kp = p.kp.insecure_clone();
    let now = env.now();
    let v = env.voucher(10 * ONE, 1);
    let send = |env: &mut Env, ixs: &[Instruction]| env.send(ixs, &kp, &[]);


    let rogue = SigningKey::from_bytes(&[9u8; 32]);
    let msg = build_message_v4(&cot_core::ID, &pk_of(&p.kp), &v, LOTS);
    let ixs = [Env::ed25519_ix(&rogue, &msg), env.claim_ix(&p, v)];
    expect_err(send(&mut env, &ixs), "WrongVoucherSigner");



    let tampered = [
        ClaimVoucher { amount: 2 * v.amount, ..v },
        ClaimVoucher { fee: v.fee - 1, ..v },
        ClaimVoucher { lots_hash: [0x33; 32], ..v },
        ClaimVoucher { ledger_ref: [0x44; 32], ..v },
        ClaimVoucher { nonce: 2, ..v },
        ClaimVoucher { expiry: v.expiry + 1, ..v },
    ];
    for sent in tampered {
        let ixs = env.claim_ixs(&p, &v, sent);
        expect_err(send(&mut env, &ixs), "VoucherMessageMismatch");
    }


    let other = env.new_player();
    let msg_other = build_message_v4(&cot_core::ID, &pk_of(&other.kp), &v, LOTS);
    let ixs = [Env::ed25519_ix(&env.voucher_key, &msg_other), env.claim_ix(&p, v)];
    expect_err(send(&mut env, &ixs), "VoucherMessageMismatch");


    let ixs = [env.claim_ix(&p, v)];
    expect_err(send(&mut env, &ixs), "MissingEd25519Instruction");


    let old = ClaimVoucher { expiry: now - 1, ..v };
    let ixs = env.claim_ixs(&p, &old, old);
    expect_err(send(&mut env, &ixs), "VoucherExpired");


    let far = ClaimVoucher { expiry: now + 3_600, ..v };
    let ixs = env.claim_ixs(&p, &far, far);
    expect_err(send(&mut env, &ixs), "VoucherExpiryTooFar");


    let mut v1 = msg;
    v1[..12].copy_from_slice(b"COT_CLAIM_V1");
    let ixs = [Env::ed25519_ix(&env.voucher_key, &v1), env.claim_ix(&p, v)];
    expect_err(send(&mut env, &ixs), "VoucherMessageMismatch");






    let mut e = Env::ed25519_ix(&env.voucher_key, &msg);
    e.data[14..16].copy_from_slice(&0u16.to_le_bytes());
    let ixs = [e, env.claim_ix(&p, v)];
    expect_err(send(&mut env, &ixs), "Ed25519CrossInstructionReference");


    env.claim_with(&p, v).unwrap();
}

#[test]
fn claim_pays_only_the_signing_players_own_token_account() {
    let mut env = Env::ready();
    let p = env.new_player();
    let thief = env.new_player();
    let kp = p.kp.insecure_clone();
    let v = env.voucher(10 * ONE, 1);


    let mut ixs = env.claim_ixs(&p, &v, v);
    ixs[1].accounts[4].pubkey = to_addr(&thief.token);
    expect_err(env.send(&ixs, &kp, &[]), "ConstraintTokenOwner");


    let [ed, claim] = env.claim_ixs(&p, &v, v);
    let mut data = vec![2u8, 0, 0, 0];
    data.extend_from_slice(&1u64.to_le_bytes());
    let transfer = Instruction {
        program_id: addr(SYSTEM_PROGRAM),
        accounts: vec![AccountMeta::new(kp.pubkey(), true), AccountMeta::new(env.treasury_sol.pubkey(), false)],
        data,
    };
    expect_err(env.send(&[ed.clone(), transfer, claim.clone()], &kp, &[]), "MissingEd25519Instruction");


    let v2 = ClaimVoucher { nonce: 2, ..v };
    let claim2 = env.claim_ix(&p, v2);
    expect_err(env.send(&[ed, claim, claim2], &kp, &[]), "MissingEd25519Instruction");


    let mut ixs = env.claim_ixs(&p, &v, v);
    ixs[1].accounts[2].pubkey = to_addr(&thief.state);
    expect_err(env.send(&ixs, &kp, &[]), "ConstraintSeeds");


    env.claim(&p, 10 * ONE, 5).unwrap();
    expect_err(env.claim(&p, 10 * ONE, 4), "NonceNotIncreasing");
}

#[test]
fn voucher_signer_rotation_revokes_old_key() {
    let mut env = Env::ready();
    let admin = env.admin.insecure_clone();
    let p = env.new_player();
    let new_key = SigningKey::from_bytes(&[8u8; 32]);
    let new_signer = Pubkey::new_from_array(new_key.verifying_key().to_bytes());
    env.update_config(
        &admin,
        cot_core::UpdateConfigParams { voucher_signer: Some(new_signer), ..Default::default() },
    )
    .unwrap();
    expect_err(env.claim(&p, 10 * ONE, 1), "WrongVoucherSigner");
    env.voucher_key = new_key;
    env.claim(&p, 10 * ONE, 1).unwrap();
}





#[test]
fn admin_rotation_is_two_step() {
    let mut env = Env::ready();
    let old = env.admin.insecure_clone();
    let guardian = env.guardian.insecure_clone();
    let next = Keypair::new();
    env.svm.airdrop(&next.pubkey(), 10_000_000_000).unwrap();
    let accept = |by: &Keypair| {
        ix(
            cot_core::accounts::AcceptAdmin { new_admin: pk_of(by), config: pda(&[CONFIG_SEED]) },
            cot_core::instruction::AcceptAdmin {},
        )
    };


    expect_err(env.send(&[accept(&next)], &next, &[]), "NotPendingAdmin");
    env.update_config(&old, cot_core::UpdateConfigParams { new_admin: Some(pk_of(&next)), ..Default::default() })
        .unwrap();

    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!(cfg.admin, pk_of(&old));

    let stranger = Keypair::new();
    env.svm.airdrop(&stranger.pubkey(), 10_000_000_000).unwrap();
    expect_err(env.send(&[accept(&stranger)], &stranger, &[]), "NotPendingAdmin");

    env.send(&[accept(&next)], &next, &[]).unwrap();
    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!(cfg.admin, pk_of(&next));
    assert_eq!(cfg.pending_admin, Pubkey::default());

    expect_err(
        env.update_config(&old, cot_core::UpdateConfigParams { daily_claim_cap: Some(1), ..Default::default() }),
        "NotAdmin",
    );
    env.pause(&guardian).unwrap();
    expect_err(env.unpause(&old), "NotAdmin");
    env.unpause(&next).unwrap();
}






fn settle_caps() -> SettleAmounts {
    SettleAmounts {
        burn: 1_000 * ONE,
        to_treasury: 1_000 * ONE,
        to_referral: 1_000 * ONE,
        to_events: 1_000 * ONE,
        from_events: 1_000 * ONE,
        from_referral: 1_000 * ONE,
    }
}

impl Env {
    fn ledger_head(&self) -> Pubkey {
        pda(&[LEDGER_HEAD_SEED])
    }

    fn init_ledger_head(&mut self, by: &Keypair, caps: SettleAmounts) -> Result<Vec<String>, String> {
        let i = ix(
            cot_core::accounts::InitLedgerHead {
                admin: pk_of(by),
                config: self.config,
                ledger_head: self.ledger_head(),
                system_program: to_pk(&addr(SYSTEM_PROGRAM)),
            },
            cot_core::instruction::InitLedgerHead { caps },
        );
        self.send_logs(&[i], by, &[])
    }

    fn set_settle_caps(&mut self, by: &Keypair, caps: SettleAmounts) -> Result<Vec<String>, String> {
        let i = ix(
            cot_core::accounts::SetSettleCaps {
                admin: pk_of(by),
                config: self.config,
                ledger_head: self.ledger_head(),
            },
            cot_core::instruction::SetSettleCaps { caps },
        );
        self.send_logs(&[i], by, &[])
    }

    fn settle_accounts(&self, settler: &Pubkey) -> cot_core::accounts::SettleEpoch {
        cot_core::accounts::SettleEpoch {
            settler: *settler,
            config: self.config,
            ledger_head: self.ledger_head(),
            mint: self.mint,
            vault_authority: self.vault_authority,
            rewards_vault: self.rewards_vault,
            referral_vault: self.referral_vault,
            events_vault: self.events_vault,
            treasury: self.treasury,
            token_program: self.token_program,
        }
    }

    fn settle_by(&mut self, by: &Keypair, args: SettleEpochArgs) -> Result<Vec<String>, String> {
        let i = ix(self.settle_accounts(&pk_of(by)), cot_core::instruction::SettleEpoch { args });
        self.send_logs(&[i], by, &[])
    }

    fn settle(&mut self, args: SettleEpochArgs) -> Result<Vec<String>, String> {
        let s = self.settler.insecure_clone();
        self.settle_by(&s, args)
    }


    fn last_ended_epoch(&self) -> u64 {
        (self.now() / LEDGER_EPOCH_SECS) as u64 - 1
    }



    fn ready_ledger() -> Env {
        let mut env = Env::ready();
        env.set_up_ledger();
        env
    }


    fn set_up_ledger(&mut self) {
        let admin = self.admin.insecure_clone();
        self.init_ledger_head(&admin, settle_caps()).expect("init ledger head");
        let p = self.new_player();

        self.spend(&p, 10_000 * ONE).unwrap();
    }
}


fn epoch_args(epoch: u64, root: [u8; 32], leaf_count: u64, prev_hash: [u8; 32], amounts: SettleAmounts) -> SettleEpochArgs {
    SettleEpochArgs {
        epoch,
        root,
        leaf_count,
        prev_hash,
        hash: epoch_hash(epoch, &root, leaf_count, &prev_hash),
        amounts,
    }
}

#[test]
fn ledger_head_init_admin_only_once_and_caps_admin_only() {
    let mut env = Env::ready();
    let admin = env.admin.insecure_clone();
    let settler = env.settler.insecure_clone();
    let guardian = env.guardian.insecure_clone();


    let e = env.last_ended_epoch();
    expect_err(env.settle(epoch_args(e, [1; 32], 1, LEDGER_GENESIS, SettleAmounts::default())), "AccountNotInitialized");

    expect_err(env.init_ledger_head(&settler, settle_caps()), "NotAdmin");
    expect_err(env.init_ledger_head(&guardian, settle_caps()), "NotAdmin");
    let logs = env.init_ledger_head(&admin, settle_caps()).unwrap();
    let ev = events::<SettleCapsUpdated>(&logs);
    assert_eq!(ev.len(), 1);
    assert!(ev[0].initial);
    assert_eq!(ev[0].caps, settle_caps());

    assert!(env.init_ledger_head(&admin, SettleAmounts::default()).is_err());

    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!(head.version, LEDGER_HEAD_VERSION);
    assert_eq!(head.epochs_settled, 0);
    assert_eq!(head.last_hash, LEDGER_GENESIS);
    assert_eq!(head.caps, settle_caps());

    let small = SettleAmounts { burn: 5, ..Default::default() };
    expect_err(env.set_settle_caps(&settler, small), "NotAdmin");
    expect_err(env.set_settle_caps(&guardian, small), "NotAdmin");
    let logs = env.set_settle_caps(&admin, small).unwrap();
    assert!(!events::<SettleCapsUpdated>(&logs)[0].initial);
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!(head.caps, small);
}

#[test]
fn settle_only_by_settler() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let guardian = env.guardian.insecure_clone();
    let stranger = Keypair::new();
    env.svm.airdrop(&stranger.pubkey(), 10_000_000_000).unwrap();
    let e = env.last_ended_epoch();
    let args = epoch_args(e, [1; 32], 1, LEDGER_GENESIS, SettleAmounts::default());

    expect_err(env.settle_by(&admin, args), "NotSettler");
    expect_err(env.settle_by(&guardian, args), "NotSettler");
    expect_err(env.settle_by(&stranger, args), "NotSettler");
    env.settle(args).unwrap();


    let next = Keypair::new();
    env.svm.airdrop(&next.pubkey(), 10_000_000_000).unwrap();
    env.update_config(&admin, cot_core::UpdateConfigParams { settler: Some(pk_of(&next)), ..Default::default() })
        .unwrap();
    env.warp(LEDGER_EPOCH_SECS);
    let args2 = epoch_args(e + 1, [2; 32], 1, args.hash, SettleAmounts::default());
    expect_err(env.settle(args2), "NotSettler");
    env.settle_by(&next, args2).unwrap();
}

#[test]
fn settle_anchors_root_and_hash_in_ledger_head() {
    let mut env = Env::ready_ledger();
    let e = env.last_ended_epoch();
    let root = [0xab; 32];
    let args = epoch_args(e, root, 3, LEDGER_GENESIS, SettleAmounts::default());


    expect_err(env.settle(epoch_args(e, root, 3, [5; 32], SettleAmounts::default())), "PrevHashMismatch");

    expect_err(env.settle(SettleEpochArgs { root: [0xac; 32], ..args }), "EpochHashMismatch");
    expect_err(env.settle(SettleEpochArgs { leaf_count: 4, ..args }), "EpochHashMismatch");
    expect_err(env.settle(SettleEpochArgs { hash: [7; 32], ..args }), "EpochHashMismatch");

    let logs = env.settle(args).unwrap();
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!(head.epochs_settled, 1);
    assert_eq!(head.last_epoch, e);
    assert_eq!(head.last_root, root);
    assert_eq!(head.last_leaf_count, 3);
    assert_eq!(head.last_hash, args.hash);
    assert_eq!(head.last_settled_ts, env.now());

    let ev = events::<EpochSettled>(&logs);
    assert_eq!(ev.len(), 1);
    assert_eq!(ev[0].settler, pk_of(&env.settler));
    assert_eq!(ev[0].epoch, e);
    assert_eq!(ev[0].root, root);
    assert_eq!(ev[0].leaf_count, 3);
    assert_eq!(ev[0].prev_hash, LEDGER_GENESIS);
    assert_eq!(ev[0].hash, args.hash);
    assert_eq!(ev[0].skipped_epochs, 0);
    assert_eq!(ev[0].epochs_settled, 1);
}

#[test]
fn settle_epochs_strictly_increasing_and_chained() {
    let mut env = Env::ready_ledger();
    let none = SettleAmounts::default();
    let e = env.last_ended_epoch() - 40;
    let a1 = epoch_args(e, [1; 32], 2, LEDGER_GENESIS, none);
    env.settle(a1).unwrap();


    expect_err(env.settle(a1), "EpochAlreadySettled");
    expect_err(env.settle(epoch_args(e - 1, [1; 32], 2, LEDGER_GENESIS, none)), "EpochAlreadySettled");
    expect_err(env.settle(epoch_args(e, [9; 32], 2, a1.hash, none)), "EpochAlreadySettled");


    expect_err(env.settle(epoch_args(e + 1, [2; 32], 1, LEDGER_GENESIS, none)), "PrevHashMismatch");
    let a2 = epoch_args(e + 1, [2; 32], 1, a1.hash, none);
    env.settle(a2).unwrap();



    let empty1 = epoch_hash(e + 2, &LEDGER_GENESIS, 0, &a2.hash);
    let empty2 = epoch_hash(e + 3, &LEDGER_GENESIS, 0, &empty1);
    expect_err(env.settle(epoch_args(e + 4, [4; 32], 1, a2.hash, none)), "PrevHashMismatch");

    let fake = epoch_hash(e + 3, &[3; 32], 1, &empty1);
    expect_err(env.settle(epoch_args(e + 4, [4; 32], 1, fake, none)), "PrevHashMismatch");
    let a4 = epoch_args(e + 4, [4; 32], 1, empty2, none);
    let logs = env.settle(a4).unwrap();
    assert_eq!(events::<EpochSettled>(&logs)[0].skipped_epochs, 2);


    let a5 = epoch_args(e + 5, LEDGER_GENESIS, 0, a4.hash, none);
    env.settle(a5).unwrap();


    let mut h = a5.hash;
    for k in 6..6 + MAX_SETTLE_GAP_EPOCHS + 1 {
        h = epoch_hash(e + k, &LEDGER_GENESIS, 0, &h);
    }
    let too_far = e + 6 + MAX_SETTLE_GAP_EPOCHS + 1;
    expect_err(env.settle(epoch_args(too_far, [6; 32], 1, h, none)), "SettleGapTooLarge");

    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!(head.epochs_settled, 4);
    assert_eq!(head.last_epoch, e + 5);
    assert_eq!(head.last_hash, a5.hash);
}

#[test]
fn settle_rejects_epoch_that_has_not_ended() {
    let mut env = Env::ready_ledger();
    let none = SettleAmounts::default();
    let current = (env.now() / LEDGER_EPOCH_SECS) as u64;
    expect_err(env.settle(epoch_args(current, [1; 32], 1, LEDGER_GENESIS, none)), "EpochNotEnded");
    expect_err(env.settle(epoch_args(current + 1_000, [1; 32], 1, LEDGER_GENESIS, none)), "EpochNotEnded");
    expect_err(env.settle(epoch_args(u64::MAX, [1; 32], 1, LEDGER_GENESIS, none)), "MathOverflow");

    env.warp(LEDGER_EPOCH_SECS);
    env.settle(epoch_args(current, [1; 32], 1, LEDGER_GENESIS, none)).unwrap();
}

#[test]
fn settle_moves_chest_shares_and_vault_exits() {
    let mut env = Env::ready_ledger();
    let e = env.last_ended_epoch();
    let supply = mint_supply(&env.svm, &env.mint);
    let rewards = token_amount(&env.svm, &env.rewards_vault);
    let referral = token_amount(&env.svm, &env.referral_vault);
    let events_v = token_amount(&env.svm, &env.events_vault);
    let treasury = token_amount(&env.svm, &env.treasury);
    assert_eq!(referral, 1_000 * ONE);
    assert_eq!(events_v, 500 * ONE);
    let cfg_before: Config = read(&env.svm, &env.config);



    let amounts = SettleAmounts {
        burn: 200 * ONE,
        to_treasury: 150 * ONE,
        to_referral: 100 * ONE,
        to_events: 50 * ONE,
        from_events: 300 * ONE,
        from_referral: 120 * ONE,
    };
    let logs = env.settle(epoch_args(e, [1; 32], 5, LEDGER_GENESIS, amounts)).unwrap();

    assert_eq!(mint_supply(&env.svm, &env.mint), supply - 200 * ONE, "real burn");
    assert_eq!(token_amount(&env.svm, &env.treasury), treasury + 150 * ONE);
    assert_eq!(token_amount(&env.svm, &env.referral_vault), referral + 100 * ONE - 120 * ONE);
    assert_eq!(token_amount(&env.svm, &env.events_vault), events_v + 50 * ONE - 300 * ONE);
    assert_eq!(
        token_amount(&env.svm, &env.rewards_vault),
        rewards + 300 * ONE + 120 * ONE - 200 * ONE - 150 * ONE - 100 * ONE - 50 * ONE
    );

    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!(cfg.total_burned, cfg_before.total_burned + 200 * ONE);
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!(head.totals, amounts);
    let ev = events::<EpochSettled>(&logs);
    assert_eq!(ev[0].amounts, amounts);
    assert_eq!(ev[0].totals, amounts);


    env.warp(LEDGER_EPOCH_SECS);
    let prev = head.last_hash;
    let small = SettleAmounts { from_events: 10 * ONE, ..Default::default() };
    env.settle(epoch_args(e + 1, [2; 32], 1, prev, small)).unwrap();
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!(head.totals.from_events, 310 * ONE);
    assert_eq!(head.totals.burn, 200 * ONE);
}

#[test]
fn settle_amounts_bounded_by_per_epoch_caps() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let e = env.last_ended_epoch() - 10;
    let caps = SettleAmounts {
        burn: 10 * ONE,
        to_treasury: 10 * ONE,
        to_referral: 10 * ONE,
        to_events: 10 * ONE,
        from_events: 10 * ONE,
        from_referral: 10 * ONE,
    };
    env.set_settle_caps(&admin, caps).unwrap();


    let over = [
        SettleAmounts { burn: 10 * ONE + 1, ..Default::default() },
        SettleAmounts { to_treasury: 10 * ONE + 1, ..Default::default() },
        SettleAmounts { to_referral: 10 * ONE + 1, ..Default::default() },
        SettleAmounts { to_events: 10 * ONE + 1, ..Default::default() },
        SettleAmounts { from_events: 10 * ONE + 1, ..Default::default() },
        SettleAmounts { from_referral: 10 * ONE + 1, ..Default::default() },
    ];
    for a in over {
        expect_err(env.settle(epoch_args(e, [1; 32], 1, LEDGER_GENESIS, a)), "SettleCapExceeded");
    }

    let a1 = epoch_args(e, [1; 32], 1, LEDGER_GENESIS, caps);
    env.settle(a1).unwrap();



    expect_err(env.set_settle_caps(&admin, SettleAmounts::default()), "SettleCapBelowWindowUse");
    env.warp(SETTLE_WINDOW_SECS);
    env.set_settle_caps(&admin, SettleAmounts::default()).unwrap();
    let one = SettleAmounts { burn: 1, ..Default::default() };
    expect_err(env.settle(epoch_args(e + 1, [2; 32], 1, a1.hash, one)), "SettleCapExceeded");
    env.settle(epoch_args(e + 1, [2; 32], 1, a1.hash, SettleAmounts::default())).unwrap();
}

#[test]
fn settle_rejects_more_than_the_vaults_hold() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let e = env.last_ended_epoch();


    let big = SettleAmounts {
        burn: MAX_SETTLE_CAP,
        to_treasury: MAX_SETTLE_CAP,
        to_referral: MAX_SETTLE_CAP,
        to_events: MAX_SETTLE_CAP,
        from_events: MAX_SETTLE_CAP,
        from_referral: MAX_SETTLE_CAP,
    };
    env.set_settle_caps(&admin, big).unwrap();
    let events_v = token_amount(&env.svm, &env.events_vault);
    let referral = token_amount(&env.svm, &env.referral_vault);
    let rewards = token_amount(&env.svm, &env.rewards_vault);

    let try_amounts = |a: SettleAmounts| epoch_args(e, [1; 32], 1, LEDGER_GENESIS, a);
    expect_err(env.settle(try_amounts(SettleAmounts { from_events: events_v + 1, ..Default::default() })), "InsufficientVault");
    expect_err(env.settle(try_amounts(SettleAmounts { from_referral: referral + 1, ..Default::default() })), "InsufficientVault");
    expect_err(env.settle(try_amounts(SettleAmounts { burn: rewards + 1, ..Default::default() })), "InsufficientVault");



    expect_err(
        env.settle(try_amounts(SettleAmounts { burn: u64::MAX, to_treasury: 1, ..Default::default() })),
        "SettleCapExceeded",
    );

    let all = SettleAmounts { from_events: events_v, to_treasury: rewards + events_v, ..Default::default() };
    env.settle(try_amounts(all)).unwrap();
    assert_eq!(token_amount(&env.svm, &env.rewards_vault), 0);
    assert_eq!(token_amount(&env.svm, &env.events_vault), 0);
}

#[test]
fn settle_blocked_while_paused() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let guardian = env.guardian.insecure_clone();
    let e = env.last_ended_epoch();
    let args = epoch_args(e, [1; 32], 1, LEDGER_GENESIS, SettleAmounts { burn: ONE, ..Default::default() });
    env.pause(&guardian).unwrap();
    expect_err(env.settle(args), "Paused");
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!(head.epochs_settled, 0);
    env.unpause(&admin).unwrap();
    env.settle(args).unwrap();
}

#[test]
fn settle_rejects_substituted_accounts() {
    let mut env = Env::ready_ledger();
    let settler = env.settler.insecure_clone();
    let e = env.last_ended_epoch();
    let args = epoch_args(e, [1; 32], 1, LEDGER_GENESIS, SettleAmounts { to_treasury: ONE, ..Default::default() });
    let va = env.vault_authority;
    let send = |env: &mut Env, accounts: cot_core::accounts::SettleEpoch| {
        let i = ix(accounts, cot_core::instruction::SettleEpoch { args });
        env.send(&[i], &settler, &[])
    };


    let mut a = env.settle_accounts(&pk_of(&settler));
    a.treasury = env.set_token_account(&pk_of(&settler), 0);
    expect_err(send(&mut env, a), "ConstraintHasOne");


    for which in 0..3 {
        let mut a = env.settle_accounts(&pk_of(&settler));
        let fake = env.set_token_account(&va, 1_000 * ONE);
        match which {
            0 => a.rewards_vault = fake,
            1 => a.referral_vault = fake,
            _ => a.events_vault = fake,
        }
        expect_err(send(&mut env, a), "ConstraintSeeds");
    }


    let mut a = env.settle_accounts(&pk_of(&settler));
    a.ledger_head = env.config;
    assert!(send(&mut env, a).is_err());

    env.settle(args).unwrap();
}





impl Env {
    fn cancel_accounts(&self, settler: &Pubkey, wallet: &Pubkey) -> cot_core::accounts::CancelNonce {
        cot_core::accounts::CancelNonce {
            settler: *settler,
            config: self.config,
            wallet: *wallet,
            player_state: pda(&[PLAYER_SEED, wallet.as_ref()]),
            system_program: to_pk(&addr(SYSTEM_PROGRAM)),
            instructions_sysvar: to_pk(&addr("Sysvar1nstructions1111111111111111111111111")),
        }
    }



    fn cancel_ixs(&self, by: &Pubkey, wallet: &Pubkey, key: &SigningKey, signed: &ClaimVoucher, sent: ClaimVoucher) -> [Instruction; 2] {
        let msg = build_message_v4(&cot_core::ID, wallet, signed, LOTS);
        let c = ix(self.cancel_accounts(by, wallet), cot_core::instruction::CancelNonce { voucher: sent });
        [Self::ed25519_ix(key, &msg), c]
    }

    fn cancel_by(&mut self, by: &Keypair, wallet: &Pubkey, v: ClaimVoucher) -> Result<Vec<String>, String> {
        let key = self.voucher_key.clone();
        let ixs = self.cancel_ixs(&pk_of(by), wallet, &key, &v, v);
        self.send_logs(&ixs, by, &[])
    }


    fn cancel(&mut self, wallet: &Pubkey, v: ClaimVoucher) -> Result<Vec<String>, String> {
        let s = self.settler.insecure_clone();
        self.cancel_by(&s, wallet, v)
    }
}

#[test]
fn cancel_nonce_only_by_settler_and_only_after_expiry() {
    let mut env = Env::ready();
    let p = env.new_player();
    let wallet = pk_of(&p.kp);
    let v = env.voucher(10 * ONE, 1);
    let (admin, guardian) = (env.admin.insecure_clone(), env.guardian.insecure_clone());


    expect_err(env.cancel(&wallet, v), "VoucherNotExpired");
    env.warp(v.expiry - env.now());
    expect_err(env.cancel(&wallet, v), "VoucherNotExpired");



    env.warp(1);
    expect_err(env.cancel(&wallet, v), "VoucherNotExpired");
    env.warp(MAX_VOUCHER_TTL_SECS - 1);
    expect_err(env.cancel(&wallet, v), "VoucherNotExpired");
    env.warp(1);

    for k in [&admin, &guardian, &p.kp] {
        expect_err(env.cancel_by(k, &wallet, v), "NotSettler");
    }
    let logs = env.cancel(&wallet, v).unwrap();
    let ev = events::<NonceCancelled>(&logs);
    assert_eq!(ev.len(), 1);
    assert_eq!((ev[0].settler, ev[0].player, ev[0].nonce, ev[0].expiry), (pk_of(&env.settler), wallet, 1, v.expiry));
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!((ps.last_nonce, ps.last_cancelled_nonce, ps.last_claim_ts), (1, 1, 0));


    expect_err(env.claim(&p, 10 * ONE, 1), "NonceNotIncreasing");
    expect_err(env.cancel(&wallet, v), "NonceNotIncreasing");

    env.claim(&p, 10 * ONE, 2).unwrap();
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!((ps.last_nonce, ps.last_cancelled_nonce), (2, 1));
}

#[test]
fn claim_and_cancel_of_one_nonce_never_both_succeed() {
    let mut env = Env::ready();
    let p = env.new_player();
    let wallet = pk_of(&p.kp);
    let v = env.voucher(10 * ONE, 1);
    env.claim_with(&p, v).unwrap();
    env.warp(v.expiry - env.now() + MAX_VOUCHER_TTL_SECS + 1);

    expect_err(env.cancel(&wallet, v), "NonceNotIncreasing");
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!((ps.last_nonce, ps.last_cancelled_nonce), (1, 0));
}

#[test]
fn cancel_nonce_creates_the_player_state_of_a_new_wallet() {
    let mut env = Env::ready();
    let kp = Keypair::new();
    env.svm.airdrop(&kp.pubkey(), 10_000_000_000).unwrap();
    let wallet = pk_of(&kp);
    let state = pda(&[PLAYER_SEED, wallet.as_ref()]);
    let token = env.set_token_account(&wallet, 100_000 * ONE);
    let p = Player { kp, token, state };
    let v = env.voucher(10 * ONE, 3);
    env.warp(CANCEL_WAIT);

    let settler_before = lamports(&env.svm, &pk_of(&env.settler));
    let logs = env.cancel(&wallet, v).unwrap();


    let reg = events::<PlayerRegistered>(&logs);
    assert_eq!(reg.len(), 1);
    assert_eq!((reg[0].player, reg[0].ts), (wallet, env.now()));
    let ps: PlayerState = read(&env.svm, &state);
    assert_eq!((ps.owner, ps.created_ts, ps.last_nonce, ps.last_cancelled_nonce), (wallet, env.now(), 3, 3));
    assert_eq!(ps.bump, Pubkey::find_program_address(&[PLAYER_SEED, wallet.as_ref()], &cot_core::ID).1);

    assert!(lamports(&env.svm, &pk_of(&env.settler)) < settler_before);


    let i = ix(
        cot_core::accounts::InitPlayer { player: wallet, player_state: state, system_program: to_pk(&addr(SYSTEM_PROGRAM)) },
        cot_core::instruction::InitPlayer {},
    );
    let kp = p.kp.insecure_clone();
    assert!(env.send(&[i], &kp, &[]).is_err());
    expect_err(env.claim(&p, 10 * ONE, 3), "NonceNotIncreasing");
    env.claim(&p, 10 * ONE, 4).unwrap();


    let v = env.voucher(10 * ONE, 5);
    env.warp(CANCEL_WAIT);
    let logs = env.cancel(&wallet, v).unwrap();
    assert!(events::<PlayerRegistered>(&logs).is_empty());
    assert_eq!(events::<NonceCancelled>(&logs).len(), 1);
}

#[test]
fn cancel_nonce_works_while_paused_and_keeps_other_players_apart() {
    let mut env = Env::ready();
    let a = env.new_player();
    let b = env.new_player();
    let guardian = env.guardian.insecure_clone();
    let v = env.voucher(10 * ONE, 1);
    env.warp(CANCEL_WAIT);
    env.pause(&guardian).unwrap();

    env.cancel(&pk_of(&a.kp), v).unwrap();
    let pb: PlayerState = read(&env.svm, &b.state);
    assert_eq!((pb.last_nonce, pb.last_cancelled_nonce), (0, 0));


    let s = env.settler.insecure_clone();
    let key = env.voucher_key.clone();
    let v9 = ClaimVoucher { nonce: 9, ..v };
    let mut ixs = env.cancel_ixs(&pk_of(&s), &pk_of(&b.kp), &key, &v9, v9);
    let mut accounts = env.cancel_accounts(&pk_of(&s), &pk_of(&b.kp));
    accounts.player_state = a.state;
    ixs[1] = ix(accounts, cot_core::instruction::CancelNonce { voucher: v9 });
    expect_err(env.send(&ixs, &s, &[]), "ConstraintSeeds");
}



#[test]
fn cancel_nonce_requires_the_signed_voucher_of_that_wallet() {
    let mut env = Env::ready();
    let p = env.new_player();
    let other = env.new_player();
    let wallet = pk_of(&p.kp);
    let settler = env.settler.insecure_clone();
    let s = pk_of(&settler);
    let key = env.voucher_key.clone();
    let v = env.voucher(10 * ONE, 1);
    env.warp(CANCEL_WAIT);


    let alone = ix(env.cancel_accounts(&s, &wallet), cot_core::instruction::CancelNonce { voucher: v });
    expect_err(env.send(&[alone], &settler, &[]), "MissingEd25519Instruction");


    let rogue = SigningKey::from_bytes(&[9u8; 32]);
    let ixs = env.cancel_ixs(&s, &wallet, &rogue, &v, v);
    expect_err(env.send(&ixs, &settler, &[]), "WrongVoucherSigner");


    for sent in [
        ClaimVoucher { nonce: u64::MAX, ..v },
        ClaimVoucher { expiry: v.expiry - 1, ..v },
        ClaimVoucher { amount: v.amount + 1, ..v },
    ] {
        let ixs = env.cancel_ixs(&s, &wallet, &key, &v, sent);
        expect_err(env.send(&ixs, &settler, &[]), "VoucherMessageMismatch");
    }


    let msg = build_message_v4(&cot_core::ID, &pk_of(&other.kp), &v, LOTS);
    let ixs = [
        Env::ed25519_ix(&key, &msg),
        ix(env.cancel_accounts(&s, &wallet), cot_core::instruction::CancelNonce { voucher: v }),
    ];
    expect_err(env.send(&ixs, &settler, &[]), "VoucherMessageMismatch");


    let ixs = env.cancel_ixs(&s, &wallet, &key, &v, v);
    let filler = ix(
        cot_core::accounts::Pause { authority: pk_of(&env.guardian), config: env.config },
        cot_core::instruction::Pause {},
    );
    let guardian = env.guardian.insecure_clone();
    expect_err(env.send(&[ixs[0].clone(), filler, ixs[1].clone()], &settler, &[&guardian]), "MissingEd25519Instruction");


    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!((ps.last_nonce, ps.last_cancelled_nonce), (0, 0));
    env.cancel(&wallet, v).unwrap();
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!((ps.last_nonce, ps.last_cancelled_nonce), (1, 1));
}





#[test]
fn cancel_waits_one_max_ttl_so_a_lower_live_voucher_still_pays() {
    let mut env = Env::ready();
    let p = env.new_player();
    let wallet = pk_of(&p.kp);
    let t0 = env.now();

    let n1 = ClaimVoucher { expiry: t0 + MAX_TTL, ..env.voucher(10 * ONE, 1) };
    let n2 = ClaimVoucher { expiry: t0 + 60, ..env.voucher(10 * ONE, 2) };


    env.warp(61);
    expect_err(env.cancel(&wallet, n2), "VoucherNotExpired");
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!(ps.last_nonce, 0);

    env.claim_with(&p, n1).unwrap();


    env.warp(n2.expiry + MAX_VOUCHER_TTL_SECS - env.now() + 1);
    env.cancel(&wallet, n2).unwrap();
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!((ps.last_nonce, ps.last_cancelled_nonce), (2, 2));
}




#[test]
fn cancel_wait_does_not_follow_the_config_ttl() {
    let mut env = Env::ready();
    let admin = env.admin.insecure_clone();
    let p = env.new_player();
    let wallet = pk_of(&p.kp);
    let ttl = |secs: i64| cot_core::UpdateConfigParams { voucher_max_ttl_secs: Some(secs), ..Default::default() };

    expect_err(env.update_config(&admin, ttl(901)), "VoucherTtlOutOfBounds");
    expect_err(env.update_config(&admin, ttl(86_400)), "VoucherTtlOutOfBounds");
    env.update_config(&admin, ttl(900)).unwrap();


    let t0 = env.now();
    let n1 = ClaimVoucher { expiry: t0 + 900, ..env.voucher(10 * ONE, 1) };
    let n2 = ClaimVoucher { expiry: t0 + 10, ..env.voucher(10 * ONE, 2) };


    env.update_config(&admin, ttl(60)).unwrap();
    env.warp(10 + 60 + 1);
    expect_err(env.cancel(&wallet, n2), "VoucherNotExpired");
    env.warp(850 - 71);
    expect_err(env.cancel(&wallet, n2), "VoucherNotExpired");
    env.claim_with(&p, n1).unwrap();

    env.warp(n2.expiry + 900 - env.now());
    expect_err(env.cancel(&wallet, n2), "VoucherNotExpired");
    env.warp(1);
    env.cancel(&wallet, n2).unwrap();
}




#[test]
fn config_stored_with_a_longer_ttl_is_still_bounded() {
    let mut env = Env::ready();
    let admin = env.admin.insecure_clone();
    let p = env.new_player();

    let key = to_addr(&env.config);
    let mut acc = env.svm.get_account(&key).unwrap();
    assert_eq!(acc.data[396..404], MAX_TTL.to_le_bytes());
    acc.data[396..404].copy_from_slice(&86_400i64.to_le_bytes());
    env.svm.set_account(key, acc).unwrap();
    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!(cfg.voucher_max_ttl_secs, 86_400);

    let far = ClaimVoucher { expiry: env.now() + 901, ..env.voucher(10 * ONE, 1) };
    expect_err(env.claim_with(&p, far), "VoucherExpiryTooFar");
    let ok = ClaimVoucher { expiry: env.now() + 900, ..far };
    env.claim_with(&p, ok).unwrap();


    let cap = Some(6_000 * ONE);
    expect_err(
        env.update_config(&admin, cot_core::UpdateConfigParams { epoch_claim_cap: cap, ..Default::default() }),
        "VoucherTtlOutOfBounds",
    );
    env.update_config(
        &admin,
        cot_core::UpdateConfigParams { epoch_claim_cap: cap, voucher_max_ttl_secs: Some(900), ..Default::default() },
    )
    .unwrap();
}







fn v3_message(player: &Pubkey, v: &ClaimVoucher) -> Vec<u8> {
    let mut msg = build_message_v4(&cot_core::ID, player, v, 0)[..172].to_vec();
    msg[..12].copy_from_slice(b"COT_CLAIM_V3");
    msg
}

impl Env {

    fn claim_v4_ixs(&self, player: &Player, v: ClaimVoucher, lots: u8) -> [Instruction; 2] {
        let msg = build_message_v4(&cot_core::ID, &pk_of(&player.kp), &v, lots);
        [Self::ed25519_ix(&self.voucher_key, &msg), self.claim_ix(player, v)]
    }

    fn claim_v4(&mut self, player: &Player, v: ClaimVoucher, lots: u8) -> Result<Vec<String>, String> {
        let ixs = self.claim_v4_ixs(player, v, lots);
        let kp = player.kp.insecure_clone();
        self.send_logs(&ixs, &kp, &[])
    }
}

#[test]
fn v4_voucher_floor_allows_one_cent_per_signed_lot() {
    let mut env = Env::ready();
    let p = env.new_player();
    let gross = 100 * ONE;
    let floor = 3 * ONE;


    let low = ClaimVoucher { fee: floor - 2 * FEE_CENT_BASE_UNITS - 1, ..env.voucher(gross, 1) };
    expect_err(env.claim_v4(&p, low, 2), "ClaimFeeBelowFloor");
    let ok = ClaimVoucher { fee: floor - 2 * FEE_CENT_BASE_UNITS, ..env.voucher(gross, 1) };
    let logs = env.claim_v4(&p, ok, 2).unwrap();
    let ev = events::<Claimed>(&logs);
    assert_eq!((ev[0].gross, ev[0].fee, ev[0].net), (gross, ok.fee, gross - ok.fee));
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!(ps.last_nonce, 1);
}

#[test]
fn v4_voucher_lot_count_must_be_1_to_max_claim_lots() {
    let mut env = Env::ready();
    let p = env.new_player();
    let v = env.voucher(10 * ONE, 1);
    expect_err(env.claim_v4(&p, v, 0), "InvalidLotCount");
    expect_err(env.claim_v4(&p, v, MAX_CLAIM_LOTS as u8 + 1), "InvalidLotCount");
    expect_err(env.claim_v4(&p, v, u8::MAX), "InvalidLotCount");
    env.claim_v4(&p, v, MAX_CLAIM_LOTS as u8).unwrap();
}

#[test]
fn v4_lot_count_is_covered_by_the_signature() {
    let mut env = Env::ready();
    let p = env.new_player();


    let v = ClaimVoucher { fee: 3 * ONE / 10 - 8 * FEE_CENT_BASE_UNITS, ..env.voucher(10 * ONE, 1) };
    let mut ixs = env.claim_v4_ixs(&p, v, 2);
    *ixs[0].data.last_mut().unwrap() = 8;
    let kp = p.kp.insecure_clone();
    assert!(env.send(&ixs, &kp, &[]).is_err());
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!(ps.last_nonce, 0);

    let msg = v3_message(&pk_of(&p.kp), &v);
    let mut forged = msg.to_vec();
    forged[..12].copy_from_slice(VOUCHER_DOMAIN_V4);
    forged.push(8);
    let sig = env.voucher_key.sign(&msg).to_bytes();
    let mut ed = Env::ed25519_ix(&env.voucher_key, &forged);
    ed.data[48..112].copy_from_slice(&sig);
    let ixs = [ed, env.claim_ix(&p, v)];
    assert!(env.send(&ixs, &kp, &[]).is_err());
}

#[test]
fn v3_voucher_neither_claims_nor_cancels() {
    let mut env = Env::ready();
    let p = env.new_player();
    let wallet = pk_of(&p.kp);
    let v = env.voucher(10 * ONE, 1);

    let v3 = Env::ed25519_ix(&env.voucher_key, &v3_message(&wallet, &v));
    let kp = p.kp.insecure_clone();
    let ixs = [v3.clone(), env.claim_ix(&p, v)];
    expect_err(env.send(&ixs, &kp, &[]), "MalformedEd25519Instruction");


    env.warp(CANCEL_WAIT);
    let settler = env.settler.insecure_clone();
    let cancel = ix(env.cancel_accounts(&pk_of(&settler), &wallet), cot_core::instruction::CancelNonce { voucher: v });
    expect_err(env.send(&[v3, cancel.clone()], &settler, &[]), "MalformedEd25519Instruction");

    let msg = build_message_v4(&cot_core::ID, &wallet, &v, 3);
    env.send(&[Env::ed25519_ix(&env.voucher_key, &msg), cancel], &settler, &[]).unwrap();
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!((ps.last_nonce, ps.last_cancelled_nonce), (1, 1));
}




#[test]
fn cancel_nonce_accepts_lot_counts_that_can_never_be_claimed() {
    let mut env = Env::ready();
    let p = env.new_player();
    let wallet = pk_of(&p.kp);
    let settler = env.settler.insecure_clone();
    for (nonce, lots) in [(1, 0), (2, MAX_CLAIM_LOTS as u8 + 1)] {
        let v = env.voucher(10 * ONE, nonce);
        expect_err(env.claim_v4(&p, v, lots), "InvalidLotCount");
        env.warp(CANCEL_WAIT);
        let msg = build_message_v4(&cot_core::ID, &wallet, &v, lots);
        let cancel = ix(env.cancel_accounts(&pk_of(&settler), &wallet), cot_core::instruction::CancelNonce { voucher: v });
        env.send(&[Env::ed25519_ix(&env.voucher_key, &msg), cancel], &settler, &[]).unwrap();
        let ps: PlayerState = read(&env.svm, &p.state);
        assert_eq!((ps.last_nonce, ps.last_cancelled_nonce), (nonce, nonce));
    }
}








fn pack_memo_required_account(mint: &Pubkey, owner: &Pubkey, amount: u64) -> Vec<u8> {
    let mut d = pack_token_account(mint, owner, amount);
    d.push(2);
    d.extend_from_slice(&8u16.to_le_bytes());
    d.extend_from_slice(&1u16.to_le_bytes());
    d.push(1);
    d
}

impl Env {

    fn ready_memo_treasury() -> Env {
        let mut env = Env::ready_with(TOKEN_2022_PROGRAM);
        let admin = pk_of(&env.admin);
        let amount = token_amount(&env.svm, &env.treasury);
        env.svm
            .set_account(
                to_addr(&env.treasury),
                Account {
                    lamports: 2_100_000,
                    data: pack_memo_required_account(&env.mint, &admin, amount),
                    owner: addr(TOKEN_2022_PROGRAM),
                    executable: false,
                    rent_epoch: 0,
                },
            )
            .unwrap();
        env
    }
}


fn memo_meta() -> AccountMeta {
    AccountMeta { pubkey: addr(MEMO_PROGRAM), is_signer: false, is_writable: false }
}

#[test]
fn classic_and_plain_token_2022_treasuries_need_no_memo_program() {
    for program in [TOKEN_PROGRAM, TOKEN_2022_PROGRAM] {
        let mut env = Env::ready_with(program);
        let p = env.new_player();
        let t0 = token_amount(&env.svm, &env.treasury);
        let logs = env.spend_with(&p, 1_000 * ONE, 1, STANDARD).unwrap();
        assert_eq!(token_amount(&env.svm, &env.treasury), t0 + 150 * ONE);
        assert!(!logs.iter().any(|l| l.contains("cot_core treasury transfer")), "no memo without the Memo program");

        let mut i = env.spend_ix(&p, 1_000 * ONE, 2, STANDARD);
        i.accounts.push(memo_meta());
        let kp = p.kp.insecure_clone();
        let logs = env.send_logs(&[i], &kp, &[]).unwrap();
        assert_eq!(token_amount(&env.svm, &env.treasury), t0 + 300 * ONE);
        assert!(logs.iter().any(|l| l.contains("cot_core treasury transfer")), "memo logged");
    }
}

#[test]
fn spend_to_a_memo_required_treasury_emits_the_memo_first() {
    let mut env = Env::ready_memo_treasury();
    let p = env.new_player();
    let t0 = token_amount(&env.svm, &env.treasury);

    expect_err(env.spend_with(&p, 1_000 * ONE, 1, STANDARD), "TreasuryMemoProgramMissing");

    env.spend_with(&p, 1_000 * ONE, 1, LOTTERY).unwrap();

    let mut i = env.spend_ix(&p, 1_000 * ONE, 2, STANDARD);
    i.accounts.push(memo_meta());
    let kp = p.kp.insecure_clone();
    let logs = env.send_logs(&[i], &kp, &[]).unwrap();
    assert_eq!(token_amount(&env.svm, &env.treasury), t0 + 150 * ONE);
    assert!(logs.iter().any(|l| l.contains("cot_core treasury transfer")), "memo logged");
}


const MEMO_V1_PROGRAM: &str = "Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo";

#[test]
fn legacy_memo_v1_program_also_satisfies_a_memo_required_treasury() {



    let mut env = Env::ready_memo_treasury();
    let p = env.new_player();
    let t0 = token_amount(&env.svm, &env.treasury);
    let v1 = AccountMeta { pubkey: addr(MEMO_V1_PROGRAM), is_signer: false, is_writable: false };
    let mut i = env.spend_ix(&p, 1_000 * ONE, 1, STANDARD);
    i.accounts.push(v1.clone());
    let kp = p.kp.insecure_clone();
    let logs = env.send_logs(&[i], &kp, &[]).unwrap();
    assert_eq!(token_amount(&env.svm, &env.treasury), t0 + 150 * ONE);
    assert!(
        logs.iter().any(|l| l.contains(MEMO_V1_PROGRAM)),
        "the memo CPI went to Memo v1"
    );

    let admin = env.admin.insecure_clone();
    env.init_ledger_head(&admin, settle_caps()).expect("init ledger head");
    let last = env.last_ended_epoch();
    let a = epoch_args(last, [7; 32], 1, LEDGER_GENESIS, SettleAmounts { to_treasury: 10 * ONE, ..Default::default() });
    let s = env.settler.insecure_clone();
    let mut i = ix(env.settle_accounts(&pk_of(&s)), cot_core::instruction::SettleEpoch { args: a });
    i.accounts.push(v1);
    env.send(&[i], &s, &[]).unwrap();
    assert_eq!(token_amount(&env.svm, &env.treasury), t0 + 160 * ONE);
}

#[test]
fn settle_to_a_memo_required_treasury_emits_the_memo_first() {
    let mut env = Env::ready_memo_treasury();
    let admin = env.admin.insecure_clone();
    env.init_ledger_head(&admin, settle_caps()).expect("init ledger head");
    let last = env.last_ended_epoch();
    let t0 = token_amount(&env.svm, &env.treasury);
    let a = epoch_args(last, [7; 32], 1, LEDGER_GENESIS, SettleAmounts { to_treasury: 10 * ONE, ..Default::default() });
    expect_err(env.settle(a), "TreasuryMemoProgramMissing");
    let s = env.settler.insecure_clone();
    let mut i = ix(env.settle_accounts(&pk_of(&s)), cot_core::instruction::SettleEpoch { args: a });
    i.accounts.push(memo_meta());
    env.send(&[i], &s, &[]).unwrap();
    assert_eq!(token_amount(&env.svm, &env.treasury), t0 + 10 * ONE);

    let b = epoch_args(last + 1, [8; 32], 1, a.hash, SettleAmounts::default());
    env.warp(LEDGER_EPOCH_SECS);
    env.settle(b).unwrap();
}
















#[test]
fn cancel_nonce_expiry_and_nonce_are_bound_to_the_signed_voucher() {
    let mut env = Env::ready();
    let p = env.new_player();
    let wallet = pk_of(&p.kp);
    let settler = env.settler.insecure_clone();
    let s = pk_of(&settler);
    let key = env.voucher_key.clone();
    let live = env.voucher(10 * ONE, 1);
    assert!(live.expiry > env.now(), "the voucher is still live");




    let past = ClaimVoucher { expiry: env.now() - MAX_VOUCHER_TTL_SECS - 1, ..live };
    let ixs = env.cancel_ixs(&s, &wallet, &key, &live, past);
    expect_err(env.send(&ixs, &settler, &[]), "VoucherMessageMismatch");
    expect_err(env.cancel(&wallet, live), "VoucherNotExpired");


    let max = ClaimVoucher { nonce: u64::MAX, expiry: 0, ..live };
    let ixs = env.cancel_ixs(&s, &wallet, &key, &live, max);
    expect_err(env.send(&ixs, &settler, &[]), "VoucherMessageMismatch");
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!((ps.last_nonce, ps.last_cancelled_nonce), (0, 0));


    env.claim_with(&p, live).unwrap();
    let ps: PlayerState = read(&env.svm, &p.state);
    assert_eq!((ps.last_nonce, ps.last_cancelled_nonce), (1, 0));
}







#[test]
fn settle_caps_bound_real_time_not_only_each_epoch_number() {
    let mut env = Env::ready_ledger();
    let last = env.last_ended_epoch();
    let supply = mint_supply(&env.svm, &env.mint);

    let burn = SettleAmounts { burn: 600 * ONE, ..Default::default() };


    let a0 = epoch_args(last - 5, [7; 32], 1, LEDGER_GENESIS, burn);
    env.settle(a0).unwrap();
    let a1 = epoch_args(last - 4, [7; 32], 1, a0.hash, burn);
    expect_err(env.settle(a1), "SettleWindowCapExceeded");
    assert_eq!(mint_supply(&env.svm, &env.mint), supply - 600 * ONE);


    env.warp(SETTLE_WINDOW_SECS / 2);
    env.settle(a1).unwrap();
    let a2 = epoch_args(last - 3, [7; 32], 1, a1.hash, burn);
    expect_err(env.settle(a2), "SettleWindowCapExceeded");

    env.warp(SETTLE_WINDOW_SECS);
    env.settle(a2).unwrap();
    assert_eq!(mint_supply(&env.svm, &env.mint), supply - 1_800 * ONE);
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!((head.epochs_settled, head.last_epoch), (3, last - 3));
    assert_eq!(head.window_used.burn, 600 * ONE);
}



#[test]
fn settle_window_lets_roots_through_and_tracks_each_field() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let e = env.last_ended_epoch() - 10;
    let full = SettleAmounts { burn: 1_000 * ONE, from_events: 300 * ONE, ..Default::default() };
    let a0 = epoch_args(e, [1; 32], 1, LEDGER_GENESIS, full);
    env.settle(a0).unwrap();


    let a1 = epoch_args(e + 1, [2; 32], 1, a0.hash, SettleAmounts { burn: 1, ..Default::default() });
    expect_err(env.settle(a1), "SettleWindowCapExceeded");
    let a1 = epoch_args(e + 1, [2; 32], 1, a0.hash, SettleAmounts { from_events: 150 * ONE, to_treasury: 1_000 * ONE, ..Default::default() });
    env.settle(a1).unwrap();

    let a2 = epoch_args(e + 2, [3; 32], 1, a1.hash, SettleAmounts::default());
    env.settle(a2).unwrap();






    let low = SettleAmounts { burn: 100 * ONE, ..settle_caps() };
    expect_err(env.set_settle_caps(&admin, low), "SettleCapBelowWindowUse");
    env.warp(SETTLE_WINDOW_SECS * 9 / 10);
    env.set_settle_caps(&admin, low).unwrap();
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!(head.window_used.burn, 100 * ONE);
    let a3 = epoch_args(e + 3, [4; 32], 1, a2.hash, SettleAmounts { burn: ONE, ..Default::default() });
    expect_err(env.settle(a3), "SettleWindowCapExceeded");
    env.warp(SETTLE_WINDOW_SECS / 2);
    let a3 = epoch_args(e + 3, [4; 32], 1, a2.hash, SettleAmounts { burn: 51 * ONE, ..Default::default() });
    expect_err(env.settle(a3), "SettleWindowCapExceeded");
    let a3 = epoch_args(e + 3, [4; 32], 1, a2.hash, SettleAmounts { burn: 50 * ONE, ..Default::default() });
    env.settle(a3).unwrap();
}







#[test]
fn settle_caps_have_a_hard_ceiling() {
    let mut env = Env::ready();
    let admin = env.admin.insecure_clone();
    assert_eq!(MAX_SETTLE_CAP, 2_000_000 * ONE);
    let over = SettleAmounts { from_referral: MAX_SETTLE_CAP + 1, ..settle_caps() };
    expect_err(env.init_ledger_head(&admin, over), "SettleCapAboveMax");
    env.init_ledger_head(&admin, settle_caps()).unwrap();
    expect_err(env.set_settle_caps(&admin, over), "SettleCapAboveMax");
    let over = SettleAmounts { burn: u64::MAX, ..settle_caps() };
    expect_err(env.set_settle_caps(&admin, over), "SettleCapAboveMax");
    let max = SettleAmounts {
        burn: MAX_SETTLE_CAP,
        to_treasury: MAX_SETTLE_CAP,
        to_referral: MAX_SETTLE_CAP,
        to_events: MAX_SETTLE_CAP,
        from_events: MAX_SETTLE_CAP,
        from_referral: MAX_SETTLE_CAP,
    };
    env.set_settle_caps(&admin, max).unwrap();
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!(head.caps, max);
}




#[test]
fn epoch_length_update_keeps_epoch_usage() {
    let mut env = Env::ready();
    let admin = env.admin.insecure_clone();
    env.update_config(&admin, cot_core::UpdateConfigParams { claim_cooldown_secs: Some(0), ..Default::default() })
        .unwrap();
    let players: Vec<Player> = (0..6).map(|_| env.new_player()).collect();

    for q in players.iter().take(4) {
        env.claim(q, 1_000 * ONE, 1).unwrap();
    }
    env.claim(&players[4], 500 * ONE, 1).unwrap();


    env.update_config(&admin, cot_core::UpdateConfigParams { epoch_duration_secs: Some(86_400), ..Default::default() })
        .unwrap();
    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!(cfg.epoch_claimed, 4_500 * ONE);
    expect_err(env.claim(&players[5], 1_000 * ONE, 1), "EpochCapExceeded");



    let before = cfg;
    for secs in [3_600, 7_200, 86_399, 86_401, 2 * 86_400, 7 * 86_400, 0, -86_400] {
        expect_err(
            env.update_config(
                &admin,
                cot_core::UpdateConfigParams {
                    epoch_duration_secs: Some(secs),
                    epoch_claim_cap: Some(6_000 * ONE),
                    ..Default::default()
                },
            ),
            "EpochDurationOutOfBounds",
        );
    }
    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!(
        (cfg.epoch_duration_secs, cfg.epoch_claim_cap, cfg.current_epoch, cfg.epoch_claimed),
        (86_400, before.epoch_claim_cap, before.current_epoch, 4_500 * ONE)
    );



    env.update_config(
        &admin,
        cot_core::UpdateConfigParams {
            guardian: Some(cfg.guardian),
            voucher_signer: Some(cfg.voucher_signer),
            settler: Some(cfg.settler),
            treasury_sol: Some(cfg.treasury_sol),
            split_profiles: Some(cfg.split_profiles),
            daily_claim_cap: Some(cfg.daily_claim_cap),
            epoch_claim_cap: Some(cfg.epoch_claim_cap),
            epoch_duration_secs: Some(cfg.epoch_duration_secs),
            claim_tax: Some(cfg.claim_tax),
            voucher_max_ttl_secs: Some(cfg.voucher_max_ttl_secs),
            min_claim: Some(cfg.min_claim),
            min_wallet_balance: Some(cfg.min_wallet_balance),
            withdraw_fee_lamports: Some(cfg.withdraw_fee_lamports),
            claim_cooldown_secs: Some(cfg.claim_cooldown_secs),
            claim_max_fee_bps: Some(cfg.claim_max_fee_bps),
            ..Default::default()
        },
    )
    .unwrap();
    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!((cfg.current_epoch, cfg.epoch_claimed), (before.current_epoch, 4_500 * ONE));
    expect_err(env.claim(&players[5], 501 * ONE, 1), "EpochCapExceeded");
    env.claim(&players[5], 500 * ONE, 1).unwrap();


    env.warp(86_400);
    let q = env.new_player();
    env.claim(&q, 1_000 * ONE, 1).unwrap();
    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!(cfg.epoch_claimed, 1_000 * ONE);
}




#[test]
fn cap_raise_is_not_retroactive() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let e = env.last_ended_epoch() - 10;
    env.set_settle_caps(&admin, SettleAmounts { burn: 100 * ONE, ..settle_caps() }).unwrap();
    let a0 = epoch_args(e, [1; 32], 1, LEDGER_GENESIS, SettleAmounts { burn: 100 * ONE, ..Default::default() });
    env.settle(a0).unwrap();

    env.warp(SETTLE_WINDOW_SECS / 2);
    env.set_settle_caps(&admin, settle_caps()).unwrap();
    let head: LedgerHead = read(&env.svm, &env.ledger_head());

    assert_eq!((head.window_used.burn, head.last_settled_ts), (50 * ONE, env.now()));

    let a1 = epoch_args(e + 1, [2; 32], 1, a0.hash, SettleAmounts { burn: 1_000 * ONE, ..Default::default() });
    expect_err(env.settle(a1), "SettleWindowCapExceeded");
    let a1 = epoch_args(e + 1, [2; 32], 1, a0.hash, SettleAmounts { burn: 950 * ONE, ..Default::default() });
    env.settle(a1).unwrap();
}




#[test]
fn lowered_cap_recovers_within_one_window() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let e = env.last_ended_epoch() - 10;
    let a0 = epoch_args(e, [1; 32], 1, LEDGER_GENESIS, SettleAmounts { burn: 1_000 * ONE, ..Default::default() });
    env.settle(a0).unwrap();


    let low = SettleAmounts { burn: 100 * ONE, ..settle_caps() };
    env.warp(SETTLE_WINDOW_SECS * 9 / 10 - 1);
    let before = env.raw(&[env.ledger_head()]);
    expect_err(env.set_settle_caps(&admin, low), "SettleCapBelowWindowUse");
    assert_eq!(env.raw(&[env.ledger_head()]), before);
    env.warp(1);
    env.set_settle_caps(&admin, low).unwrap();
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!(head.window_used.burn, 100 * ONE);



    env.warp(SETTLE_WINDOW_SECS / 2);
    let a1 = epoch_args(e + 1, [2; 32], 1, a0.hash, SettleAmounts::default());
    env.settle(a1).unwrap();
    let probe = epoch_args(e + 2, [3; 32], 1, a1.hash, SettleAmounts { burn: 51 * ONE, ..Default::default() });
    expect_err(env.settle(probe), "SettleWindowCapExceeded");


    env.warp(SETTLE_WINDOW_SECS / 2);
    let a2 = epoch_args(e + 2, [3; 32], 1, a1.hash, SettleAmounts { to_treasury: 10 * ONE, ..Default::default() });
    env.settle(a2).unwrap();


    let a3 = epoch_args(e + 3, [4; 32], 1, a2.hash, SettleAmounts { burn: 100 * ONE, ..Default::default() });
    env.settle(a3).unwrap();
}



#[test]
fn lower_then_raise_frees_no_second_window() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let e = env.last_ended_epoch() - 10;
    let burn = SettleAmounts { burn: 1_000 * ONE, ..Default::default() };
    let a0 = epoch_args(e, [1; 32], 1, LEDGER_GENESIS, burn);
    env.settle(a0).unwrap();
    let a1 = epoch_args(e + 1, [2; 32], 1, a0.hash, burn);
    expect_err(env.settle(a1), "SettleWindowCapExceeded");


    for low in [0, 1, 1_000 * ONE - 1] {
        expect_err(
            env.set_settle_caps(&admin, SettleAmounts { burn: low, ..settle_caps() }),
            "SettleCapBelowWindowUse",
        );
    }
    env.set_settle_caps(&admin, settle_caps()).unwrap();
    expect_err(env.settle(a1), "SettleWindowCapExceeded");
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!(head.window_used.burn, 1_000 * ONE);


    env.set_settle_caps(&admin, SettleAmounts { burn: 1_001 * ONE, ..settle_caps() }).unwrap();
    expect_err(env.settle(a1), "SettleWindowCapExceeded");
    env.settle(epoch_args(e + 1, [2; 32], 1, a0.hash, SettleAmounts { burn: ONE, ..Default::default() })).unwrap();


    env.warp(SETTLE_WINDOW_SECS);
    env.set_settle_caps(&admin, SettleAmounts::default()).unwrap();
}



#[test]
fn cap_reduction_below_the_use_is_refused_in_each_other_field() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let used = 100 * ONE;
    let moves = SettleAmounts {
        burn: 0,
        to_treasury: used,
        to_referral: used,
        to_events: used,
        from_events: used,
        from_referral: used,
    };
    env.settle(epoch_args(env.last_ended_epoch(), [1; 32], 1, LEDGER_GENESIS, moves)).unwrap();

    let lowered: [(&str, fn(u64) -> SettleAmounts); 5] = [
        ("to_treasury", |cap| SettleAmounts { to_treasury: cap, ..settle_caps() }),
        ("to_referral", |cap| SettleAmounts { to_referral: cap, ..settle_caps() }),
        ("to_events", |cap| SettleAmounts { to_events: cap, ..settle_caps() }),
        ("from_events", |cap| SettleAmounts { from_events: cap, ..settle_caps() }),
        ("from_referral", |cap| SettleAmounts { from_referral: cap, ..settle_caps() }),
    ];
    for (field, caps) in lowered {
        let before = env.raw(&[env.ledger_head()]);
        let e = env.set_settle_caps(&admin, caps(used - 1)).expect_err(field);
        assert!(e.contains("SettleCapBelowWindowUse"), "{field}: {e}");
        assert_eq!(env.raw(&[env.ledger_head()]), before, "{field}");
        env.set_settle_caps(&admin, caps(used)).expect(field);
        let head: LedgerHead = read(&env.svm, &env.ledger_head());
        assert_eq!((head.caps, head.window_used), (caps(used), moves), "{field}");
    }
}



#[test]
fn reanchor_never_moves_back() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let e = env.last_ended_epoch() - 4;
    let a0 = epoch_args(e, [1; 32], 1, LEDGER_GENESIS, SettleAmounts::default());
    env.settle(a0).unwrap();
    let a1 = epoch_args(e + 1, [2; 32], 1, a0.hash, SettleAmounts::default());
    env.settle(a1).unwrap();

    expect_err(env.reanchor(&admin, anchor_of(&a0)), "ReanchorEpochBackwards");

    env.reanchor(&admin, anchor_of(&a1)).unwrap();
    let later = epoch_args(e + 2, LEDGER_GENESIS, 0, a1.hash, SettleAmounts::default());
    env.reanchor(&admin, anchor_of(&later)).unwrap();
    expect_err(env.reanchor(&admin, anchor_of(&a1)), "ReanchorEpochBackwards");
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!((head.last_epoch, head.last_hash), (e + 2, later.hash));
}


fn anchor_of(a: &SettleEpochArgs) -> cot_core::ReanchorArgs {
    cot_core::ReanchorArgs { epoch: a.epoch, root: a.root, leaf_count: a.leaf_count, hash: a.hash, prev_hash: a.prev_hash }
}





#[test]
fn reanchor_recomputes_the_hash() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let e = env.last_ended_epoch() - 4;
    let a0 = epoch_args(e, [1; 32], 1, LEDGER_GENESIS, SettleAmounts::default());
    let wrong = |a: &SettleEpochArgs| {
        let good = anchor_of(a);
        [
            cot_core::ReanchorArgs { hash: [0xaa; 32], ..good },
            cot_core::ReanchorArgs { hash: good.prev_hash, ..good },
            cot_core::ReanchorArgs { root: [0xbb; 32], ..good },
            cot_core::ReanchorArgs { leaf_count: good.leaf_count + 1, ..good },
        ]
    };
    for bad in wrong(&a0) {
        expect_err(env.reanchor(&admin, bad), "EpochHashMismatch");
    }
    env.settle(a0).unwrap();
    for bad in wrong(&a0) {
        expect_err(env.reanchor(&admin, bad), "EpochHashMismatch");
    }
    let a1 = epoch_args(e + 1, [2; 32], 1, a0.hash, SettleAmounts::default());
    for bad in wrong(&a1) {
        expect_err(env.reanchor(&admin, bad), "EpochHashMismatch");
    }


    let supply = mint_supply(&env.svm, &env.mint);
    let burn = SettleAmounts { burn: 100 * ONE, ..Default::default() };
    expect_err(env.settle(epoch_args(e + 1, [2; 32], 1, [0xaa; 32], burn)), "PrevHashMismatch");
    assert_eq!(mint_supply(&env.svm, &env.mint), supply);
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!((head.epochs_settled, head.last_epoch, head.last_hash), (1, e, a0.hash));
}




#[test]
fn forward_reanchor_chains_to_the_head() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let none = SettleAmounts::default();
    let e = env.last_ended_epoch() - 40;

    let real0 = epoch_args(e, [0x10; 32], 1, LEDGER_GENESIS, none);
    env.settle(real0).unwrap();
    let bad1 = epoch_args(e + 1, [0xb1; 32], 1, real0.hash, none);
    env.settle(bad1).unwrap();

    let real1 = epoch_args(e + 1, [0x11; 32], 1, real0.hash, none);
    let real2 = epoch_args(e + 2, [0x12; 32], 1, real1.hash, none);
    expect_err(env.reanchor(&admin, anchor_of(&real2)), "PrevHashMismatch");


    env.reanchor(&admin, anchor_of(&real1)).unwrap();
    env.reanchor(&admin, anchor_of(&real2)).unwrap();


    let mut h = real2.hash;
    for i in 3..3 + MAX_SETTLE_GAP_EPOCHS {
        h = epoch_hash(e + i, &LEDGER_GENESIS, 0, &h);
    }
    let far = epoch_args(e + 3 + MAX_SETTLE_GAP_EPOCHS, [0x13; 32], 1, h, none);
    let unlinked = epoch_args(far.epoch, far.root, 1, real2.hash, none);
    expect_err(env.reanchor(&admin, anchor_of(&unlinked)), "PrevHashMismatch");
    let too_far = epoch_args(far.epoch + 1, [0x14; 32], 1, epoch_hash(far.epoch, &LEDGER_GENESIS, 0, &h), none);
    expect_err(env.reanchor(&admin, anchor_of(&too_far)), "SettleGapTooLarge");
    env.reanchor(&admin, anchor_of(&far)).unwrap();
    env.settle(epoch_args(far.epoch + 1, [0x15; 32], 1, far.hash, none)).unwrap();
}




#[test]
fn same_epoch_repair_keeps_the_stored_predecessor() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let none = SettleAmounts::default();
    let e = env.last_ended_epoch() - 10;
    let a0 = epoch_args(e, [1; 32], 1, LEDGER_GENESIS, none);
    env.settle(a0).unwrap();

    let empty = epoch_hash(e + 1, &LEDGER_GENESIS, 0, &a0.hash);
    let bad = epoch_args(e + 2, [0xbb; 32], 9, empty, none);
    env.settle(bad).unwrap();

    let before = env.raw(&[env.ledger_head()]);
    for prev in [[0xaa; 32], LEDGER_GENESIS, a0.hash, bad.hash] {
        let invented = epoch_args(e + 2, [3; 32], 1, prev, none);
        expect_err(env.reanchor(&admin, anchor_of(&invented)), "PrevHashMismatch");
        let burn = SettleAmounts { burn: 100 * ONE, ..Default::default() };
        expect_err(env.settle(epoch_args(e + 3, [4; 32], 1, invented.hash, burn)), "PrevHashMismatch");
    }
    assert_eq!(env.raw(&[env.ledger_head()]), before);

    for root in [[2; 32], [5; 32]] {
        let good = epoch_args(e + 2, root, 7, empty, none);
        env.reanchor(&admin, anchor_of(&good)).unwrap();
        let head: LedgerHead = read(&env.svm, &env.ledger_head());
        assert_eq!((head.last_epoch, head.last_root, head.last_leaf_count, head.last_hash), (e + 2, root, 7, good.hash));
    }
    let last = epoch_args(e + 2, [5; 32], 7, empty, none);
    env.settle(epoch_args(e + 3, [4; 32], 1, last.hash, none)).unwrap();
}




#[test]
fn false_anchor_that_skips_a_real_epoch_has_no_repair() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let none = SettleAmounts::default();
    let e = env.last_ended_epoch() - 10;
    let real0 = epoch_args(e, [0x10; 32], 1, LEDGER_GENESIS, none);
    env.settle(real0).unwrap();
    let real1 = epoch_args(e + 1, [0x11; 32], 1, real0.hash, none);
    let real2 = epoch_args(e + 2, [0x12; 32], 1, real1.hash, none);
    let real3 = epoch_args(e + 3, [0x13; 32], 1, real2.hash, none);


    let empty1 = epoch_hash(e + 1, &LEDGER_GENESIS, 0, &real0.hash);
    env.settle(epoch_args(e + 2, [0xb2; 32], 1, empty1, none)).unwrap();

    let before = env.raw(&[env.ledger_head()]);
    expect_err(env.reanchor(&admin, anchor_of(&real1)), "ReanchorEpochBackwards");
    expect_err(env.reanchor(&admin, anchor_of(&real2)), "PrevHashMismatch");
    expect_err(env.reanchor(&admin, anchor_of(&real3)), "PrevHashMismatch");
    expect_err(env.settle(real3), "PrevHashMismatch");
    assert_eq!(env.raw(&[env.ledger_head()]), before);
}



#[test]
fn forward_reanchor_keeps_the_window() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let e = env.last_ended_epoch() - 4;
    let burn = |amount| SettleAmounts { burn: amount, ..Default::default() };
    let a0 = epoch_args(e, [1; 32], 1, LEDGER_GENESIS, burn(900 * ONE));
    env.settle(a0).unwrap();
    let before: LedgerHead = read(&env.svm, &env.ledger_head());


    env.warp(SETTLE_WINDOW_SECS / 10);
    let a1 = epoch_args(e + 1, [2; 32], 1, a0.hash, SettleAmounts::default());
    env.reanchor(&admin, anchor_of(&a1)).unwrap();
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!((head.last_epoch, head.last_hash), (e + 1, a1.hash));
    assert_eq!((head.window_used, head.last_settled_ts), (before.window_used, before.last_settled_ts));
    assert_eq!((head.caps, head.totals), (before.caps, before.totals));


    expect_err(env.settle(epoch_args(e + 2, [3; 32], 1, a1.hash, burn(200 * ONE + 1))), "SettleWindowCapExceeded");
    env.settle(epoch_args(e + 2, [3; 32], 1, a1.hash, burn(200 * ONE))).unwrap();
}



#[test]
fn first_settlement_is_bounded_by_the_head_creation() {
    let mut env = Env::ready_ledger();
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    let hour = (START_TS / LEDGER_EPOCH_SECS) as u64;
    assert_eq!(head.min_epoch, hour - MAX_SETTLE_FIRST_LOOKBACK_EPOCHS);
    assert_eq!(head.window_used, SettleAmounts::default());
    let none = SettleAmounts::default();
    expect_err(env.settle(epoch_args(head.min_epoch - 1, [1; 32], 1, LEDGER_GENESIS, none)), "EpochBeforeLedgerStart");
    env.settle(epoch_args(head.min_epoch, [1; 32], 1, LEDGER_GENESIS, none)).unwrap();
}

impl Env {
    fn reanchor_ix(&self, by: &Pubkey, args: cot_core::ReanchorArgs) -> Instruction {
        ix(
            cot_core::accounts::ReanchorLedgerHead {
                admin: *by,
                config: self.config,
                ledger_head: self.ledger_head(),
            },
            cot_core::instruction::ReanchorLedgerHead { args },
        )
    }

    fn reanchor(&mut self, by: &Keypair, args: cot_core::ReanchorArgs) -> Result<Vec<String>, String> {
        let i = self.reanchor_ix(&pk_of(by), args);
        self.send_logs(&[i], by, &[])
    }
}




#[test]
fn reanchor_ledger_head_repairs_a_bad_anchor_admin_only() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let settler = env.settler.insecure_clone();
    let guardian = env.guardian.insecure_clone();
    let e = env.last_ended_epoch() - 4;
    let burn = SettleAmounts { burn: 900 * ONE, ..Default::default() };


    let bad = epoch_args(e, [0xbb; 32], 9, LEDGER_GENESIS, burn);
    env.settle(bad).unwrap();

    let real = epoch_args(e, [0x11; 32], 2, LEDGER_GENESIS, SettleAmounts::default());
    let next = epoch_args(e + 1, [0x12; 32], 1, real.hash, SettleAmounts::default());
    expect_err(env.settle(next), "PrevHashMismatch");

    let args = anchor_of(&real);
    expect_err(env.reanchor(&settler, args), "NotAdmin");
    expect_err(env.reanchor(&guardian, args), "NotAdmin");

    let current = (env.now() / LEDGER_EPOCH_SECS) as u64;
    expect_err(env.reanchor(&admin, cot_core::ReanchorArgs { epoch: current, ..args }), "EpochNotEnded");


    env.pause(&guardian).unwrap();
    let logs = env.reanchor(&admin, args).unwrap();
    env.unpause(&admin).unwrap();
    let ev = events::<LedgerReanchored>(&logs);
    assert_eq!(ev.len(), 1);
    assert_eq!(
        (ev[0].admin, ev[0].previous_epochs_settled, ev[0].previous_epoch, ev[0].previous_hash),
        (pk_of(&admin), 1, e, bad.hash)
    );
    assert_eq!((ev[0].epoch, ev[0].root, ev[0].leaf_count, ev[0].hash, ev[0].min_epoch), (e, real.root, 2, real.hash, e + 1));
    assert_eq!(ev[0].prev_hash, LEDGER_GENESIS);
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!((head.epochs_settled, head.last_epoch, head.last_root, head.last_hash), (1, e, real.root, real.hash));
    assert_eq!(head.version, LEDGER_HEAD_VERSION);


    let next = epoch_args(e + 1, [0x12; 32], 1, real.hash, SettleAmounts { burn: 200 * ONE, ..Default::default() });
    expect_err(env.settle(next), "SettleWindowCapExceeded");
    let next = SettleEpochArgs { amounts: SettleAmounts::default(), ..next };
    env.settle(next).unwrap();
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!((head.epochs_settled, head.last_epoch, head.last_hash), (2, e + 1, next.hash));
}



#[test]
fn reanchor_sets_where_a_fresh_chain_starts() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    let start = head.min_epoch - 50;
    expect_err(
        env.settle(epoch_args(start, [1; 32], 1, LEDGER_GENESIS, SettleAmounts::default())),
        "EpochBeforeLedgerStart",
    );

    let before = epoch_args(start - 1, [9; 32], 4, [8; 32], SettleAmounts::default());
    let made_up = cot_core::ReanchorArgs { hash: LEDGER_GENESIS, ..anchor_of(&before) };
    expect_err(env.reanchor(&admin, made_up), "EpochHashMismatch");
    env.reanchor(&admin, anchor_of(&before)).unwrap();
    env.settle(epoch_args(start, [1; 32], 1, before.hash, SettleAmounts::default())).unwrap();
    let head: LedgerHead = read(&env.svm, &env.ledger_head());
    assert_eq!((head.epochs_settled, head.last_epoch), (2, start));
}



#[test]
fn reanchor_arguments_end_with_prev_hash() {
    let mut env = Env::ready_ledger();
    let admin = env.admin.insecure_clone();
    let a = epoch_args(env.last_ended_epoch(), [1; 32], 1, [8; 32], SettleAmounts::default());
    let mut i = env.reanchor_ix(&pk_of(&admin), anchor_of(&a));
    assert_eq!(i.data.len(), 8 + 8 + 32 + 8 + 32 + 32);
    assert_eq!((&i.data[56..88], &i.data[88..]), (&a.hash[..], &a.prev_hash[..]));
    i.data.truncate(88);
    expect_err(env.send(&[i], &admin, &[]), "InstructionDidNotDeserialize");
}






fn voucher_keys() -> [SigningKey; 3] {
    [31u8, 32, 33].map(|n| SigningKey::from_bytes(&[n; 32]))
}

fn signer_of(k: &SigningKey) -> Pubkey {
    Pubkey::new_from_array(k.verifying_key().to_bytes())
}

fn voucher_signers() -> [Pubkey; 3] {
    voucher_keys().each_ref().map(signer_of)
}



fn two_sig_ix(first: &SigningKey, second: &SigningKey, msg: &[u8]) -> Instruction {
    let mut data = vec![2u8, 0u8];
    for key_at in [30u16, 126] {
        for v in [key_at + 32, u16::MAX, key_at, u16::MAX, 222, msg.len() as u16, u16::MAX] {
            data.extend_from_slice(&v.to_le_bytes());
        }
    }
    for k in [first, second] {
        data.extend_from_slice(&k.verifying_key().to_bytes());
        data.extend_from_slice(&k.sign(msg).to_bytes());
    }
    data.extend_from_slice(msg);
    Instruction { program_id: addr(ED25519_PROGRAM), accounts: vec![], data }
}

impl Env {
    fn set_voucher_signers(&mut self, by: &Keypair, signers: [Pubkey; 3], enabled: bool) -> Result<Vec<String>, String> {
        let i = ix(
            cot_core::accounts::SetVoucherSigners { admin: pk_of(by), config: self.config },
            cot_core::instruction::SetVoucherSigners { signers, enabled },
        );
        self.send_logs(&[i], by, &[])
    }


    fn ready_two_of_three() -> Env {
        let mut env = Env::ready();
        let admin = env.admin.insecure_clone();
        env.set_voucher_signers(&admin, voucher_signers(), true).expect("mode on");
        env
    }


    fn message(p: &Player, v: &ClaimVoucher) -> [u8; VOUCHER_MESSAGE_LEN_V4] {
        build_message_v4(&cot_core::ID, &pk_of(&p.kp), v, LOTS)
    }


    fn claim_after(&mut self, p: &Player, ed: Instruction, v: ClaimVoucher) -> Result<Vec<String>, String> {
        let ixs = [ed, self.claim_ix(p, v)];
        let kp = p.kp.insecure_clone();
        self.send_logs(&ixs, &kp, &[])
    }


    fn claim_two(&mut self, p: &Player, a: usize, b: usize, v: ClaimVoucher) -> Result<Vec<String>, String> {
        let k = voucher_keys();
        self.claim_after(p, two_sig_ix(&k[a], &k[b], &Env::message(p, &v)), v)
    }



    fn still_pays(&mut self, p: &Player, v: ClaimVoucher) {
        let ps: PlayerState = read(&self.svm, &p.state);
        assert_eq!((ps.last_nonce, ps.total_claimed), (0, 0));
        self.claim_two(p, 0, 1, v).expect("the good voucher still pays");
    }
}

#[test]
fn voucher_signers_are_set_by_the_admin_only_and_must_be_three_different_keys() {
    let mut env = Env::ready();
    let admin = env.admin.insecure_clone();
    let [a, b, c] = voucher_signers();
    let zero = Pubkey::default();
    let untouched = env.raw(&[env.config]);

    for k in [env.guardian.insecure_clone(), env.settler.insecure_clone(), env.deployer.insecure_clone()] {
        for enabled in [true, false] {
            expect_err(env.set_voucher_signers(&k, [a, b, c], enabled), "NotAdmin");
        }
    }
    expect_err(env.set_voucher_signers(&admin, [zero; 3], true), "ZeroKey");
    for enabled in [true, false] {
        for bad in [[zero, b, c], [a, zero, c], [a, b, zero]] {
            expect_err(env.set_voucher_signers(&admin, bad, enabled), "ZeroKey");
        }
        for bad in [[a, a, c], [a, b, a], [a, b, b]] {
            expect_err(env.set_voucher_signers(&admin, bad, enabled), "VoucherSignersNotDistinct");
        }
    }
    assert_eq!(env.raw(&[env.config]), untouched);


    for (signers, enabled) in [([a, b, c], false), ([a, b, c], true), ([c, b, a], true), ([zero; 3], false)] {
        let logs = env.set_voucher_signers(&admin, signers, enabled).unwrap();
        let ev = events::<VoucherSignersUpdated>(&logs);
        assert_eq!(ev.len(), 1);
        assert_eq!((ev[0].admin, ev[0].enabled, ev[0].signers, ev[0].ts), (pk_of(&admin), enabled, signers, env.now()));
        let cfg: Config = read(&env.svm, &env.config);
        assert_eq!((cfg.voucher_two_of_three, cfg.voucher_signers), (enabled, signers));
    }

    assert_eq!(env.raw(&[env.config]), untouched);
}

#[test]
fn mode_off_takes_only_the_single_signature() {
    let mut env = Env::ready();
    let admin = env.admin.insecure_clone();
    let p = env.new_player();
    let single = env.voucher_key.clone();
    let [k0, k1, _] = voucher_keys();

    for nonce in [1, 2] {
        let v = env.voucher(10 * ONE, nonce);
        let msg = Env::message(&p, &v);
        for (x, y) in [(&k0, &k1), (&single, &k0)] {
            expect_err(env.claim_after(&p, two_sig_ix(x, y, &msg), v), "MalformedEd25519Instruction");
        }
        expect_err(env.claim_after(&p, Env::ed25519_ix(&k0, &msg), v), "WrongVoucherSigner");
        env.claim_with(&p, v).expect("single signature");
        env.set_voucher_signers(&admin, voucher_signers(), false).unwrap();
        env.warp(86_400);
    }
}

#[test]
fn any_two_of_the_three_keys_pay_a_claim_and_a_cancellation() {
    let mut env = Env::ready_two_of_three();
    let p = env.new_player();
    let settler = env.settler.insecure_clone();
    let wallet = pk_of(&p.kp);
    let k = voucher_keys();
    for (a, b) in [(0, 1), (0, 2), (1, 2)] {
        let v = env.voucher(10 * ONE, env.next_nonce(&p));
        let before = token_amount(&env.svm, &p.token);
        let logs = env.claim_two(&p, a, b, v).expect("claim");
        assert_eq!(events::<Claimed>(&logs).len(), 1);
        assert_eq!(token_amount(&env.svm, &p.token), before + v.amount - v.fee);

        let v = env.voucher(10 * ONE, env.next_nonce(&p));
        env.warp(CANCEL_WAIT);
        let msg = Env::message(&p, &v);
        let cancel = ix(env.cancel_accounts(&pk_of(&settler), &wallet), cot_core::instruction::CancelNonce { voucher: v });

        for (ed, e) in [
            (Env::ed25519_ix(&k[a], &msg), "MalformedEd25519Instruction"),
            (two_sig_ix(&k[a], &k[a], &msg), "VoucherSignerOrder"),
            (two_sig_ix(&k[a], &env.voucher_key, &msg), "WrongVoucherSigner"),
        ] {
            expect_err(env.send(&[ed, cancel.clone()], &settler, &[]), e);
        }
        env.send(&[two_sig_ix(&k[a], &k[b], &msg), cancel], &settler, &[]).expect("cancel");
        env.warp(86_400);
    }
}

#[test]
fn two_of_three_refuses_a_single_signature() {
    let mut env = Env::ready_two_of_three();
    let p = env.new_player();
    let v = env.voucher(10 * ONE, 1);
    let msg = Env::message(&p, &v);
    let [k0, k1, k2] = voucher_keys();
    for k in [env.voucher_key.clone(), k0, k1, k2] {
        expect_err(env.claim_after(&p, Env::ed25519_ix(&k, &msg), v), "MalformedEd25519Instruction");
    }
    expect_err(env.claim_after(&p, env.claim_ix(&p, v), v), "MissingEd25519Instruction");
    env.still_pays(&p, v);
}

#[test]
fn two_of_three_refuses_the_same_key_twice() {
    let mut env = Env::ready_two_of_three();
    let p = env.new_player();
    let v = env.voucher(10 * ONE, 1);
    for slot in 0..3 {
        expect_err(env.claim_two(&p, slot, slot, v), "VoucherSignerOrder");
    }
    env.still_pays(&p, v);
}

#[test]
fn two_of_three_refuses_a_key_that_is_not_configured() {
    let mut env = Env::ready_two_of_three();
    let p = env.new_player();
    let v = env.voucher(10 * ONE, 1);
    let msg = Env::message(&p, &v);
    let [k0, _, k2] = voucher_keys();

    for out in [SigningKey::from_bytes(&[9u8; 32]), env.voucher_key.clone()] {
        for (x, y) in [(&out, &k2), (&k0, &out)] {
            expect_err(env.claim_after(&p, two_sig_ix(x, y, &msg), v), "WrongVoucherSigner");
        }
    }
    env.still_pays(&p, v);
}

#[test]
fn two_of_three_refuses_the_keys_out_of_order() {
    let mut env = Env::ready_two_of_three();
    let p = env.new_player();
    let v = env.voucher(10 * ONE, 1);
    for (a, b) in [(1, 0), (2, 0), (2, 1)] {
        expect_err(env.claim_two(&p, a, b, v), "VoucherSignerOrder");
    }
    env.still_pays(&p, v);
}

#[test]
fn two_of_three_refuses_two_different_messages() {
    let mut env = Env::ready_two_of_three();
    let p = env.new_player();
    let v = env.voucher(10 * ONE, 1);
    let msg = Env::message(&p, &v);
    let other = Env::message(&p, &ClaimVoucher { nonce: 2, ..v });
    let [k0, k1, _] = voucher_keys();



    let mut ed = two_sig_ix(&k0, &k1, &msg);
    ed.data[158..222].copy_from_slice(&k1.sign(&other).to_bytes());
    expect_err(env.claim_after(&p, ed, v), "InstructionError(0,");



    for (first, second) in [(&other, &msg), (&msg, &other)] {
        let mut ed = two_sig_ix(&k0, &k1, first);
        ed.data[158..222].copy_from_slice(&k1.sign(second).to_bytes());
        ed.data[24..26].copy_from_slice(&(222 + msg.len() as u16).to_le_bytes());
        ed.data.extend_from_slice(second);
        expect_err(env.claim_after(&p, ed, v), "MalformedEd25519Instruction");
    }
    let claim = env.claim_ix(&p, v);
    let mut ed = two_sig_ix(&k0, &k1, &msg);
    ed.data[158..222].copy_from_slice(&k1.sign(&claim.data).to_bytes());

    for (at, value) in [(24, 0u16), (26, claim.data.len() as u16), (28, 1)] {
        ed.data[at..at + 2].copy_from_slice(&value.to_le_bytes());
    }
    expect_err(env.claim_after(&p, ed, v), "Ed25519CrossInstructionReference");
    env.still_pays(&p, v);
}

#[test]
fn two_of_three_refuses_the_ed25519_instruction_of_another_voucher() {
    let mut env = Env::ready_two_of_three();
    let p = env.new_player();
    let q = env.new_player();
    let v = env.voucher(10 * ONE, 1);
    let [k0, k1, _] = voucher_keys();
    for signed in [
        ClaimVoucher { amount: v.amount - 1, ..v },
        ClaimVoucher { fee: v.fee + 1, ..v },
        ClaimVoucher { lots_hash: [0x33; 32], ..v },
        ClaimVoucher { ledger_ref: [0x44; 32], ..v },
        ClaimVoucher { nonce: 2, ..v },
        ClaimVoucher { expiry: v.expiry - 1, ..v },
    ] {
        let ed = two_sig_ix(&k0, &k1, &Env::message(&p, &signed));
        expect_err(env.claim_after(&p, ed, v), "VoucherMessageMismatch");
    }

    let ed = two_sig_ix(&k0, &k1, &Env::message(&q, &v));
    expect_err(env.claim_after(&p, ed, v), "VoucherMessageMismatch");

    let good = two_sig_ix(&k0, &k1, &Env::message(&p, &v));
    let mut limit = vec![2u8];
    limit.extend_from_slice(&200_000u32.to_le_bytes());
    let between = Instruction {
        program_id: addr("ComputeBudget111111111111111111111111111111"),
        accounts: vec![],
        data: limit,
    };
    let kp = p.kp.insecure_clone();
    let ixs = [good, between, env.claim_ix(&p, v)];
    expect_err(env.send(&ixs, &kp, &[]), "MissingEd25519Instruction");
    env.still_pays(&p, v);
}

#[test]
fn two_of_three_refuses_each_changed_instruction_index() {
    let mut env = Env::ready_two_of_three();
    let p = env.new_player();
    let v = env.voucher(10 * ONE, 1);
    let msg = Env::message(&p, &v);
    let [k0, k1, _] = voucher_keys();


    for at in [4usize, 8, 14, 18, 22, 28] {
        let mut ed = two_sig_ix(&k0, &k1, &msg);
        ed.data[at..at + 2].copy_from_slice(&0u16.to_le_bytes());
        expect_err(env.claim_after(&p, ed, v), "Ed25519CrossInstructionReference");
    }
    env.still_pays(&p, v);
}

#[test]
fn two_of_three_refuses_a_replayed_nonce() {
    let mut env = Env::ready_two_of_three();
    let p = env.new_player();
    let v = env.voucher(10 * ONE, 5);
    env.claim_two(&p, 0, 1, v).unwrap();

    for (a, b) in [(0, 1), (0, 2), (1, 2)] {
        expect_err(env.claim_two(&p, a, b, v), "NonceNotIncreasing");
    }
    env.warp(86_400);
    for nonce in [4, 5] {
        let again = env.voucher(10 * ONE, nonce);
        expect_err(env.claim_two(&p, 0, 1, again), "NonceNotIncreasing");
    }
}

#[test]
fn two_of_three_refuses_an_expired_voucher() {
    let mut env = Env::ready_two_of_three();
    let p = env.new_player();
    let v = env.voucher(10 * ONE, 1);
    let far = ClaimVoucher { expiry: env.now() + MAX_TTL + 1, ..v };
    expect_err(env.claim_two(&p, 0, 1, far), "VoucherExpiryTooFar");
    env.warp(301);
    expect_err(env.claim_two(&p, 0, 1, v), "VoucherExpired");
    let fresh = env.voucher(10 * ONE, 1);
    env.still_pays(&p, fresh);
}


#[test]
fn two_of_three_keeps_the_withdrawal_rules() {
    let mut env = Env::ready_two_of_three();
    let (admin, guardian) = (env.admin.insecure_clone(), env.guardian.insecure_clone());
    let p = env.new_player();
    let v = env.voucher(10 * ONE, 1);
    for (bad, e) in [
        (ClaimVoucher { amount: ONE - 1, fee: 0, ..v }, "ClaimBelowMinimum"),
        (ClaimVoucher { lots_hash: [0; 32], ..v }, "MissingLotsHash"),
        (ClaimVoucher { fee: v.amount / 5, ..v }, "ClaimFeeAboveMax"),
        (ClaimVoucher { fee: 0, ..v }, "ClaimFeeBelowFloor"),
        (ClaimVoucher { amount: 1_001 * ONE, fee: 1_001 * ONE * 3 / 100, ..v }, "DailyCapExceeded"),
    ] {
        expect_err(env.claim_two(&p, 0, 1, bad), e);
    }
    let [k0, k1, _] = voucher_keys();
    let nine = build_message_v4(&cot_core::ID, &pk_of(&p.kp), &v, LOTS + 1);
    expect_err(env.claim_after(&p, two_sig_ix(&k0, &k1, &nine), v), "InvalidLotCount");
    env.pause(&guardian).unwrap();
    expect_err(env.claim_two(&p, 0, 1, v), "Paused");
    env.unpause(&admin).unwrap();
    env.still_pays(&p, v);
    let next = env.voucher(10 * ONE, 2);
    expect_err(env.claim_two(&p, 0, 1, next), "ClaimCooldownActive");
}



#[test]
fn key_and_switch_changes_act_at_once() {
    let mut env = Env::ready_two_of_three();
    let admin = env.admin.insecure_clone();
    let p = env.new_player();
    let v = env.voucher(10 * ONE, 1);
    let [_, k1, k2] = voucher_signers();

    let single = cot_core::UpdateConfigParams { voucher_signer: Some(k1), ..Default::default() };
    env.update_config(&admin, single).unwrap();
    let cfg: Config = read(&env.svm, &env.config);
    assert_eq!((cfg.voucher_two_of_three, cfg.voucher_signers), (true, voucher_signers()));
    let msg = Env::message(&p, &v);
    let one = Env::ed25519_ix(&voucher_keys()[1], &msg);
    expect_err(env.claim_after(&p, one.clone(), v), "MalformedEd25519Instruction");

    env.set_voucher_signers(&admin, [Pubkey::new_unique(), k1, k2], true).unwrap();
    expect_err(env.claim_two(&p, 0, 1, v), "WrongVoucherSigner");
    env.set_voucher_signers(&admin, voucher_signers(), false).unwrap();
    expect_err(env.claim_two(&p, 0, 1, v), "MalformedEd25519Instruction");
    env.claim_after(&p, one, v).expect("the single key pays again");
}



fn assert_err(r: anchor_lang::Result<()>, e: CotError) {
    assert_eq!(r.unwrap_err(), anchor_lang::error::Error::from(e));
}



fn two_sig_setup(a: usize, b: usize) -> ([Pubkey; 3], [u8; VOUCHER_MESSAGE_LEN_V4], CoreInstruction) {
    let v = ClaimVoucher {
        amount: 1_000,
        fee: 30,
        lots_hash: [4; 32],
        ledger_ref: [5; 32],
        nonce: 7,
        expiry: 1_700_000_000,
    };
    let msg = build_message_v4(&cot_core::ID, &Pubkey::new_unique(), &v, 2);
    let k = voucher_keys();
    let data = two_sig_ix(&k[a], &k[b], &msg).data;
    (voucher_signers(), msg, CoreInstruction { program_id: to_pk(&addr(ED25519_PROGRAM)), accounts: vec![], data })
}

#[test]
fn two_signatures_need_two_configured_keys_in_order() {
    for (a, b) in [(0, 1), (0, 2), (1, 2)] {
        let (signers, msg, ix) = two_sig_setup(a, b);
        assert_eq!(ix.data.len(), 395);
        check_two_signature_instruction(&ix, &signers, &msg).unwrap();

        for slot in [a, b] {
            let mut other = signers;
            other[slot] = Pubkey::new_unique();
            assert_err(check_two_signature_instruction(&ix, &other, &msg), CotError::WrongVoucherSigner);
        }
    }
    for (a, b) in [(1, 0), (2, 0), (2, 1), (0, 0), (1, 1), (2, 2)] {
        let (signers, msg, ix) = two_sig_setup(a, b);
        assert_err(check_two_signature_instruction(&ix, &signers, &msg), CotError::VoucherSignerOrder);
    }
}



#[test]
fn two_signature_layout_is_fixed() {
    let check = |change: &dyn Fn(&mut CoreInstruction), e: CotError| {
        let (signers, msg, mut ix) = two_sig_setup(0, 1);
        change(&mut ix);
        assert_err(check_two_signature_instruction(&ix, &signers, &msg), e);
    };
    for start in [2usize, 16] {
        for index in [2, 6, 12] {
            check(&|ix| ix.data[start + index..start + index + 2].fill(0), CotError::Ed25519CrossInstructionReference);
        }
        for field in [0, 4, 8, 10] {
            check(&|ix| ix.data[start + field] ^= 1, CotError::MalformedEd25519Instruction);
        }
    }
    for count in [0u8, 1, 3] {
        check(&|ix| ix.data[0] = count, CotError::WrongSignatureCount);
    }
    check(&|ix| ix.data[1] = 1, CotError::MalformedEd25519Instruction);
    check(&|ix| ix.data.push(0), CotError::MalformedEd25519Instruction);
    check(&|ix| ix.data.truncate(394), CotError::MalformedEd25519Instruction);
    check(&|ix| ix.data.clear(), CotError::MalformedEd25519Instruction);
    check(&|ix| ix.data[394] ^= 1, CotError::VoucherMessageMismatch);
    check(&|ix| ix.program_id = Pubkey::new_unique(), CotError::MissingEd25519Instruction);
    check(
        &|ix| {
            let key = Pubkey::new_unique();
            ix.accounts.push(anchor_lang::solana_program::instruction::AccountMeta::new_readonly(key, false));
        },
        CotError::MalformedEd25519Instruction,
    );
}



#[derive(AnchorSerialize, AnchorDeserialize, InitSpace)]
struct ConfigV0122 {
    version: u8,
    bump: u8,
    vault_authority_bump: u8,
    rewards_vault_bump: u8,
    referral_vault_bump: u8,
    events_vault_bump: u8,
    admin: Pubkey,
    pending_admin: Pubkey,
    guardian: Pubkey,
    voucher_signer: Pubkey,
    settler: Pubkey,
    mint: Pubkey,
    treasury: Pubkey,
    treasury_sol: Pubkey,
    split_profiles: [FeeSplit; MAX_SPLIT_PROFILES],
    daily_claim_cap: u64,
    epoch_claim_cap: u64,
    epoch_duration_secs: i64,
    current_epoch: u64,
    epoch_claimed: u64,
    claim_tax: ClaimTax,
    voucher_max_ttl_secs: i64,
    min_claim: u64,
    min_wallet_balance: u64,
    withdraw_fee_lamports: u64,
    claim_cooldown_secs: i64,
    claim_max_fee_bps: u16,
    paused: bool,
    total_spent: u64,
    total_burned: u64,
    total_claimed: u64,
    total_claim_tax: u64,
    total_sol_paid: u64,
    reserved: [u8; 128],
}


fn v0122_account() -> Vec<u8> {
    let key = |n: u8| Pubkey::new_from_array([n; 32]);
    let old = ConfigV0122 {
        version: CONFIG_VERSION,
        bump: 255,
        vault_authority_bump: 253,
        rewards_vault_bump: 254,
        referral_vault_bump: 252,
        events_vault_bump: 251,
        admin: key(11),
        pending_admin: key(12),
        guardian: key(13),
        voucher_signer: key(14),
        settler: key(15),
        mint: key(16),
        treasury: key(17),
        treasury_sol: key(18),
        split_profiles: std::array::from_fn(|i| {
            let n = 100 * i as u16;
            split(n, n + 1, n + 2, n + 3, n + 4)
        }),
        daily_claim_cap: 21,
        epoch_claim_cap: 22,
        epoch_duration_secs: 23,
        current_epoch: 24,
        epoch_claimed: 25,
        claim_tax: ClaimTax { start_bps: 26, floor_bps: 27, decay_bps_per_day: 28 },
        voucher_max_ttl_secs: 29,
        min_claim: 30,
        min_wallet_balance: 31,
        withdraw_fee_lamports: 32,
        claim_cooldown_secs: 33,
        claim_max_fee_bps: 34,
        paused: true,
        total_spent: 35,
        total_burned: 36,
        total_claimed: 37,
        total_claim_tax: 38,
        total_sol_paid: 39,
        reserved: [0; 128],
    };
    let mut data = Config::DISCRIMINATOR.to_vec();
    AnchorSerialize::serialize(&old, &mut data).unwrap();
    data
}

fn config_bytes(config: &Config) -> Vec<u8> {
    let mut data = Vec::new();
    config.try_serialize(&mut data).unwrap();
    data
}

#[test]
fn config_reads_a_v0122_account_with_the_mode_off() {
    let old = v0122_account();
    assert_eq!((old.len(), 8 + Config::INIT_SPACE, 8 + ConfigV0122::INIT_SPACE), (607, 607, 607));
    let config = Config::try_deserialize(&mut old.as_slice()).unwrap();
    assert!(!config.voucher_two_of_three);
    assert_eq!(config.voucher_signers, [Pubkey::default(); 3]);


    assert_eq!((config.version, config.total_sol_paid), (CONFIG_VERSION, 39));
    assert_eq!(config_bytes(&config), old);
}

#[test]
fn v0122_reads_and_keeps_a_config_with_the_mode_on() {
    let old = v0122_account();
    let mut config = Config::try_deserialize(&mut old.as_slice()).unwrap();
    config.voucher_two_of_three = true;
    config.voucher_signers = [41, 42, 43].map(|n| Pubkey::new_from_array([n; 32]));
    let new = config_bytes(&config);
    assert_eq!(new.len(), 607);
    assert_eq!(new[..479], old[..479]);
    assert_eq!(new[479], 1);
    for (at, n) in [(480, 41u8), (512, 42), (544, 43)] {
        assert_eq!(new[at..at + 32], [n; 32]);
    }
    assert_eq!(new[576..], [0; 31]);


    let back: ConfigV0122 = AnchorDeserialize::deserialize(&mut &new[8..]).unwrap();
    let mut rewritten = Config::DISCRIMINATOR.to_vec();
    AnchorSerialize::serialize(&back, &mut rewritten).unwrap();
    assert_eq!(rewritten, new);
}










const V0122_SHA256: &str = "0516586d48a22b91edf7eb93912c6cf6e7632892749691605eb77243d0d43bf8";

fn v0122_elf() -> Vec<u8> {
    let path = std::env::var("COT_V0122_SO").expect("COT_V0122_SO: path of the v0.1.22 cot_core.so");
    let elf = std::fs::read(path).expect("read COT_V0122_SO");
    let sha: String = solana_sha256_hasher::hashv(&[&elf]).to_bytes().iter().map(|b| format!("{b:02x}")).collect();
    assert_eq!(sha, V0122_SHA256, "COT_V0122_SO is not the v0.1.22 build");
    elf
}


fn ready_ledger_v0122() -> Env {
    let mut env = Env::deploy_elf(mainnet_like::svm(), TOKEN_PROGRAM, &v0122_elf());
    env.set_up();
    env.set_up_ledger();
    env
}

impl Env {



    fn outcome(&self, p: &Player, r: Result<Vec<String>, String>) -> String {
        let text = match r {
            Ok(logs) => format!("ok\n{}", logs.join("\n")),
            Err(e) => format!("refused\n{e}"),
        };
        let lines: Vec<&str> = text
            .lines()
            .filter(|l| !l.contains(" compute units"))
            .map(|l| l.find("Error Code:").map_or(l, |at| &l[at..]))
            .collect();
        let keys = [
            self.config, self.ledger_head(), p.state, p.token, self.mint, self.treasury,
            self.rewards_vault, self.referral_vault, self.events_vault,
        ];
        let sol = [pk_of(&p.kp), pk_of(&self.treasury_sol)].map(|k| lamports(&self.svm, &k));
        format!("{}\n{:?}\n{sol:?}", lines.join("\n"), self.raw(&keys))
    }



    fn off_mode_round(&mut self, p: &Player) -> Vec<String> {
        let mut out = Vec::new();
        let (admin, guardian) = (self.admin.insecure_clone(), self.guardian.insecure_clone());
        let settler = self.settler.insecure_clone();
        let (kp, wallet) = (p.kp.insecure_clone(), pk_of(&p.kp));
        let key = self.voucher_key.clone();
        let [k0, k1, _] = voucher_keys();

        let v = self.voucher(10 * ONE, 1);
        let msg = Env::message(p, &v);
        let mut crossed = Env::ed25519_ix(&key, &msg);
        crossed.data[14..16].copy_from_slice(&0u16.to_le_bytes());
        let bad_ed = [
            Env::ed25519_ix(&k0, &msg),
            Env::ed25519_ix(&key, &v3_message(&wallet, &v)),
            Env::ed25519_ix(&key, &build_message_v4(&cot_core::ID, &wallet, &v, 0)),
            Env::ed25519_ix(&key, &build_message_v4(&cot_core::ID, &wallet, &v, 9)),
            two_sig_ix(&k0, &k1, &msg),
            two_sig_ix(&key, &k0, &msg),
            crossed,
        ];
        for ed in bad_ed {
            let r = self.claim_after(p, ed, v);
            assert!(r.is_err());
            out.push(self.outcome(p, r));
        }
        let r = self.send_logs(&[self.claim_ix(p, v)], &kp, &[]);
        assert!(r.is_err());
        out.push(self.outcome(p, r));
        for bad in [
            ClaimVoucher { expiry: self.now() - 1, ..v },
            ClaimVoucher { expiry: self.now() + 3_600, ..v },
            ClaimVoucher { amount: ONE - 1, fee: 0, ..v },
            ClaimVoucher { fee: 0, ..v },
            ClaimVoucher { lots_hash: [0; 32], ..v },
            ClaimVoucher { amount: 1_001 * ONE, fee: 1_001 * ONE * 3 / 100, ..v },
        ] {
            let r = self.claim_with(p, bad);
            assert!(r.is_err());
            out.push(self.outcome(p, r));
        }


        let r = self.claim_with(p, v);
        assert!(r.is_ok());
        out.push(self.outcome(p, r));
        for nonce in [1, 2] {
            let r = self.claim_with(p, ClaimVoucher { nonce, ..v });
            assert!(r.is_err());
            out.push(self.outcome(p, r));
        }

        let v = self.voucher(10 * ONE, 2);
        let r = self.cancel(&wallet, v);
        assert!(r.is_err());
        out.push(self.outcome(p, r));
        self.warp(CANCEL_WAIT);
        let two = two_sig_ix(&key, &k0, &Env::message(p, &v));
        let c = ix(self.cancel_accounts(&pk_of(&settler), &wallet), cot_core::instruction::CancelNonce { voucher: v });
        let r = self.send_logs(&[two, c], &settler, &[]);
        assert!(r.is_err());
        out.push(self.outcome(p, r));
        for ok in [true, false] {
            let r = self.cancel(&wallet, v);
            assert_eq!(r.is_ok(), ok);
            out.push(self.outcome(p, r));
        }


        for (cap, ok) in [(6_000 * ONE, true), (0, false)] {
            let params = cot_core::UpdateConfigParams { epoch_claim_cap: Some(cap), ..Default::default() };
            let r = self.update_config(&admin, params).map(|_| vec![]);
            assert_eq!(r.is_ok(), ok);
            out.push(self.outcome(p, r));
        }
        self.warp(86_400);
        let v = self.voucher(10 * ONE, 3);
        self.pause(&guardian).unwrap();
        let r = self.claim_with(p, v);
        assert!(r.is_err());
        out.push(self.outcome(p, r));
        self.unpause(&admin).unwrap();
        let r = self.claim_with(p, v);
        assert!(r.is_ok());
        out.push(self.outcome(p, r));

        let r = self.spend(p, 100 * ONE).map(|_| vec![]);
        assert!(r.is_ok());
        out.push(self.outcome(p, r));
        let burn = SettleAmounts { burn: ONE, ..Default::default() };
        let r = self.settle(epoch_args(self.last_ended_epoch(), [3; 32], 1, LEDGER_GENESIS, burn));
        assert!(r.is_ok());
        out.push(self.outcome(p, r));
        out
    }
}



#[test]
#[ignore = "needs COT_V0122_SO"]
fn v0122_and_this_build_do_the_same_while_the_mode_is_off() {
    let mut env = ready_ledger_v0122();
    let p = env.new_player();
    let start = env.svm.clone();
    let on_v0122 = env.off_mode_round(&p);

    env.svm = start;
    let config = env.raw(&[env.config]);
    env.upgrade_to(&built_elf());
    assert_eq!(env.raw(&[env.config]), config);
    let on_this = env.off_mode_round(&p);
    assert_eq!(on_this.len(), on_v0122.len());
    for (n, (new, old)) in on_this.iter().zip(&on_v0122).enumerate() {
        assert_eq!(new, old, "step {n}");
    }
}




#[test]
#[ignore = "needs COT_V0122_SO"]
fn v0122_rollback_with_the_mode_on_returns_to_the_single_key() {
    let mut env = ready_ledger_v0122();
    let admin = env.admin.insecure_clone();
    let p = env.new_player();

    env.voucher_key = voucher_keys()[0].clone();
    let single = cot_core::UpdateConfigParams { voucher_signer: Some(env.voucher_signer()), ..Default::default() };
    env.update_config(&admin, single).unwrap();
    env.upgrade_to(&built_elf());
    env.set_voucher_signers(&admin, voucher_signers(), true).unwrap();
    let v = env.voucher(10 * ONE, 1);
    expect_err(env.claim_with(&p, v), "MalformedEd25519Instruction");

    let config = env.raw(&[env.config]);
    env.upgrade_to(&v0122_elf());
    assert_eq!(env.raw(&[env.config]), config);
    expect_err(env.claim_two(&p, 0, 1, v), "MalformedEd25519Instruction");
    env.claim_with(&p, v).expect("the live voucher pays with the single key");
    let cap = cot_core::UpdateConfigParams { epoch_claim_cap: Some(6_000 * ONE), ..Default::default() };
    env.update_config(&admin, cap).unwrap();
    assert_eq!(env.raw(&[env.config])[0][479..], config[0][479..]);

    env.upgrade_to(&built_elf());
    env.warp(86_400);
    let v = env.voucher(10 * ONE, 2);
    expect_err(env.claim_with(&p, v), "MalformedEd25519Instruction");
    env.claim_two(&p, 1, 2, v).expect("two of three again");
}












const V0116_SHA256: &str = "3d9080fe3b08c59698d87a275987d5d5d2facab1cae5f2c1a932a70915df3cd2";



const MAX_CPI_GROWTH: usize = 10_240;

fn v0116_elf() -> Vec<u8> {
    let path = std::env::var("COT_V0116_SO").expect("COT_V0116_SO: path of the v0.1.16 cot_core.so");
    let elf = std::fs::read(path).expect("read COT_V0116_SO");
    let sha: String = solana_sha256_hasher::hashv(&[&elf]).to_bytes().iter().map(|b| format!("{b:02x}")).collect();
    assert_eq!(sha, V0116_SHA256, "COT_V0116_SO is not the v0.1.16 build");
    elf
}

impl Env {

    fn ready_ledger_v0116() -> Env {
        let mut env = Env::deploy_elf(mainnet_like::svm(), TOKEN_PROGRAM, &v0116_elf());
        env.set_up();
        env.set_up_ledger();
        env
    }











    fn upgrade_to(&mut self, elf: &[u8]) {
        let loader = addr("BPFLoaderUpgradeab1e11111111111111111111111");
        let deployer = self.deployer.insecure_clone();
        let auth = deployer.pubkey();
        let programdata = to_addr(&svm_programdata(&self.svm));
        let room = self.svm.get_account(&programdata).unwrap().data.len() - 45;
        let growth = elf.len().saturating_sub(room);
        assert!(growth <= MAX_CPI_GROWTH, "the upgrade grows the program data by {growth} bytes, a CPI allows {MAX_CPI_GROWTH}");
        if elf.len() > room {
            self.next_slots();


            let more = (elf.len() - room).max(10_240) as u32;
            let mut data = vec![6u8, 0, 0, 0];
            data.extend_from_slice(&more.to_le_bytes());
            let accounts = vec![
                AccountMeta::new(programdata, false),
                AccountMeta::new(to_addr(&cot_core::ID), false),
                AccountMeta::new_readonly(addr(SYSTEM_PROGRAM), false),
                AccountMeta::new(auth, true),
            ];
            self.send(&[Instruction { program_id: loader, accounts, data }], &deployer, &[]).expect("extend");
        }

        self.next_slots();

        let mut data = vec![1u8, 0, 0, 0, 1];
        data.extend_from_slice(auth.as_ref());
        data.extend_from_slice(elf);
        let buffer = Keypair::new().pubkey();
        let lamports = self.svm.minimum_balance_for_rent_exemption(data.len());
        self.svm.set_account(buffer, Account { lamports, data, owner: loader, executable: false, rent_epoch: 0 }).unwrap();

        let i = Instruction {
            program_id: loader,
            accounts: vec![
                AccountMeta::new(programdata, false),
                AccountMeta::new(to_addr(&cot_core::ID), false),
                AccountMeta::new(buffer, false),
                AccountMeta::new(auth, false),
                AccountMeta::new_readonly(addr("SysvarRent111111111111111111111111111111111"), false),
                AccountMeta::new_readonly(addr("SysvarC1ock11111111111111111111111111111111"), false),
                AccountMeta::new_readonly(auth, true),
            ],
            data: vec![3, 0, 0, 0],
        };
        self.send(&[i], &deployer, &[]).expect("upgrade");
        let mut pd = self.svm.get_account(&programdata).unwrap();
        assert_eq!(&pd.data[45..45 + elf.len()], elf, "programdata holds the new ELF");

        pd.data.truncate(45 + elf.len());
        self.svm.set_account(programdata, pd).unwrap();

        self.next_slots();
    }


    fn next_slots(&mut self) {
        let now = self.now();
        let slot = self.svm.get_sysvar::<Clock>().slot;
        self.svm.warp_to_slot(slot + 10);
        let mut c = self.svm.get_sysvar::<Clock>();
        c.unix_timestamp = now;
        self.svm.set_sysvar::<Clock>(&c);
    }

    fn raw(&self, keys: &[Pubkey]) -> Vec<Vec<u8>> {
        keys.iter().map(|k| self.svm.get_account(&to_addr(k)).expect("account").data).collect()
    }



    fn money_round(&mut self, p: &Player, takes_v3: bool) {
        let wallet = pk_of(&p.kp);
        let kp = p.kp.insecure_clone();
        let settler = self.settler.insecure_clone();
        let check_v3 = |r: Result<(), String>| match takes_v3 {
            true => r.expect("V3 accepted"),
            false => expect_err(r, "MalformedEd25519Instruction"),
        };

        self.warp(86_400);
        let v = self.voucher(10 * ONE, self.next_nonce(p));
        let v3 = Env::ed25519_ix(&self.voucher_key, &v3_message(&wallet, &v));
        let i = [v3, self.claim_ix(p, v)];
        check_v3(self.send(&i, &kp, &[]));
        self.warp(86_400);
        let v = self.voucher(10 * ONE, self.next_nonce(p));
        self.claim_v4(p, v, 2).expect("V4 claim");

        let v = self.voucher(10 * ONE, self.next_nonce(p));
        self.warp(CANCEL_WAIT);
        let v3 = Env::ed25519_ix(&self.voucher_key, &v3_message(&wallet, &v));
        let c = ix(self.cancel_accounts(&pk_of(&settler), &wallet), cot_core::instruction::CancelNonce { voucher: v });
        check_v3(self.send(&[v3, c], &settler, &[]));
        let v = ClaimVoucher { nonce: self.next_nonce(p), ..v };
        self.cancel(&wallet, v).expect("V4 cancel");

        self.spend(p, 100 * ONE).expect("spend");
        let head: LedgerHead = read(&self.svm, &self.ledger_head());
        let burn = SettleAmounts { burn: ONE, ..Default::default() };
        self.settle(epoch_args(head.last_epoch + 1, [3; 32], 1, head.last_hash, burn)).expect("settle");
    }

    fn next_nonce(&self, p: &Player) -> u64 {
        read::<PlayerState>(&self.svm, &p.state).last_nonce + 1
    }
}



fn padded_elf(extra: usize) -> Vec<u8> {
    let mut elf = built_elf();
    elf.resize(elf.len() + extra, 0);
    elf
}



#[test]
fn upgrade_may_grow_by_the_cpi_limit() {
    let mut env = Env::ready();
    env.upgrade_to(&padded_elf(MAX_CPI_GROWTH));
    env.new_player();
    env.upgrade_to(&built_elf());
    env.upgrade_to(&padded_elf(MAX_CPI_GROWTH));
    env.new_player();
}


#[test]
#[should_panic(expected = "grows the program data by 10241 bytes, a CPI allows 10240")]
fn upgrade_must_not_grow_past_the_cpi_limit() {
    let mut env = Env::ready();
    env.upgrade_to(&padded_elf(MAX_CPI_GROWTH));
    env.upgrade_to(&built_elf());
    env.upgrade_to(&padded_elf(MAX_CPI_GROWTH + 1));
}




#[test]
#[ignore = "needs COT_V0116_SO"]
fn v0116_accounts_survive_the_upgrade_and_the_rollback() {
    let (old, new) = (v0116_elf(), built_elf());
    let mut env = Env::ready_ledger_v0116();
    let settler = env.settler.insecure_clone();
    let p = env.new_player();
    let first = epoch_args(env.last_ended_epoch(), [1; 32], 1, LEDGER_GENESIS, SettleAmounts::default());
    env.settle(first).unwrap();
    let (id, now) = (env.next_auction_id(), env.now());
    let i = env.open_auction_ix(&pk_of(&settler), id, SOL, now, now + 7 * 86_400);
    env.send(&[i], &settler, &[]).unwrap();
    env.money_round(&p, true);

    let mut keys = vec![
        env.config, env.ledger_head(), p.state, house_pda(), auction_pda(id),
        env.rewards_vault, env.referral_vault, env.events_vault,
    ];
    let before = env.raw(&keys);
    env.upgrade_to(&new);
    assert_eq!(env.raw(&keys), before);
    env.money_round(&p, false);
    let q = env.new_player();
    env.money_round(&q, false);

    keys.push(q.state);
    let before = env.raw(&keys);
    env.upgrade_to(&old);
    assert_eq!(env.raw(&keys), before);
    env.money_round(&p, true);
    env.money_round(&q, true);
    let auction: SolAuction = read(&env.svm, &auction_pda(id));
    assert_eq!((auction.id, auction.min_bid), (id, SOL));
}



#[test]
#[ignore = "needs COT_V0116_SO"]
fn v0116_records_the_right_hash_from_a_new_format_reanchor() {
    let (old, new) = (v0116_elf(), built_elf());
    let mut env = Env::ready_ledger_v0116();
    env.upgrade_to(&new);
    env.upgrade_to(&old);
    let admin = env.admin.insecure_clone();
    let none = SettleAmounts::default();
    let e = env.last_ended_epoch() - 4;
    env.settle(epoch_args(e, [0xbb; 32], 9, LEDGER_GENESIS, none)).unwrap();

    let same = epoch_args(e, [0x11; 32], 2, [8; 32], none);
    let forward = epoch_args(e + 1, [0x12; 32], 3, same.hash, none);
    for row in [same, forward] {
        env.reanchor(&admin, anchor_of(&row)).unwrap();
        let head: LedgerHead = read(&env.svm, &env.ledger_head());
        assert_eq!(
            (head.last_epoch, head.last_root, head.last_leaf_count, head.last_hash),
            (row.epoch, row.root, row.leaf_count, row.hash)
        );
    }
    env.settle(epoch_args(e + 2, [0x13; 32], 1, forward.hash, none)).unwrap();
}




#[test]
#[ignore = "needs COT_V0116_SO"]
fn v0116_settles_on_top_of_a_wrong_reanchored_hash() {
    let mut env = Env::ready_ledger_v0116();
    let admin = env.admin.insecure_clone();
    let e = env.last_ended_epoch() - 4;
    let row = epoch_args(e, [1; 32], 1, LEDGER_GENESIS, SettleAmounts::default());
    env.settle(row).unwrap();
    let wrong = cot_core::ReanchorArgs { hash: [0xaa; 32], ..anchor_of(&row) };
    env.reanchor(&admin, wrong).unwrap();
    let supply = mint_supply(&env.svm, &env.mint);
    let burn = SettleAmounts { burn: 100 * ONE, ..Default::default() };
    env.settle(epoch_args(e + 1, [2; 32], 1, wrong.hash, burn)).unwrap();
    assert_eq!(mint_supply(&env.svm, &env.mint), supply - 100 * ONE);

    env.upgrade_to(&built_elf());
    let wrong = cot_core::ReanchorArgs { epoch: e + 1, prev_hash: wrong.hash, ..wrong };
    expect_err(env.reanchor(&admin, wrong), "EpochHashMismatch");
}





use cot_core::events::{
    SolAuctionCancelled, SolAuctionExpired, SolAuctionOpened, SolAuctionSettled, SolBidPlaced, SolBidRefunded,
};
use cot_core::state::{SolAuction, SolAuctionHouse};

const RUN_REF: [u8; 32] = [0x5a; 32];

fn house_pda() -> Pubkey {
    pda(&[SOL_AUCTION_HOUSE_SEED])
}

fn auction_pda(id: u64) -> Pubkey {
    pda(&[SOL_AUCTION_SEED, &id.to_le_bytes()])
}

fn system_pk() -> Pubkey {
    to_pk(&addr(SYSTEM_PROGRAM))
}

impl Env {


    fn fee_payer(&mut self) -> Keypair {
        let k = Keypair::new();
        self.svm.airdrop(&k.pubkey(), 10 * SOL).unwrap();
        k
    }

    fn bidder(&mut self) -> Keypair {
        let k = Keypair::new();
        self.svm.airdrop(&k.pubkey(), 100 * SOL).unwrap();
        k
    }

    fn next_auction_id(&self) -> u64 {
        match self.svm.get_account(&to_addr(&house_pda())) {
            Some(_) => read::<SolAuctionHouse>(&self.svm, &house_pda()).next_id,
            None => 0,
        }
    }

    fn open_auction_ix(&self, by: &Pubkey, id: u64, min_bid: u64, start_ts: i64, end_ts: i64) -> Instruction {
        ix(
            cot_core::accounts::OpenSolAuction {
                settler: *by,
                config: self.config,
                house: house_pda(),
                auction: auction_pda(id),
                system_program: system_pk(),
            },
            cot_core::instruction::OpenSolAuction {
                auction_id: id,
                args: cot_core::OpenSolAuctionArgs { run_ref: RUN_REF, min_bid, start_ts, end_ts },
            },
        )
    }


    fn open_auction(&mut self, min_bid: u64, len: i64) -> u64 {
        let id = self.next_auction_id();
        let now = self.now();
        let s = self.settler.insecure_clone();
        let i = self.open_auction_ix(&pk_of(&s), id, min_bid, now, now + len);
        self.send(&[i], &s, &[]).expect("open auction");
        id
    }

    fn bid_ix(&self, id: u64, bidder: &Pubkey, prev: Option<Pubkey>, amount: u64) -> Instruction {
        ix(
            cot_core::accounts::BidSol {
                bidder: *bidder,
                config: self.config,
                house: house_pda(),
                auction: auction_pda(id),
                previous_bidder: prev,
                system_program: system_pk(),
            },
            cot_core::instruction::BidSol { amount },
        )
    }

    fn bid(&mut self, id: u64, bidder: &Keypair, prev: Option<Pubkey>, amount: u64) -> Result<Vec<String>, String> {
        let fp = self.fee_payer();
        let i = self.bid_ix(id, &pk_of(bidder), prev, amount);
        self.send_logs(&[i], &fp, &[bidder])
    }

    fn settle_sol(&mut self, id: u64, winner: &Keypair) -> Result<Vec<String>, String> {
        let fp = self.fee_payer();
        let i = ix(
            cot_core::accounts::SettleSol {
                winner: pk_of(winner),
                config: self.config,
                house: house_pda(),
                auction: auction_pda(id),
                treasury_sol: pk_of(&self.treasury_sol),
            },
            cot_core::instruction::SettleSol {},
        );
        self.send_logs(&[i], &fp, &[winner])
    }

    fn expire_auction(&mut self, id: u64, leader: Option<Pubkey>) -> Result<Vec<String>, String> {
        let fp = self.fee_payer();
        let i = ix(
            cot_core::accounts::ExpireSolAuction {
                config: self.config,
                house: house_pda(),
                auction: auction_pda(id),
                leader,
                treasury_sol: pk_of(&self.treasury_sol),
            },
            cot_core::instruction::ExpireSolAuction {},
        );
        self.send_logs(&[i], &fp, &[])
    }

    fn cancel_auction(&mut self, id: u64, by: &Keypair, leader: Option<Pubkey>) -> Result<Vec<String>, String> {
        let fp = self.fee_payer();
        let i = ix(
            cot_core::accounts::CancelSolAuction {
                authority: pk_of(by),
                config: self.config,
                house: house_pda(),
                auction: auction_pda(id),
                leader,
                treasury_sol: pk_of(&self.treasury_sol),
            },
            cot_core::instruction::CancelSolAuction {},
        );
        self.send_logs(&[i], &fp, &[by])
    }

    fn auction(&self, id: u64) -> SolAuction {
        read(&self.svm, &auction_pda(id))
    }

    fn house(&self) -> SolAuctionHouse {
        read(&self.svm, &house_pda())
    }
}

#[test]
fn sol_auction_first_bid_then_outbid_refunds_in_the_same_instruction() {
    let mut env = Env::ready();
    let id = env.open_auction(SOL, 3_600);
    assert_eq!(id, 0);
    let esc = auction_pda(id);
    let rent = lamports(&env.svm, &esc);
    let a = env.auction(id);
    assert_eq!((a.min_bid, a.leader, a.leader_amount, a.run_ref), (SOL, Pubkey::default(), 0, RUN_REF));
    assert_eq!(a.end_ts, a.orig_end_ts);


    let alice = env.bidder();
    let bob = env.bidder();
    let (a0, b0) = (lamports(&env.svm, &pk_of(&alice)), lamports(&env.svm, &pk_of(&bob)));
    let logs = env.bid(id, &alice, None, SOL).unwrap();
    assert_eq!(lamports(&env.svm, &pk_of(&alice)), a0 - SOL);
    assert_eq!(lamports(&env.svm, &esc), rent + SOL);
    let ev = events::<SolBidPlaced>(&logs);
    assert_eq!(ev.len(), 1);
    assert_eq!((ev[0].bidder, ev[0].amount, ev[0].paid, ev[0].bid_count), (pk_of(&alice), SOL, SOL, 1));
    assert_eq!(ev[0].previous_leader, Pubkey::default());
    assert!(events::<SolBidRefunded>(&logs).is_empty());


    let step = SOL / 20;
    let logs = env.bid(id, &bob, Some(pk_of(&alice)), SOL + step).unwrap();
    assert_eq!(lamports(&env.svm, &pk_of(&alice)), a0);
    assert_eq!(lamports(&env.svm, &pk_of(&bob)), b0 - SOL - step);
    assert_eq!(lamports(&env.svm, &esc), rent + SOL + step);
    let a = env.auction(id);
    assert_eq!((a.leader, a.leader_amount, a.bid_count), (pk_of(&bob), SOL + step, 2));
    let r = events::<SolBidRefunded>(&logs);
    assert_eq!(r.len(), 1);
    assert_eq!((r[0].bidder, r[0].amount, r[0].reason, r[0].stranded), (pk_of(&alice), SOL, 0, false));
    let p = events::<SolBidPlaced>(&logs);
    assert_eq!((p[0].previous_leader, p[0].previous_amount), (pk_of(&alice), SOL));
    assert_eq!(env.house().total_refunded, SOL);
}

#[test]
fn sol_auction_open_is_settler_only_with_unique_ids_and_bounds() {
    let mut env = Env::ready();
    let now = env.now();
    let thief = env.bidder();
    let i = env.open_auction_ix(&pk_of(&thief), 0, SOL, now, now + 3_600);
    expect_err(env.send(&[i], &thief, &[]), "NotSettler");

    let s = env.settler.insecure_clone();
    let sk = pk_of(&s);

    let i = env.open_auction_ix(&sk, 1, SOL, now, now + 3_600);
    expect_err(env.send(&[i], &s, &[]), "AuctionIdMismatch");

    for (min_bid, start, end) in [
        (SOL / 100 - 1, now, now + 3_600),
        (SOL, now, now + 3_599),
        (SOL, now, now + 7 * 86_400 + 1),
        (SOL, now - 601, now + 3_600),
        (SOL, now + 31 * 86_400, now + 32 * 86_400),
        (SOL, now + 7_200, now + 3_600),
    ] {
        let i = env.open_auction_ix(&sk, 0, min_bid, start, end);
        expect_err(env.send(&[i], &s, &[]), "InvalidAuctionParams");
    }
    let logs = {
        let i = env.open_auction_ix(&sk, 0, SOL / 100, now, now + 3_600);
        env.send_logs(&[i], &s, &[]).unwrap()
    };
    let ev = events::<SolAuctionOpened>(&logs);
    assert_eq!((ev[0].id, ev[0].min_bid, ev[0].run_ref, ev[0].opener), (0, SOL / 100, RUN_REF, sk));
    assert_eq!(env.house().next_id, 1);


    env.cancel_auction(0, &s, None).unwrap();
    let i = env.open_auction_ix(&sk, 0, SOL, now, now + 3_600);
    expect_err(env.send(&[i], &s, &[]), "AuctionIdMismatch");
    assert_eq!(env.open_auction(SOL, 3_600), 1);
}

#[test]
fn sol_auction_rejects_a_too_small_bid_or_raise() {
    let mut env = Env::ready();

    let id = env.open_auction(SOL / 10, 3_600);
    let alice = env.bidder();
    let bob = env.bidder();
    expect_err(env.bid(id, &alice, None, SOL / 10 - 1), "BidTooLow");
    env.bid(id, &alice, None, SOL / 10).unwrap();
    let least = SOL / 10 + SOL / 100;
    expect_err(env.bid(id, &bob, Some(pk_of(&alice)), least - 1), "BidTooLow");
    env.bid(id, &bob, Some(pk_of(&alice)), least).unwrap();
    assert_eq!(env.auction(id).step(), SOL / 100);
}

#[test]
fn sol_auction_refund_cannot_be_redirected_or_skipped() {
    let mut env = Env::ready();
    let id = env.open_auction(SOL, 3_600);
    let alice = env.bidder();
    let bob = env.bidder();
    let thief = env.bidder();

    expect_err(env.bid(id, &alice, Some(pk_of(&thief)), SOL), "PreviousBidderMismatch");
    env.bid(id, &alice, None, SOL).unwrap();

    let t0 = lamports(&env.svm, &pk_of(&thief));

    expect_err(env.bid(id, &bob, Some(pk_of(&thief)), 2 * SOL), "PreviousBidderMismatch");

    expect_err(env.bid(id, &bob, Some(pk_of(&bob)), 2 * SOL), "PreviousBidderMismatch");

    expect_err(env.bid(id, &bob, None, 2 * SOL), "PreviousBidderMismatch");

    let mut i = env.bid_ix(id, &pk_of(&bob), Some(pk_of(&alice)), 2 * SOL);
    i.accounts[4].is_writable = false;
    let fp = env.fee_payer();
    expect_err(env.send(&[i], &fp, &[&bob]), "ConstraintMut");
    assert_eq!(lamports(&env.svm, &pk_of(&thief)), t0);
    assert_eq!(env.auction(id).leader, pk_of(&alice));


    let mut i = env.bid_ix(id, &pk_of(&bob), Some(pk_of(&alice)), 2 * SOL);
    i.accounts[3].pubkey = to_addr(&pk_of(&thief));
    expect_err(env.send(&[i], &fp, &[&bob]), "Error");
}

#[test]
fn sol_auction_leader_raises_his_own_bid_by_the_difference() {
    let mut env = Env::ready();
    let id = env.open_auction(SOL, 3_600);
    let alice = env.bidder();
    let a0 = lamports(&env.svm, &pk_of(&alice));
    env.bid(id, &alice, None, SOL).unwrap();

    expect_err(env.bid(id, &alice, Some(pk_of(&alice)), 2 * SOL), "PreviousBidderMismatch");
    expect_err(env.bid(id, &alice, None, SOL + SOL / 20 - 1), "BidTooLow");
    let logs = env.bid(id, &alice, None, 2 * SOL).unwrap();
    assert_eq!(lamports(&env.svm, &pk_of(&alice)), a0 - 2 * SOL);
    assert_eq!(lamports(&env.svm, &auction_pda(id)) - env.auction(id).leader_amount, {

        let rent = lamports(&env.svm, &auction_pda(id)) - 2 * SOL;
        rent
    });
    let p = events::<SolBidPlaced>(&logs);
    assert_eq!((p[0].amount, p[0].paid), (2 * SOL, SOL));
    assert!(events::<SolBidRefunded>(&logs).is_empty());
}

#[test]
fn sol_auction_late_bids_extend_the_end_up_to_the_cap() {
    let mut env = Env::ready();
    let id = env.open_auction(SOL, 3_600);
    let orig_end = env.auction(id).end_ts;
    let alice = env.bidder();
    let bob = env.bidder();


    env.bid(id, &alice, None, SOL).unwrap();
    assert_eq!(env.auction(id).end_ts, orig_end);


    env.warp(orig_end - env.now() - 60);
    env.bid(id, &bob, Some(pk_of(&alice)), 2 * SOL).unwrap();
    assert_eq!(env.auction(id).end_ts, orig_end + 60);


    let (mut leader, mut other) = (bob, alice);
    let mut amount = 2 * SOL;
    for _ in 0..40 {
        let end = env.auction(id).end_ts;
        env.warp(end - env.now() - 10);
        amount += SOL / 20;
        env.bid(id, &other, Some(pk_of(&leader)), amount).unwrap();
        std::mem::swap(&mut leader, &mut other);
        assert!(env.auction(id).end_ts <= orig_end + 1_800);
    }
    let a = env.auction(id);
    assert_eq!((a.end_ts, a.orig_end_ts), (orig_end + 1_800, orig_end));


    env.warp(a.end_ts - env.now());
    expect_err(env.bid(id, &other, Some(pk_of(&leader)), amount + SOL), "AuctionEnded");
}

#[test]
fn sol_auction_bid_before_start_or_while_paused_is_refused() {
    let mut env = Env::ready();
    let s = env.settler.insecure_clone();
    let now = env.now();
    let i = env.open_auction_ix(&pk_of(&s), 0, SOL, now + 600, now + 4_200);
    env.send(&[i], &s, &[]).unwrap();
    let alice = env.bidder();
    expect_err(env.bid(0, &alice, None, SOL), "AuctionNotStarted");
    env.warp(600);
    let guardian = env.guardian.insecure_clone();
    env.pause(&guardian).unwrap();
    expect_err(env.bid(0, &alice, None, SOL), "Paused");
    let admin = env.admin.insecure_clone();
    env.unpause(&admin).unwrap();
    env.bid(0, &alice, None, SOL).unwrap();
}

#[test]
fn sol_auction_settle_pays_the_treasury_once() {
    let mut env = Env::ready();
    let id = env.open_auction(SOL, 3_600);
    let esc = auction_pda(id);
    let rent = lamports(&env.svm, &esc);
    let alice = env.bidder();
    let bob = env.bidder();
    env.bid(id, &alice, None, SOL).unwrap();
    env.bid(id, &bob, Some(pk_of(&alice)), 3 * SOL).unwrap();

    expect_err(env.settle_sol(id, &bob), "AuctionNotEnded");
    env.warp(3_600);

    expect_err(env.settle_sol(id, &alice), "NotAuctionWinner");

    let t = pk_of(&env.treasury_sol);
    let t0 = lamports(&env.svm, &t);
    let b0 = lamports(&env.svm, &pk_of(&bob));
    let logs = env.settle_sol(id, &bob).unwrap();
    assert_eq!(lamports(&env.svm, &t), t0 + 3 * SOL + rent);
    assert_eq!(lamports(&env.svm, &pk_of(&bob)), b0);
    assert_eq!(lamports(&env.svm, &esc), 0);
    let ev = events::<SolAuctionSettled>(&logs);
    assert_eq!((ev[0].winner, ev[0].amount, ev[0].rest, ev[0].treasury_sol), (pk_of(&bob), 3 * SOL, rent, t));
    assert_eq!(env.house().total_settled, 3 * SOL);


    expect_err(env.settle_sol(id, &bob), "AccountNotInitialized");
    expect_err(env.expire_auction(id, Some(pk_of(&bob))), "AccountNotInitialized");
}

#[test]
fn sol_auction_settle_only_reaches_the_configured_treasury() {
    let mut env = Env::ready();
    let id = env.open_auction(SOL, 3_600);
    let alice = env.bidder();
    env.bid(id, &alice, None, SOL).unwrap();
    env.warp(3_600);
    let thief = env.bidder();
    let fp = env.fee_payer();
    let i = ix(
        cot_core::accounts::SettleSol {
            winner: pk_of(&alice),
            config: env.config,
            house: house_pda(),
            auction: auction_pda(id),
            treasury_sol: pk_of(&thief),
        },
        cot_core::instruction::SettleSol {},
    );
    expect_err(env.send(&[i], &fp, &[&alice]), "ConstraintHasOne");
}

#[test]
fn sol_auction_lapsed_claim_forfeits_ten_percent_and_refunds_the_rest() {
    let mut env = Env::ready();
    let id = env.open_auction(SOL, 3_600);
    let esc = auction_pda(id);
    let rent = lamports(&env.svm, &esc);
    let alice = env.bidder();
    env.bid(id, &alice, None, 2 * SOL).unwrap();

    env.warp(3_600);

    expect_err(env.expire_auction(id, Some(pk_of(&alice))), "ClaimWindowOpen");
    env.warp(86_400 - 1);
    expect_err(env.expire_auction(id, Some(pk_of(&alice))), "ClaimWindowOpen");
    env.warp(1);
    expect_err(env.settle_sol(id, &alice), "ClaimWindowClosed");

    let thief = env.bidder();
    expect_err(env.expire_auction(id, Some(pk_of(&thief))), "PreviousBidderMismatch");
    expect_err(env.expire_auction(id, None), "PreviousBidderMismatch");

    let t = pk_of(&env.treasury_sol);
    let (t0, a0) = (lamports(&env.svm, &t), lamports(&env.svm, &pk_of(&alice)));
    let logs = env.expire_auction(id, Some(pk_of(&alice))).unwrap();
    let forfeit = 2 * SOL / 10;
    assert_eq!(lamports(&env.svm, &pk_of(&alice)), a0 + 2 * SOL - forfeit);
    assert_eq!(lamports(&env.svm, &t), t0 + forfeit + rent);
    assert_eq!(lamports(&env.svm, &esc), 0);
    let ev = events::<SolAuctionExpired>(&logs);
    assert_eq!((ev[0].leader, ev[0].amount, ev[0].forfeit, ev[0].to_treasury), (pk_of(&alice), 2 * SOL, forfeit, forfeit + rent));
    let r = events::<SolBidRefunded>(&logs);
    assert_eq!((r[0].amount, r[0].reason), (2 * SOL - forfeit, 1));
    let h = env.house();
    assert_eq!((h.total_forfeited, h.total_refunded), (forfeit, 2 * SOL - forfeit));
}




#[test]
fn sol_auction_settle_works_while_paused_and_only_a_lapse_forfeits() {
    let mut env = Env::ready();
    let guardian = env.guardian.insecure_clone();
    let admin = env.admin.insecure_clone();
    let t = pk_of(&env.treasury_sol);


    let id = env.open_auction(SOL, 3_600);
    let esc = auction_pda(id);
    let rent = lamports(&env.svm, &esc);
    let alice = env.bidder();
    env.bid(id, &alice, None, 2 * SOL).unwrap();
    env.warp(3_600 + 3_600);
    env.pause(&guardian).unwrap();

    env.warp(86_400 - 3_600 - 1);
    let (t0, a0) = (lamports(&env.svm, &t), lamports(&env.svm, &pk_of(&alice)));
    let logs = env.settle_sol(id, &alice).unwrap();
    assert_eq!(lamports(&env.svm, &t), t0 + 2 * SOL + rent);
    assert_eq!(lamports(&env.svm, &pk_of(&alice)), a0);
    assert_eq!(lamports(&env.svm, &esc), 0);
    assert_eq!(events::<SolAuctionSettled>(&logs)[0].amount, 2 * SOL);

    env.warp(10);
    env.unpause(&admin).unwrap();
    expect_err(env.expire_auction(id, Some(pk_of(&alice))), "AccountNotInitialized");
    assert_eq!(env.house().total_forfeited, 0);



    let id = env.open_auction(SOL, 3_600);
    let esc = auction_pda(id);
    let rent = lamports(&env.svm, &esc);
    let bob = env.bidder();
    env.bid(id, &bob, None, 2 * SOL).unwrap();
    env.warp(3_600 + 86_400);
    expect_err(env.settle_sol(id, &bob), "ClaimWindowClosed");
    let (t0, b0) = (lamports(&env.svm, &t), lamports(&env.svm, &pk_of(&bob)));
    let logs = env.expire_auction(id, Some(pk_of(&bob))).unwrap();
    let forfeit = 2 * SOL / 10;
    assert_eq!(lamports(&env.svm, &pk_of(&bob)), b0 + 2 * SOL - forfeit);
    assert_eq!(lamports(&env.svm, &t), t0 + forfeit + rent);
    assert_eq!(events::<SolAuctionExpired>(&logs)[0].forfeit, forfeit);
    assert_eq!(env.house().total_forfeited, forfeit);
}

#[test]
fn sol_auction_without_bids_expires_to_the_treasury() {
    let mut env = Env::ready();
    let id = env.open_auction(SOL, 3_600);
    let rent = lamports(&env.svm, &auction_pda(id));
    expect_err(env.expire_auction(id, None), "AuctionNotEnded");
    env.warp(3_600);
    let t = pk_of(&env.treasury_sol);
    let t0 = lamports(&env.svm, &t);
    env.expire_auction(id, None).unwrap();
    assert_eq!(lamports(&env.svm, &t), t0 + rent);
    assert_eq!(lamports(&env.svm, &auction_pda(id)), 0);
}

#[test]
fn sol_auction_cancel_refunds_the_whole_bid_even_while_paused() {
    let mut env = Env::ready();
    let id = env.open_auction(SOL, 3_600);
    let rent = lamports(&env.svm, &auction_pda(id));
    let alice = env.bidder();
    let a0 = lamports(&env.svm, &pk_of(&alice));
    env.bid(id, &alice, None, SOL).unwrap();

    let thief = env.bidder();
    expect_err(env.cancel_auction(id, &thief, Some(pk_of(&alice))), "NotSettlerOrAdmin");
    let admin = env.admin.insecure_clone();
    expect_err(env.cancel_auction(id, &admin, Some(pk_of(&thief))), "PreviousBidderMismatch");

    let guardian = env.guardian.insecure_clone();
    env.pause(&guardian).unwrap();
    let t = pk_of(&env.treasury_sol);
    let t0 = lamports(&env.svm, &t);
    let logs = env.cancel_auction(id, &admin, Some(pk_of(&alice))).unwrap();
    assert_eq!(lamports(&env.svm, &pk_of(&alice)), a0);
    assert_eq!(lamports(&env.svm, &t), t0 + rent);
    let ev = events::<SolAuctionCancelled>(&logs);
    assert_eq!((ev[0].by, ev[0].leader, ev[0].amount, ev[0].to_treasury), (pk_of(&admin), pk_of(&alice), SOL, rent));
    assert_eq!(events::<SolBidRefunded>(&logs)[0].reason, 2);
}




#[test]
fn sol_auction_executable_leader_cannot_block_outbidding() {
    let mut env = Env::ready();
    let id = env.open_auction(SOL, 3_600);
    let esc = auction_pda(id);
    let rent = lamports(&env.svm, &esc);
    let alice = env.bidder();
    let bob = env.bidder();
    env.bid(id, &alice, None, SOL).unwrap();




    let held = lamports(&env.svm, &pk_of(&alice));
    let mut acc = env.svm.get_account(&to_addr(&cot_core::ID)).unwrap();
    assert!(acc.executable);
    acc.lamports = held;
    env.svm.set_account(alice.pubkey(), acc).unwrap();
    let a0 = lamports(&env.svm, &pk_of(&alice));

    let logs = env.bid(id, &bob, Some(pk_of(&alice)), 2 * SOL).unwrap();
    assert_eq!(lamports(&env.svm, &pk_of(&alice)), a0);
    assert_eq!(lamports(&env.svm, &esc), rent + 3 * SOL);
    let r = events::<SolBidRefunded>(&logs);
    assert!(r[0].stranded);
    let a = env.auction(id);
    assert_eq!((a.leader, a.leader_amount, a.stranded_lamports), (pk_of(&bob), 2 * SOL, SOL));
    assert_eq!(env.house().total_stranded, SOL);

    env.warp(3_600);
    let t = pk_of(&env.treasury_sol);
    let t0 = lamports(&env.svm, &t);
    let logs = env.settle_sol(id, &bob).unwrap();
    assert_eq!(lamports(&env.svm, &t), t0 + 3 * SOL + rent);
    assert_eq!(events::<SolAuctionSettled>(&logs)[0].rest, rent + SOL);
}

















const CREATE_ACCOUNT_ALLOW_PREFUND: &str = "6sPDzwyARRExKH52LECxcGoqziH8G7SZofwuxi8Ja331";

const PREFUND: u64 = 1_000_000;




fn svm_with_prefund_feature(active: bool) -> LiteSVM {
    let mut features = LiteSVM::mainnet_feature_set();
    let id = addr(CREATE_ACCOUNT_ALLOW_PREFUND);
    if active {
        features.activate(&id, 0);
    } else {
        features.deactivate(&id);
    }
    LiteSVM::default()
        .with_feature_set(features)
        .with_builtins()
        .with_lamports(1_000_000 * SOL)
        .with_sysvars()
        .with_feature_accounts()
        .with_default_programs()
        .with_sigverify(true)
        .with_blockhash_check(true)
        .with_precompiles()
}



fn prefund(env: &mut Env, target: &Pubkey) {
    assert!(env.svm.get_account(&to_addr(target)).is_none_or(|a| a.lamports == 0));
    env.svm.airdrop(&to_addr(target), PREFUND).unwrap();
    let acc = env.svm.get_account(&to_addr(target)).unwrap();
    assert_eq!((acc.lamports, acc.owner, acc.data.len()), (PREFUND, addr(SYSTEM_PROGRAM), 0));
}

fn init_player_ix(wallet: &Pubkey, state: &Pubkey) -> Instruction {
    ix(
        cot_core::accounts::InitPlayer { player: *wallet, player_state: *state, system_program: system_pk() },
        cot_core::instruction::InitPlayer {},
    )
}

#[test]
fn prefunded_pdas_do_not_block_open_sol_auction_or_init_player_with_simd0312() {
    let mut env = Env::ready_in(svm_with_prefund_feature(true), TOKEN_PROGRAM);

    assert!(env.svm.get_account(&addr(CREATE_ACCOUNT_ALLOW_PREFUND)).is_some());


    let id = env.next_auction_id();
    let esc = auction_pda(id);
    let wallet = Keypair::new();
    env.svm.airdrop(&wallet.pubkey(), 10 * SOL).unwrap();
    let w = pk_of(&wallet);
    let state = pda(&[PLAYER_SEED, w.as_ref()]);
    prefund(&mut env, &esc);
    prefund(&mut env, &state);


    assert_eq!(env.open_auction(SOL, 3_600), id);
    let acc = env.svm.get_account(&to_addr(&esc)).unwrap();
    assert_eq!(acc.owner, to_addr(&cot_core::ID));
    assert_eq!(acc.data.len(), 8 + SolAuction::INIT_SPACE);
    assert!(acc.lamports >= PREFUND && acc.lamports >= env.svm.minimum_balance_for_rent_exemption(acc.data.len()));
    let a = env.auction(id);
    assert_eq!((a.min_bid, a.leader, a.leader_amount, a.run_ref), (SOL, Pubkey::default(), 0, RUN_REF));
    assert_eq!(env.house().next_id, id + 1);


    env.send(&[init_player_ix(&w, &state)], &wallet, &[]).expect("init player on a prefunded PDA");
    let acc = env.svm.get_account(&to_addr(&state)).unwrap();
    assert_eq!(acc.owner, to_addr(&cot_core::ID));
    assert_eq!(acc.data.len(), 8 + PlayerState::INIT_SPACE);
    assert!(acc.lamports >= PREFUND && acc.lamports >= env.svm.minimum_balance_for_rent_exemption(acc.data.len()));
    let ps: PlayerState = read(&env.svm, &state);
    assert_eq!(ps.owner, w);


    let alice = env.bidder();
    env.bid(id, &alice, None, SOL).unwrap();
    assert_eq!(env.auction(id).leader, pk_of(&alice));
}



#[test]
fn prefunded_pdas_block_init_without_simd0312_control() {
    let mut env = Env::ready_in(svm_with_prefund_feature(false), TOKEN_PROGRAM);
    assert!(env.svm.get_account(&addr(CREATE_ACCOUNT_ALLOW_PREFUND)).is_none());

    let id = env.next_auction_id();
    let esc = auction_pda(id);
    let wallet = Keypair::new();
    env.svm.airdrop(&wallet.pubkey(), 10 * SOL).unwrap();
    let w = pk_of(&wallet);
    let state = pda(&[PLAYER_SEED, w.as_ref()]);
    prefund(&mut env, &esc);
    prefund(&mut env, &state);

    let now = env.now();
    let s = env.settler.insecure_clone();
    let i = env.open_auction_ix(&pk_of(&s), id, SOL, now, now + 3_600);
    expect_err(env.send(&[i], &s, &[]), "InvalidInstructionData");
    expect_err(env.send(&[init_player_ix(&w, &state)], &wallet, &[]), "InvalidInstructionData");


    for p in [esc, state] {
        let acc = env.svm.get_account(&to_addr(&p)).unwrap();
        assert_eq!((acc.lamports, acc.owner, acc.data.len()), (PREFUND, addr(SYSTEM_PROGRAM), 0));
    }
}
