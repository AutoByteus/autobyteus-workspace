#!/bin/bash
# Build packer (compiled, release mode) -> wsl-layer.tar -> the app's fixed script -> installer, on a
# test-owned tree holding the pinned base image's real base.conf and start-vnc.sh. Never touches /etc or /run.
set -euo pipefail
repo=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-840-windows-follow-ups
data=/private/tmp/i840p3/data
box=/private/tmp/i840p3/chain
rm -rf "$box"; mkdir -p "$box/root/etc/supervisor/conf.d" "$box/root/usr/local/bin" "$box/root/usr/bin" "$box/root/opt" "$box/root/run"
cd "$repo"
echo "# $(date -u +%Y-%m-%dT%H:%M:%SZ) commit $(git rev-parse HEAD) node $(node -v); uncommitted source: [$(git status --short -- autobyteus-server-ts autobyteus-web)]"
(cd autobyteus-web && node -e 'const {packWslLayer}=require("./build/dist/wslLayerBundle.js");packWslLayer(require("path").resolve("../autobyteus-server-ts/docker/wsl/layer"),process.argv[1],true).then(()=>console.log("packWslLayer (release build): ok"))' "$box/wsl-layer.tar")
echo "bundle entries:"; tar -tvf "$box/wsl-layer.tar" | awk '{print $1, $NF}'
cp /private/tmp/i840p2/data/base.conf "$box/root/etc/supervisor/conf.d/base.conf"
cp "$data/start-vnc.sh" "$box/root/usr/local/bin/start-vnc.sh"
ln -s "$(node -p process.execPath)" "$box/root/usr/bin/node"
cat > "$box/stand-ins" <<'SH'
install() { local args=(); while (($#)); do case $1 in -o|-g) shift 2 ;; *) args+=("$1"); shift ;; esac; done; command install "${args[@]}"; }
mv() { [[ $1 == -fT ]] && shift; command mv -f "$@"; }
mktemp() { command mktemp "${@/#\/run\//$LAYER_ROOT/run/}"; }
SH
# The script exactly as electron/windows/wslLayer.ts holds it.
script=$(node -e 'const s=require("fs").readFileSync("autobyteus-web/electron/windows/wslLayer.ts","utf8");const m=s.match(/const install = (.*)\n\s*\+ (.*)\n/);process.stdout.write(eval(m[1]+"+"+m[2]))')
echo "app script: $script"
run() { LAYER_ROOT="$box/root" BASH_ENV="$box/stand-ins" /bin/bash -c "$script" < "$box/wsl-layer.tar"; }
first=$(run 2>"$box/first.err"); echo "first run: $first"; cat "$box/first.err"
echo "second run: $(run 2>/dev/null)"
echo "checkout's --id:  $(bash autobyteus-server-ts/docker/wsl/layer/install-wsl-layer.sh --id autobyteus-server-ts/docker/wsl/layer)"
echo "installed mark:   $(cat "$box/root/etc/autobyteus/wsl-layer-id")"
echo "files left in run/: [$(ls "$box/root/run")]"
echo "start-vnc-wsl.sh against the base's start-vnc.sh:"; diff "$box/root/usr/local/bin/start-vnc.sh" "$box/root/usr/local/bin/start-vnc-wsl.sh" || true
echo "desktop-wsl.conf commands:"; grep -E '^command=' "$box/root/etc/supervisor/wsl/desktop-wsl.conf" | cut -c1-90
echo "# Windows-style checkout (core.autocrlf=true, core.eol=crlf): the layer keeps LF; a file outside it does not."
git -c core.autocrlf=true -c core.eol=crlf checkout-index --prefix="$box/win/" -- $(git ls-files autobyteus-server-ts/docker/wsl/layer) autobyteus-server-ts/docker/wsl/check-archive.sh
for f in $(git ls-files autobyteus-server-ts/docker/wsl/layer) autobyteus-server-ts/docker/wsl/check-archive.sh; do
  printf '%s CR-lines=%s same-bytes=%s\n' "${f#autobyteus-server-ts/docker/wsl/}" "$(grep -c $'\r' "$box/win/$f" || true)" "$(cmp -s "$f" "$box/win/$f" && echo yes || echo no)"
done
