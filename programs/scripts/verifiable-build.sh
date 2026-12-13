#!/usr/bin/env bash
set -euo pipefail

SOLANA_VERIFY_VERSION="0.5.2"
QUERY_SECURITY_TXT_VERSION="1.1.3"
EXPECTED_IMAGE_DIGEST="sha256:f71be5ca7620b7e40933b7f1294fa44e01d08c1fc5ba1f375a2478f5a01580d3"
LIBRARY="cot_core"
SBF_ARCH="v3"
PLATFORM_TOOLS_VERSION="v1.53"
PLATFORM_TOOLS_SHA256="876b5c294a38d41d40bed4592911091e92cc3f399dd17a0f9cac87b1df9ab120"
PLATFORM_TOOLS_URL="https://github.com/anza-xyz/platform-tools/releases/download/$PLATFORM_TOOLS_VERSION/platform-tools-linux-x86_64.tar.bz2"
IMAGE="solanafoundation/solana-verifiable-build@$EXPECTED_IMAGE_DIGEST"

cluster="mainnet"
case "${1:-}" in
  "") ;;
  --devnet) cluster="devnet" ;;
  *) echo "usage: $0 [--devnet]" >&2; exit 2 ;;
esac

programs_dir="$(cd "$(dirname "$0")/.." && pwd)"
cd "$programs_dir"

command -v docker >/dev/null || { echo "docker not found: install Docker first" >&2; exit 2; }

tools_root="${COT_VERIFY_TOOLS:-$HOME/.cache/cot-verify-tools}"
export CARGO_HOME="${COT_VERIFY_CARGO_HOME:-$HOME/.cache/cot-cargo-home}"
export CARGO_TARGET_DIR="${TMPDIR:-/tmp}/cot-verify-tools-build"
mkdir -p "$tools_root" "$CARGO_HOME"

pt_tarball="$tools_root/platform-tools-$PLATFORM_TOOLS_VERSION-linux-x86_64.tar.bz2"
if [ ! -f "$pt_tarball" ]; then
  curl -fsSL --proto '=https' -o "$pt_tarball.part" "$PLATFORM_TOOLS_URL"
  mv "$pt_tarball.part" "$pt_tarball"
fi
pt_sha="$(sha256sum "$pt_tarball" | awk '{print $1}')"
if [ "$pt_sha" != "$PLATFORM_TOOLS_SHA256" ]; then
  echo "platform-tools $PLATFORM_TOOLS_VERSION hash mismatch: $pt_tarball has sha256 $pt_sha, expected $PLATFORM_TOOLS_SHA256. Delete the file only after checking where it came from." >&2
  exit 1
fi

install_tool() { # crate version binary
  if ! "$tools_root/bin/$3" --version 2>/dev/null | grep -q "$2"; then
    cargo install --locked --root "$tools_root" "$1" --version "$2"
  fi
}
install_tool solana-verify "$SOLANA_VERIFY_VERSION" solana-verify
[ -x "$tools_root/bin/query-security-txt" ] || cargo install --locked --root "$tools_root" query-security-txt --version "$QUERY_SECURITY_TXT_VERSION"
rm -rf "$CARGO_TARGET_DIR"
unset CARGO_TARGET_DIR
sv="$tools_root/bin/solana-verify"
qst="$tools_root/bin/query-security-txt"

solana_version="$(sed -n 's/^solana = "\(.*\)"/\1/p' Cargo.toml)"
image_config="$(ls "$CARGO_HOME"/registry/src/*/"solana-verify-$SOLANA_VERIFY_VERSION"/src/image_config.rs 2>/dev/null | head -n 1 || true)"
[ -n "$image_config" ] || { echo "source of solana-verify $SOLANA_VERIFY_VERSION not found under $CARGO_HOME/registry; delete $sv and run again to reinstall it" >&2; exit 1; }
image_entry="m.insert(($(echo "$solana_version" | sed 's/\./, /g')), \"$EXPECTED_IMAGE_DIGEST\");"
grep -qF "$image_entry" "$image_config" || {
  echo "solana-verify $SOLANA_VERIFY_VERSION does not map Solana $solana_version to $EXPECTED_IMAGE_DIGEST ($image_config)" >&2
  exit 1
}

workdir="$(docker run --rm "$IMAGE" pwd)"
sdk_rel="target/cot-sbf-sdk"
build_args=(build --library-name "$LIBRARY" --arch "$SBF_ARCH"
  "--cargo-build-sbf-args=--skip-tools-install --sbf-sdk $workdir/$sdk_rel")
if [ "$cluster" = "devnet" ]; then
  build_args+=(-- --features devnet)
fi

out="target/verifiable/$cluster"
log="$(mktemp)"
reclaim_target() {
  [ -d target ] || return 0
  docker run --rm -v "$programs_dir/target:/t" "$IMAGE" \
    chown -R "$(id -u):$(id -g)" /t >/dev/null 2>&1 || true
}
cleanup() {
  reclaim_target
  [ -d target ] && find target -mindepth 1 -maxdepth 1 ! -name verifiable -exec rm -rf {} +
  rm -f "$log"
}
trap cleanup EXIT

reclaim_target
rm -rf "$sdk_rel"
mkdir -p target
docker run --rm -v "$programs_dir/target:/t" -v "$pt_tarball:/pt.tar.bz2:ro" \
  -e PT_SHA="$PLATFORM_TOOLS_SHA256" -e SDK_DIR="/t/${sdk_rel#target/}" "$IMAGE" bash -euo pipefail -c '
    echo "$PT_SHA  /pt.tar.bz2" | sha256sum -c --quiet
    sdk="$(dirname "$(readlink -f "$(command -v cargo-build-sbf)")")/platform-tools-sdk/sbf"
    cp -a "$sdk" "$SDK_DIR"
    rm "$SDK_DIR/dependencies/platform-tools"
    mkdir "$SDK_DIR/dependencies/platform-tools" "$SDK_DIR/dependencies/criterion"
    tar -xjf /pt.tar.bz2 -C "$SDK_DIR/dependencies/platform-tools"
    touch "$SDK_DIR/dependencies/criterion-v2.3.3.md"
    "$SDK_DIR/dependencies/platform-tools/rust/bin/rustc" --version
  '

"$sv" "${build_args[@]}" 2>&1 | tee "$log"
reclaim_target

grep -qF "Found docker image for Solana version $solana_version" "$log" || {
  echo "the build log does not show solana-verify taking the image of Solana $solana_version from its table" >&2
  exit 1
}
if grep -q "releases/download/" "$log"; then
  echo "the build downloaded a release asset (see the log above); only the checked platform-tools $PLATFORM_TOOLS_VERSION may be used" >&2
  exit 1
fi

so="target/deploy/$LIBRARY.so"
[ -f "$so" ] || { echo "build finished without $so" >&2; exit 1; }
e_flags="$(od -An -tu4 -j48 -N4 "$so" | tr -d ' ')"
[ "$e_flags" = "${SBF_ARCH#v}" ] || { echo "$so has ELF e_flags $e_flags, expected ${SBF_ARCH#v} (SBPF $SBF_ARCH)" >&2; exit 1; }

mkdir -p "$out"
cp "$so" "$out/$LIBRARY.so"
exec_hash="$("$sv" get-executable-hash "$out/$LIBRARY.so")"
file_sha="$(sha256sum "$out/$LIBRARY.so" | awk '{print $1}')"
placeholders="$(grep -c "SET-AT-DEPLOY" "$out/$LIBRARY.so" || true)"
security_txt="$("$qst" "$out/$LIBRARY.so" 2>&1 || true)"

{
  echo "cluster: $cluster"
  echo "library: $LIBRARY"
  echo "source_commit: ${COT_SOURCE_COMMIT:-unknown (pass COT_SOURCE_COMMIT)}"
  echo "solana_verify: $SOLANA_VERIFY_VERSION"
  echo "solana (workspace.metadata.cli): $solana_version"
  echo "image: $IMAGE"
  echo "sbpf arch: $SBF_ARCH (ELF e_flags $e_flags)"
  echo "platform-tools: $PLATFORM_TOOLS_VERSION linux-x86_64 sha256 $pt_sha"
  echo "executable_hash (solana-verify): $exec_hash"
  echo "file_sha256: $file_sha"
  echo "size_bytes: $(stat -c %s "$out/$LIBRARY.so")"
  echo "set_at_deploy_placeholders: $placeholders"
  echo "--- query-security-txt ---"
  echo "$security_txt"
} | tee "$out/build-info.txt"

if [ "$cluster" = "mainnet" ] && [ "$placeholders" != "0" ]; then
  echo "NOT READY FOR MAINNET: $placeholders SET-AT-DEPLOY placeholder(s) left in the binary." >&2
  exit 1
fi
