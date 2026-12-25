. ~/p/vm-lib.sh; door
work() { mkdir -p $1 && cd $1 || return 1
 echo " 500 small files:"; took bash -c 'for i in $(seq 1 500); do echo "file $i" > f$i; done'
 echo " git init, add, commit:"; took bash -c 'git init -q . && git config user.email p@p && git config user.name p && git add -A && git commit -qm one'
 echo " git status:"; took git status --porcelain
 echo " big file, 200 MB, written with sync:"; took bash -c 'dd if=/dev/urandom of=big bs=1048576 count=200 2>/dev/null && sync big 2>/dev/null; cksum < big > sum'
 echo " read back:"; took bash -c 'cksum < big | diff - sum && echo same'
 echo " rename folder, delete all:"; took bash -c 'mkdir d && cp f1* d && mv d e && rm -rf e && ls | wc -l'
 git fsck 2>&1 | grep -ci error; cd ~; }
echo "== local disk"; work ~/local; echo "== shared folder"; work $M/w
echo "== sqlite"; sqlite3 $M/w/t.db "pragma journal_mode=wal; create table t(a); insert into t values(1),(2); select count(*) from t;"
echo "== handle visible?"; nfsstat -m $M | head -20
