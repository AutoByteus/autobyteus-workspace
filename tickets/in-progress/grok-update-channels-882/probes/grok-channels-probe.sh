#!/bin/bash
# Shows why Settings -> Agent Runtimes said "Up to date" for Grok 1.x while 2.x existed (autobyteus-882).
# Installs the vendor's stable and unified Grok into two throwaway homes (env -i, no account, no credential, the
# vendor's self-update off), asks each the question AutoByteus asks, and reads the public unified version.
# It never touches ~/.grok or a running AutoByteus, and removes its own folder at the end.
# Usage: bash grok-channels-probe.sh      (under a minute, two downloads)
set -u
ROOT="$(mktemp -d /tmp/ab882-probe-XXXXXX)"
trap 'rm -rf "$ROOT"' EXIT
mkdir -p "$ROOT/scripts"
curl -fsSL https://x.ai/cli/install.sh -o "$ROOT/scripts/stable.sh"
curl -fsSL https://x.ai/cli/unified/install.sh -o "$ROOT/scripts/unified.sh"

in_home() { # in_home <stable|unified> <command...>
  local home="$ROOT/$1"; shift
  env -i HOME="$home" PATH="$home/.grok/bin:/usr/bin:/bin:/usr/sbin:/sbin" SHELL=/bin/bash TMPDIR="$ROOT" \
    GROK_DISABLE_AUTOUPDATER=1 TERM=dumb "$@"
}
install() { mkdir -p "$ROOT/$1"; (cd "$ROOT/$1" && in_home "$1" bash "$ROOT/scripts/$1.sh") >"$ROOT/$1.log" 2>&1; }
install stable & install unified & wait

for channel in stable unified; do
  echo "== $channel install"
  in_home "$channel" grok --version
  echo "grok update --check --json:"
  in_home "$channel" grok update --check --json 2>/dev/null; echo "[exit $?]"
done
echo "== public unified version: $(curl -fsSL https://x.ai/cli/unified/latest)"
echo "== stable install, switching without a signed-in account"
in_home stable grok update --channel unified 2>&1 | tail -2
in_home stable grok --version
echo "== unified install, going back to stable"
in_home unified grok update --legacy-stable 2>&1 | tail -3
in_home unified grok --version
