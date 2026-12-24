set -u
export PATH=$HOME/n/bin:$PATH
W=$HOME/crr; mkdir -p $W/disk $W/sock; chmod 700 $W/sock; cd $W; chmod +x fs-linux
mount | grep -c autobyteus-files
TOKEN=crrtoken0123456789abcdef
VOL=$(./fs-linux check $W/disk | node -pe 'JSON.parse(require("fs").readFileSync(0)).volume')
echo "volume=$VOL"
rm -f share.in door.in; mkfifo share.in door.in
nohup ./fs-linux share --socket $W/sock/s.sock < share.in > share.log 2>&1 &
exec 8> share.in; echo "{\"name\":\"p\",\"folder\":\"$W/disk\",\"volume\":\"$VOL\",\"secret\":\"0123456789abcdef0123456789\"}" >&8
nohup ./fs-linux door --socket $W/sock/d.sock < door.in > door.log 2>&1 &
exec 9> door.in; echo "{\"token\":\"$TOKEN\"}" >&9
sleep 2; cat share.log door.log
PORT=$(node -pe 'JSON.parse(require("fs").readFileSync("door.log")).port')
nohup node carrier-stand-in.mjs $W/sock/d.sock $W/sock/s.sock $(id -u) $(id -g) $TOKEN > c.log 2>&1 &
sleep 1
M=/mnt/crr; sudo mkdir -p $M
sudo mount -i -t nfs -o "vers=3,proto=tcp,mountproto=tcp,addr=127.0.0.1,mountaddr=127.0.0.1,port=$PORT,mountport=$PORT,nolock,soft,timeo=600,retrans=0,actimeo=3,lookupcache=positive,noresvport,nosuid,nodev" "127.0.0.1:/$TOKEN" $M
echo "mounted: $(mount | grep -c /mnt/crr)"
long='{"name":"a long configuration","items":[1,2,3,4,5,6,7,8,9]}'
for how in shell node python; do
  # written by the storage computer (or another computer): this computer has not looked at it yet
  echo "$long" > disk/$how.json
  case $how in
    shell) echo '{"name":"short"}' > $M/$how.json;;
    node) node -e 'require("fs").writeFileSync(process.argv[1], "{\"name\":\"short\"}\n")' $M/$how.json;;
    python) python3 -c 'import sys;open(sys.argv[1],"w").write("{\"name\":\"short\"}\n")' $M/$how.json;;
  esac
  sync; echo "== $how: on the storage disk:"; cat disk/$how.json
done
echo "== control: the same, after the connected computer looked at the file"
echo "$long" > disk/seen.json; cat $M/seen.json > /dev/null; echo '{"name":"short"}' > $M/seen.json; sync; cat disk/seen.json
echo "== control: its own file, a minute later (cache dropped)"
echo "$long" > $M/own.json; sync; echo 2 | sudo tee /proc/sys/vm/drop_caches >/dev/null; echo '{"name":"short"}' > $M/own.json; sync; cat disk/own.json
sudo umount -f -l $M; exec 8>&- 9>&-; sleep 1; mount | grep -c /mnt/crr
