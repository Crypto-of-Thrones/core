
















#![cfg(feature = "test-sbf")]

mod mainnet_like;

use litesvm::LiteSVM;
use solana_account::Account;
use solana_address::Address;
use solana_instruction::{AccountMeta, Instruction};
use solana_keypair::Keypair;
use solana_signer::Signer;
use solana_transaction::Transaction;
use std::str::FromStr;

const LOADER: &str = "BPFLoaderUpgradeab1e11111111111111111111111";
const RENT: &str = "SysvarRent111111111111111111111111111111111";
const CLOCK: &str = "SysvarC1ock11111111111111111111111111111111";
const PROGRAM_SO: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../target/deploy/cot_core.so");

const E_FLAGS: usize = 48;

fn a(s: &str) -> Address {
    Address::from_str(s).unwrap()
}

fn built_program() -> Vec<u8> {
    std::fs::read(PROGRAM_SO).expect("build the program first: target/deploy/cot_core.so")
}

fn sbpf_version(elf: &[u8]) -> u32 {
    u32::from_le_bytes(elf[E_FLAGS..E_FLAGS + 4].try_into().unwrap())
}



fn upgrade(current: &[u8], new_so: &[u8]) -> Result<Vec<String>, String> {
    assert!(new_so.len() <= current.len(), "the test does not extend programdata");
    let mut svm: LiteSVM = mainnet_like::svm();
    let pid = Address::new_from_array(cot_core::ID.to_bytes());
    svm.add_program(pid, current).unwrap();


    let program = svm.get_account(&pid).unwrap();
    let programdata = Address::new_from_array(program.data[4..36].try_into().unwrap());


    let auth = Keypair::new();
    svm.airdrop(&auth.pubkey(), 100_000_000_000).unwrap();
    let mut pd = svm.get_account(&programdata).unwrap();
    pd.data[12] = 1;
    pd.data[13..45].copy_from_slice(auth.pubkey().as_ref());
    svm.set_account(programdata, pd).unwrap();

    svm.warp_to_slot(10);


    let buffer = Keypair::new();
    let mut data = vec![1u8, 0, 0, 0, 1];
    data.extend_from_slice(auth.pubkey().as_ref());
    data.extend_from_slice(new_so);
    let lamports = svm.minimum_balance_for_rent_exemption(data.len());
    svm.set_account(buffer.pubkey(), Account { lamports, data, owner: a(LOADER), executable: false, rent_epoch: 0 })
        .unwrap();


    let ix = Instruction {
        program_id: a(LOADER),
        accounts: vec![
            AccountMeta::new(programdata, false),
            AccountMeta::new(pid, false),
            AccountMeta::new(buffer.pubkey(), false),
            AccountMeta::new(auth.pubkey(), false),
            AccountMeta::new_readonly(a(RENT), false),
            AccountMeta::new_readonly(a(CLOCK), false),
            AccountMeta::new_readonly(auth.pubkey(), true),
        ],
        data: vec![3, 0, 0, 0],
    };
    let tx = Transaction::new_signed_with_payer(&[ix], Some(&auth.pubkey()), &[&auth], svm.latest_blockhash());
    let logs = svm.send_transaction(tx).map_err(|e| format!("{:?} logs={:?}", e.err, e.meta.logs))?.logs;
    let pd = svm.get_account(&programdata).unwrap();
    assert_eq!(&pd.data[45..45 + new_so.len()], new_so, "programdata holds the new ELF");
    Ok(logs)
}

#[test]
fn upgrade_with_built_binary_follows_mainnet_sbpf_rule() {
    let elf = built_program();
    let result = upgrade(&elf, &elf);
    match sbpf_version(&elf) {
        3 => {
            let logs = result.expect("an SBPF v3 build must upgrade on mainnet");
            println!("SBPF v3 upgrade logs: {logs:?}");
        }
        v => {
            let err = result.expect_err("mainnet refuses to deploy SBPF v0, v1 and v2");
            println!("SBPF v{v} upgrade error: {err}");
            assert!(err.contains("sbpf_version"), "unexpected error: {err}");
        }
    }
}

#[test]
fn upgrade_with_sbpf_v0_elf_is_refused() {
    let elf = built_program();
    let mut v0 = elf.clone();
    v0[E_FLAGS..E_FLAGS + 4].copy_from_slice(&0u32.to_le_bytes());
    let err = upgrade(&elf, &v0).expect_err("mainnet refuses to deploy SBPF v0");
    println!("SBPF v0 upgrade error: {err}");
    assert!(err.contains("sbpf_version"), "unexpected error: {err}");
}
