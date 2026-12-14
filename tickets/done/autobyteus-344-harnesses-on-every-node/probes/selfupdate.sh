#!/bin/bash
# Throwaway: look for each harness's own self-update switches. Temp HOME, no keys.
set -e
export HOME=/tmp/h; mkdir -p $HOME /tmp/s
cd /tmp/s
npm install --prefix /tmp/s/grok --include=optional @xai-official/grok@latest >/dev/null 2>&1
npm install --prefix /tmp/s/codex @openai/codex@latest >/dev/null 2>&1
npm install --prefix /tmp/s/claude @anthropic-ai/claude-code@latest >/dev/null 2>&1
curl -fsSL https://antigravity.google/cli/install.sh -o /tmp/s/agy.sh
bash /tmp/s/agy.sh --dir /tmp/s/agy >/dev/null 2>&1
for f in $(find /tmp/s/grok /tmp/s/codex /tmp/s/claude -type f \( -name 'grok-native' -o -name 'claude.exe' -o -name codex \) -size +1M) /tmp/s/agy/agy; do
  echo "== $f"
  strings -n 6 "$f" | grep -E -o '[A-Z_]*(AUTO_?UPDATE|AUTOUPDATER|UPDATE_CHECK|NO_UPDATE|DISABLE_UPDATE|SKIP_UPDATE)[A-Z_]*' | sort -u | head -20
done
echo "== agy help"; /tmp/s/agy/agy --help 2>&1 | grep -i -E "update" | head
echo "== grok help"; find /tmp/s/grok -name grok-native -type f | head -1 | xargs -I{} {} --help 2>&1 | grep -i update | head
echo "== codex config keys"; f=$(find /tmp/s/codex -type f -name codex -size +1M | head -1); strings -n 6 "$f" | grep -E -o 'check_for_update[a-z_]*' | sort -u
