#!/bin/bash
# Probe (autobyteus-344): a node-managed harness store, as a non-root user, in a throwaway container of the beta image.
# Installs each harness into <store>/<kind>/<version>, a private Node 24 for npm-based harnesses, shims in <store>/bin,
# then reads each version through its shim. No credentials are used.
set -u
STORE=$HOME/store; mkdir -p "$STORE/bin"
arch=$(uname -m); case $arch in aarch64) narch=arm64;; x86_64) narch=x64;; esac
t0=$(date +%s)
log(){ printf '[%4ss] %s\n' $(( $(date +%s)-t0 )) "$*"; }
# 1. Node 24 (official tarball, sha256 from SHASUMS256.txt)
NV=$(curl -fsSL https://nodejs.org/dist/index.json | python3 -c 'import json,sys;print(next(r["version"] for r in json.load(sys.stdin) if r["version"].startswith("v24.")))')
f=node-$NV-linux-$narch.tar.xz
curl -fsSLO https://nodejs.org/dist/$NV/$f && curl -fsSL https://nodejs.org/dist/$NV/SHASUMS256.txt | grep " $f\$" | sha256sum -c - >/dev/null && log "node $NV sha256 ok"
mkdir -p "$STORE/node/$NV" && tar -xJf $f -C "$STORE/node/$NV" --strip-components=1 && rm $f
NODE=$STORE/node/$NV/bin/node; NPM="$NODE $STORE/node/$NV/lib/node_modules/npm/bin/npm-cli.js"
log "node: $($NODE -v)"
# 2. npm-based harnesses into version folders
install_npm(){ kind=$1 pkg=$2 cmd=$3; shift 3
  v=$($NPM view "$pkg" version 2>/dev/null); dir=$STORE/$kind/$v
  if env "$@" $NPM install --prefix "$dir" --no-fund --no-audit --loglevel=error "$pkg@$v" >"$HOME/$kind.log" 2>&1; then
    printf '#!/bin/sh\nexec "%s" "%s" "$@"\n' "$NODE" "$(readlink -f "$dir/node_modules/.bin/$cmd")" > "$STORE/bin/$cmd"; chmod +x "$STORE/bin/$cmd"
    log "$kind $v installed ($(du -sh "$dir" | cut -f1))"
  else log "$kind $v FAILED: $(tail -3 "$HOME/$kind.log" | tr '\n' ' ')"; fi; }
install_npm codex @openai/codex codex
install_npm claude @anthropic-ai/claude-code claude
install_npm grok @xai-official/grok grok GROK_HOME=$HOME/grok-scratch npm_config_ignore_scripts=false npm_config_include=optional
install_npm dsh @deepseek-ai/dsh dsh
# 3. Antigravity with Google's installer into a version folder
curl -fsSL --compressed https://antigravity.google/cli/install.sh -o agy.sh && mkdir -p "$STORE/antigravity/new" \
 && bash agy.sh --dir "$STORE/antigravity/new" >"$HOME/agy.log" 2>&1 && v=$("$STORE/antigravity/new/agy" --version | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' | head -1) \
 && mv "$STORE/antigravity/new" "$STORE/antigravity/$v" && ln -sf "$STORE/antigravity/$v/agy" "$STORE/bin/agy" && log "antigravity $v installed ($(du -sh "$STORE/antigravity/$v" | cut -f1))" || log "antigravity FAILED: $(tail -3 $HOME/agy.log | tr '\n' ' ')"
# 4. Read versions through the shims, with the store first on PATH
export PATH=$STORE/bin:$PATH
for c in codex claude grok dsh agy; do printf '%s -> %s : ' $c "$(command -v $c)"; ( $c --version 2>&1 | grep -v WARNING | head -1 ); done
# 5. dsh ACP handshake on Node 24 (no key): initialize, then exit
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":1,"clientCapabilities":{}}}' \
 | DSH_HOME=$HOME/dsh-home timeout 60 dsh --profile acp 2>"$HOME/dsh-acp.err" | head -c 600; echo; log "dsh acp exit=${PIPESTATUS[1]}"; head -5 "$HOME/dsh-acp.err"
# 6. Who wrote where
log "home writes: $(ls -A $HOME | tr '\n' ' ')"; du -sh "$STORE"
