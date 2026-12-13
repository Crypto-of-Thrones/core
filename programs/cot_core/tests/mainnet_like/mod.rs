














#![allow(dead_code)]

use litesvm::LiteSVM;
use solana_address::Address;
use std::str::FromStr;


pub const DISABLE_SBPF_V0_V1_V2_DEPLOYMENT: &str = "B8JJXCy5amZyWG9r7EnUYLwzXSXTxG7GZ1qZ1qggo83g";

pub const ENABLE_SBPF_V3: &str = "5cC3foj77CWun58pC51ebHFUWavHWKarWyR5UUik7dnC";

fn feature(id: &str) -> Address {
    Address::from_str(id).unwrap()
}




pub fn svm() -> LiteSVM {
    let mut features = LiteSVM::mainnet_feature_set();
    features.activate(&feature(DISABLE_SBPF_V0_V1_V2_DEPLOYMENT), 0);
    assert!(features.is_active(&feature(ENABLE_SBPF_V3)), "LiteSVM mainnet set lost SBPF v3");
    let svm = LiteSVM::default()
        .with_feature_set(features)
        .with_builtins()
        .with_lamports(1_000_000u64.wrapping_mul(1_000_000_000))
        .with_sysvars()
        .with_feature_accounts()
        .with_default_programs()
        .with_sigverify(true)
        .with_blockhash_check(true)
        .with_precompiles();

    for id in [DISABLE_SBPF_V0_V1_V2_DEPLOYMENT, ENABLE_SBPF_V3] {
        assert_eq!(svm.get_account(&feature(id)).expect("feature account").data[0], 1);
    }
    svm
}
