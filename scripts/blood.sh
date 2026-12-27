#!/bin/sh
# Isolate the compiler store even when several Blood projects share one host.
set -eu
cd "$(dirname "$0")/../simulation"
ROOT="$(cd .. && pwd)"
: "${BLOOD_BIN:=$HOME/.blood/toolchains/v0.0.24/blood}"
if ! test -x "$BLOOD_BIN"; then BLOOD_BIN=blood; fi
case "$("$BLOOD_BIN" --version)" in
  "blood 0.0.24 "*) ;;
  *) echo 'Install Blood v0.0.24 or set BLOOD_BIN to that compiler' >&2; exit 1 ;;
esac
export BLOOD_DB="${DAWN_BLOOD_CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/dawn-pending-$(printf %s "$ROOT" | cksum | cut -d" " -f1)}"
mkdir -p "$BLOOD_DB"
if [ -x /opt/homebrew/opt/llvm@22/bin/clang ]; then
  : "${BLOOD_CC:=/opt/homebrew/opt/llvm@22/bin/clang}"
  export BLOOD_CC
fi
if [ -x /opt/homebrew/opt/lld@22/bin/wasm-ld ]; then
  : "${BLOOD_WASM_LD:=/opt/homebrew/opt/lld@22/bin/wasm-ld}"
  export BLOOD_WASM_LD
fi
if [ "$#" -gt 0 ]; then exec "$BLOOD_BIN" "$@"; fi
exec "$BLOOD_BIN" build dawn --target wasm32-unknown-unknown --emit cdylib --release -o "$ROOT/public/play/dawn.wasm"
