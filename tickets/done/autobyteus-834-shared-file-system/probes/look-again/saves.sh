#!/bin/bash
# autobyteus-834 CR-001: files the connected computer has not looked at yet, saved over, appended to and opened without
# truncating, on a real mount of the built program. Run inside a test VM only (Linux or macOS); it mounts.
# usage: saves.sh <folder holding autobyteus-file-server and carrier-stand-in.mjs (probes/build-step-2)>
set -u
export PATH=$HOME/n/bin:$PATH
BIN=$(cd "$1" && pwd)
W=$(mktemp -d "$HOME/saves.XXXXXX"); mkdir -p "$W/disk" "$W/sock"; chmod 700 "$W/sock"; cd "$W" || exit 1
TOKEN=$(node -e 'process.stdout.write(require("crypto").randomBytes(16).toString("hex"))')
VOL=$("$BIN/autobyteus-file-server" check "$W/disk" | node -pe 'JSON.parse(require("fs").readFileSync(0)).volume')
mkfifo share.in door.in
"$BIN/autobyteus-file-server" share --socket "$W/sock/s.sock" < share.in > share.log 2>&1 &
SHARE=$!; exec 8> share.in
echo "{\"name\":\"p\",\"folder\":\"$W/disk\",\"volume\":\"$VOL\",\"secret\":\"$TOKEN\"}" >&8
"$BIN/autobyteus-file-server" door --socket "$W/sock/d.sock" < door.in > door.log 2>&1 &
DOOR=$!; exec 9> door.in; echo "{\"token\":\"$TOKEN\"}" >&9
sleep 2
PORT=$(node -pe 'JSON.parse(require("fs").readFileSync("door.log","utf8").split("\n")[0]).port')
node "$BIN/carrier-stand-in.mjs" "$W/sock/d.sock" "$W/sock/s.sock" "$(id -u)" "$(id -g)" "$TOKEN" > carrier.log 2>&1 &
CARRIER=$!
sleep 1
M="$W/mnt"; mkdir "$M"
if [ "$(uname)" = Darwin ]; then
  /sbin/mount_nfs -o "vers=3,tcp,port=$PORT,mountport=$PORT,noresvport,locallocks,soft,intr,timeo=100,retrans=2,actimeo=3,dumbtimer" "127.0.0.1:/$TOKEN" "$M" || exit 1
else
  sudo mount -i -t nfs -o "vers=3,proto=tcp,mountproto=tcp,addr=127.0.0.1,mountaddr=127.0.0.1,port=$PORT,mountport=$PORT,nolock,soft,timeo=600,retrans=0,actimeo=3,lookupcache=positive,noresvport,nosuid,nodev" "127.0.0.1:/$TOKEN" "$M" || exit 1
fi
uname -sr
LONG='{"name":"a long configuration","items":[1,2,3,4,5,6,7,8,9]}'
SHORT='{"name":"short"}'
FAILED=0
# expect <case> <file> <the whole content the storage disk must hold>
expect() {
  sync; sleep 0.3
  got=$(cat "$W/disk/$2")
  if [ "$got" = "$3" ]; then echo "PASS $1"; else FAILED=$((FAILED + 1)); printf 'FAIL %s\n  expected: %s\n  got:      %s\n' "$1" "$3" "$(printf '%s' "$got" | head -c 200 | tr '\n' '|')"; fi
}
# A case macOS cannot pass with any server: see below.
known_on_mac() { if [ "$(uname)" = Darwin ] && [ "$(cat "$W/disk/$2")" != "$3" ]; then echo "LIMIT $1 (the macOS client names no size)"; else expect "$@"; fi; }
# The storage computer (or another computer) writes each file: this computer has not looked at it.
there() { printf '%s\n' "$LONG" > "$W/disk/$1"; }

there a; printf '%s\n' "$SHORT" > "$M/a"; expect "saved over with a shorter text (shell)" a "$SHORT"
there b; node -e 'require("fs").writeFileSync(process.argv[1], process.argv[2] + "\n")' "$M/b" "$SHORT"; expect "saved over with a shorter text (node)" b "$SHORT"
there c; printf 'more\n' >> "$M/c"; expect "appended to (shell)" c "$(printf '%s\nmore' "$LONG")"
there d; node -e 'require("fs").appendFileSync(process.argv[1], "more\n")' "$M/d"; expect "appended to (node)" d "$(printf '%s\nmore' "$LONG")"
there e; node -e 'const fs=require("fs"); const fd=fs.openSync(process.argv[1], fs.constants.O_CREAT|fs.constants.O_WRONLY); fs.writeSync(fd, "X", 0); fs.closeSync(fd)' "$M/e"; expect "opened without truncating, first byte written" e "X${LONG:1}"
there f; touch "$M/f"; expect "touched" f "$LONG"
cat "$M/g" 2>/dev/null; there g; printf '%s\n' "$SHORT" > "$M/g"; sync; sleep 0.3; known_on_mac "saved over right after the name was looked up and not found" g "$SHORT"
cat "$M/h" 2>/dev/null; there h; printf 'more\n' >> "$M/h"; expect "appended to after the name was looked up and not found" h "$(printf '%s\nmore' "$LONG")"
# The same cases when the name was looked up and not found just before: the client may send its create without asking.
away() { cat "$M/$1" 2>/dev/null; there "$1"; }
away l; node -e 'require("fs").appendFileSync(process.argv[1], "more\n")' "$M/l"; expect "appended to after not found (node)" l "$(printf '%s\nmore' "$LONG")"
away m; node -e 'const fs=require("fs"); const fd=fs.openSync(process.argv[1], fs.constants.O_CREAT|fs.constants.O_WRONLY); fs.writeSync(fd, "X", 0); fs.closeSync(fd)' "$M/m"; expect "opened without truncating after not found" m "X${LONG:1}"
away n; touch "$M/n"; expect "touched after not found" n "$LONG"
away o; sleep 4; printf '%s\n' "$SHORT" > "$M/o"; expect "saved over 4 s after the name was looked up and not found" o "$SHORT"
printf '%s\n' "$SHORT" > "$M/i"; expect "a new file" i "$SHORT"
there j; cat "$M/j" > /dev/null; printf '%s\n' "$SHORT" > "$M/j"; expect "saved over after it was read (control)" j "$SHORT"
if [ "$(uname)" != Darwin ]; then
  printf '%s\n' "$LONG" > "$M/k"; sync; echo 2 | sudo tee /proc/sys/vm/drop_caches > /dev/null
  printf '%s\n' "$SHORT" > "$M/k"; expect "its own file saved over after its cache was dropped" k "$SHORT"
fi
# many programs at once: each round one file this computer looked for (odd rounds) or never looked at (even rounds)
cat > many.mjs <<'EOS'
import fs from 'node:fs'; import { spawn } from 'node:child_process';
const [mnt, disk] = process.argv.slice(2); let errors = 0, lost = 0, mixed = 0, kinds = {};
const long = 'x'.repeat(200) + '\n';
for (let r = 0; r < 40; r++) {
  const f = `log${r}`; if (r % 2) { try { fs.readFileSync(`${mnt}/${f}`) } catch {} }
  fs.writeFileSync(`${disk}/${f}`, long);
  const code = `try { require('fs').appendFileSync(process.argv[1], 'line' + process.argv[2] + '\\n') } catch (e) { console.log(e.code + e.errno); process.exit(1) }`;
  const out = await Promise.all([...Array(8)].map((_, i) => new Promise(ok => { const p = spawn(process.execPath, ['-e', code, `${mnt}/${f}`, String(i)]); let o = ''; p.stdout.on('data', d => o += d); p.on('close', c => ok([c, o.trim()])) })));
  for (const [c, o] of out) if (c) { errors++; kinds[o] = (kinds[o] ?? 0) + 1 }
  if (!fs.readFileSync(`${disk}/${f}`, 'utf8').startsWith(long)) lost++;
  const g = `cfg${r}`; if (r % 2) { try { fs.readFileSync(`${mnt}/${g}`) } catch {} }
  fs.writeFileSync(`${disk}/${g}`, long);
  const save = `try { require('fs').writeFileSync(process.argv[1], 'short' + process.argv[2] + '\\n') } catch (e) { console.log(e.code + e.errno); process.exit(1) }`;
  const out2 = await Promise.all([...Array(8)].map((_, i) => new Promise(ok => { const p = spawn(process.execPath, ['-e', save, `${mnt}/${g}`, String(i)]); let o = ''; p.stdout.on('data', d => o += d); p.on('close', c => ok([c, o.trim()])) })));
  for (const [c, o] of out2) if (c) { errors++; kinds['save ' + o] = (kinds['save ' + o] ?? 0) + 1 }
  await new Promise(ok => setTimeout(ok, 50));
  if (!/^short\d\n$/.test(fs.readFileSync(`${disk}/${g}`, 'utf8'))) mixed++;
}
console.log(`many at once: 640 opens, errors ${errors} ${JSON.stringify(kinds)}, first text lost ${lost} of 40, mixed ${mixed} of 40`);
EOS
node many.mjs "$M" "$W/disk"
echo "failed: $FAILED"

cd "$HOME" || exit 1
if [ "$(uname)" = Darwin ]; then /sbin/umount -f "$M"; else sudo umount -f -l "$M"; fi
exec 8>&- 9>&-; kill $SHARE $DOOR $CARRIER 2>/dev/null; wait 2>/dev/null
rm -rf "$W"
exit $((FAILED > 0))
