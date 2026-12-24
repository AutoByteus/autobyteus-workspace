#!/bin/bash
# CRR-002 probe: a file its owner made read-only, saved over by a computer that has not looked at it. In a test VM only.
set -u
export PATH=$HOME/n/bin:$PATH
BIN=$(cd "$1" && pwd); W=$(mktemp -d "$HOME/ro.XXXXXX"); mkdir -p "$W/disk" "$W/local" "$W/sock" "$W/mnt"; chmod 700 "$W/sock"; cd "$W" || exit 1
TOKEN=$(node -e 'process.stdout.write(require("crypto").randomBytes(16).toString("hex"))')
VOL=$("$BIN/autobyteus-file-server" check "$W/disk" | node -pe 'JSON.parse(require("fs").readFileSync(0)).volume')
mkfifo share.in door.in
"$BIN/autobyteus-file-server" share --socket "$W/sock/s.sock" < share.in > share.log 2>&1 & exec 8> share.in
echo "{\"name\":\"p\",\"folder\":\"$W/disk\",\"volume\":\"$VOL\",\"secret\":\"$TOKEN\"}" >&8
"$BIN/autobyteus-file-server" door --socket "$W/sock/d.sock" < door.in > door.log 2>&1 & exec 9> door.in; echo "{\"token\":\"$TOKEN\"}" >&9
sleep 2; PORT=$(node -pe 'JSON.parse(require("fs").readFileSync("door.log","utf8").split("\n")[0]).port')
node "$BIN/carrier-stand-in.mjs" "$W/sock/d.sock" "$W/sock/s.sock" "$(id -u)" "$(id -g)" "$TOKEN" > c.log 2>&1 &
sleep 1
sudo mount -i -t nfs -o "vers=3,proto=tcp,mountproto=tcp,addr=127.0.0.1,mountaddr=127.0.0.1,port=$PORT,mountport=$PORT,nolock,soft,timeo=600,retrans=0,actimeo=3,lookupcache=positive,noresvport,nosuid,nodev" "127.0.0.1:/$TOKEN" "$W/mnt" || exit 1
uname -sr; id -un
cases() { # <label> <folder on the disk> <folder the program uses>
  for how in shell node; do for seen in new seen; do
    f=$how-$seen; printf 'the text its owner protected\n' > "$2/$f"; chmod 444 "$2/$f"
    [ $seen = seen ] && cat "$3/$f" > /dev/null
    if [ $how = shell ]; then out=$( (printf 'short\n' > "$3/$f") 2>&1 ); rc=$?
    else out=$(node -e 'require("fs").writeFileSync(process.argv[1],"short\n")' "$3/$f" 2>&1 | grep -o 'EACCES[^,]*' | head -1); rc=${PIPESTATUS[0]}; fi
    sync; sleep 0.3
    echo "$1 | $how, $seen | said: ${out##*: } | now: $(tr '\n' '/' < "$2/$f") $(stat -c %a "$2/$f")"
  done; done
}
cases "local disk " "$W/local" "$W/local"
cases "our server " "$W/disk" "$W/mnt"
sudo umount -f -l "$W/mnt"
if command -v exportfs >/dev/null; then
  sudo mkdir -p /srv/kn /mnt/kn; sudo chown "$(id -u)" /srv/kn
  echo "/srv/kn 127.0.0.1(rw,sync,no_subtree_check,insecure)" | sudo tee /etc/exports >/dev/null
  sudo systemctl restart nfs-kernel-server; sudo exportfs -ra
  sudo mount -t nfs -o vers=3,proto=tcp,nolock,actimeo=3,lookupcache=positive 127.0.0.1:/srv/kn /mnt/kn && cases "Linux knfsd" /srv/kn /mnt/kn
  sudo umount -f -l /mnt/kn
else echo "no knfsd here"; fi
exec 8>&- 9>&-
