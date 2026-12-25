. ~/p/vm-lib.sh; H="sudo -n /usr/local/lib/autobyteus-files/helper"; $H unmount projects; pkill -f node.mjs; pkill -f own-linux; rm -rf ~/local ~/disk
files linux; storage; client; $H mount projects $DOOR $TOKEN; mount | grep -c autobyteus-files
echo "== normal: unmount while a program works inside"; (cd $M; sleep 5) & sleep 0.5; took $H unmount projects; ls -la /Volumes/autobyteus-files | sed 1,3d
client; $H mount projects $DOOR $TOKEN
work() { mkdir -p $1 && cd $1 || return 1
 echo " 500 small files:"; took bash -c 'for i in $(seq 1 500); do echo "file $i" > f$i; done'
 echo " git init, add, commit:"; took bash -c 'git init -q . && git config user.email p@p && git config user.name p && git add -A && git commit -qm one'
 echo " git status:"; took git status --porcelain
 echo " big file, 200 MB, written with sync:"; took bash -c 'dd if=/dev/urandom of=big bs=1048576 count=200 2>/dev/null && sync big 2>/dev/null; cksum < big > sum'
 echo " read back:"; took bash -c 'cksum < big | diff - sum && echo same'
 echo " rename folder, delete all:"; took bash -c 'mkdir d && cp f1* d && mv d e && rm -rf e && ls | wc -l'
 git fsck 2>&1 | grep -ci error; cd ~; }
echo "== local disk"; work ~/local; echo "== shared folder"; work $M/w
