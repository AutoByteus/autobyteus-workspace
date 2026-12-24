#!/bin/bash
# ARCH-REV-006 probe: programs that work IN a subfolder of the share, with relative names. Each action runs on a local folder and
# on the mount; result and exit code must be the same. Set-up as in probes/look-again/saves.sh, X834=<mode> as there. Run inside a test VM only (Linux or macOS); it mounts.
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
LONG=$(printf 'the first text of another computer %.0s' 1 2 3 4 5)
FAILED=0
mkdir -p "$W/disk/ws/src/deep" "$W/local/ws/src/deep"
sleep 4
# act <label> <look|nolook> <wait> <command using the file f>
n=0
act() { n=$((n+1)); f="f$n.txt"; export f
  printf '%s\n' "$LONG" > "$W/local/ws/src/deep/$f"
  a=$(cd "$W/local/ws/src/deep" && bash -c "$4" 2>&1); ra=$?
  b=$(cd "$M/ws/src/deep" && if [ "$2" = look ]; then test -e "$f"; cat "$f" 2>/dev/null; fi; printf '%s\n' "$LONG" > "$W/disk/ws/src/deep/$f"; sleep "$3"; bash -c "$4" 2>&1); rb=$?
  sync; sleep 0.2
  if [ $ra = $rb ] && cmp -s "$W/local/ws/src/deep/$f" "$W/disk/ws/src/deep/$f"; then echo "PASS $1 ($2, $3 s)"; else FAILED=$((FAILED+1)); echo "FAIL $1 ($2, $3 s) exit $ra/$rb: $(printf '%s' "$b" | tr '\n' ' ' | tail -c 120) | $(head -c 60 "$W/disk/ws/src/deep/$f" | tr '\n' '/')"; fi; }
for look in look nolook; do for w in 0 5; do
  [ $look = nolook ] && [ $w = 5 ] && continue
  act "shell >"            $look $w 'printf "short\n" > $f'
  act "shell >>"           $look $w 'printf "more\n" >> $f'
  act "node writeFile"     $look $w 'node -e "require(\"fs\").writeFileSync(process.env.f,\"short\")"'
  act "python w"           $look $w 'python3 -c "import os;open(os.environ[\"f\"],\"w\").write(\"short\")"'
  act "python a"           $look $w 'python3 -c "import os;open(os.environ[\"f\"],\"a\").write(\"more\")"'
  act "O_RDWR|O_CREAT, then ftruncate" $look $w 'python3 -c "import os;d=os.open(os.environ[\"f\"],os.O_RDWR|os.O_CREAT);os.ftruncate(d,0);os.write(d,b\"short\")"'
  act "O_RDWR|O_CREAT, read, add" $look $w 'python3 -c "import os;d=os.open(os.environ[\"f\"],os.O_RDWR|os.O_CREAT);x=os.read(d,999);os.write(d,str(len(x)).encode())"'
  act "O_EXCL is refused"  $look $w 'python3 -c "
import os
try: os.open(os.environ[\"f\"],os.O_WRONLY|os.O_CREAT|os.O_EXCL)
except FileExistsError: print(1)
"'
  act "cp over it"         $look $w 'echo short > .t$f; cp .t$f $f; rm .t$f'
  act "tee"                $look $w 'echo short | tee $f > /dev/null'
  act "dd notrunc"         $look $w 'printf XY | dd of=$f conv=notrunc 2>/dev/null'
  act "temp file and rename" $look $w 'echo short > .t$f; mv -f .t$f $f'
  act "read-only, saved over" $look $w 'chmod 444 $f; (echo short > $f) 2>/dev/null; r=$?; chmod 644 $f; exit $r'
done; done
# One process that stays in the folder: looks, waits for the other computer, saves.
for mode in w a; do f=stay-$mode; ( cd "$M/ws/src/deep" && python3 - "$mode" "$f" "$W/disk/ws/src/deep/$f" <<'EOP'
import os,sys,time
mode,f,there=sys.argv[1:]
assert not os.path.exists(f)
open(there,'w').write('L'*300); time.sleep(1)
with open(f,mode) as h: h.write('short')
EOP
  ); sync; sleep 0.2; s=$(wc -c < "$W/disk/ws/src/deep/$f" | tr -d ' '); [ $mode = w ] && want=5 || want=305; if [ "$s" = $want ]; then echo "PASS a process that stays in the folder, $mode"; else FAILED=$((FAILED+1)); echo "FAIL a process that stays in the folder, $mode: $s bytes, wanted $want"; fi; done
# The mark: the same name again within 10 s, after the other computer deleted the file and made a new one.
( cd "$M/ws/src/deep"; d="$W/disk/ws/src/deep"; cat again 2>/dev/null; printf '%s\n' "$LONG" > $d/again; echo first > again; sync; rm $d/again; sleep 4; cat again 2>/dev/null; printf '%s\n' "$LONG" > $d/again; echo second > again; sync; sleep 0.2; echo "NOTE deleted, made again and saved over within 10 s: $(head -c 40 $d/again | tr '\n' '/')" )
echo "failed: $FAILED"
cd "$HOME" || exit 1
if [ "$(uname)" = Darwin ]; then /sbin/umount -f "$M"; else sudo umount -f -l "$M"; fi
exec 8>&- 9>&-; kill $SHARE $DOOR $CARRIER 2>/dev/null; wait 2>/dev/null
rm -rf "$W"
exit $((FAILED > 0))
