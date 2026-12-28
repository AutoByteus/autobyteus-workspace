. ~/p/vm-lib.sh; at() { hdiutil attach ~/x.dmg | grep -o '/dev/disk[0-9]*' | head -1; }
hdiutil detach /Volumes/DISKX -force >/dev/null 2>&1; D=$(at); X=/Volumes/DISKX; rm -rf $X/Projects/g
start() { bg files.log ~/p/own-mac $X/Projects ~/p/s.sock names; sleep 0.5; }
: > files.log; start; storage; client; mount_mac; ls -l $M
echo "== work on exFAT"; mkdir $M/g; cd $M/g; took bash -c 'for i in $(seq 1 100); do echo "f $i" > f$i; done; git init -q . && git config user.email p@p && git config user.name p && git add -A && git commit -qm one; echo more >> f1; git commit -qam two; git status --porcelain | wc -l; git log --oneline | wc -l; git fsck 2>&1 | grep -ci error'; ln -s f1 l 2>&1 | head -1; 
echo "== save by replacing (what editors do), 20 times"; for i in $(seq 1 20); do echo "v$i" > t.tmp && mv t.tmp doc.txt && [ "$(cat doc.txt)" = "v$i" ] || echo "WRONG at $i"; done; cat doc.txt
cd ~; exec 7>> $M/one/two/c; echo "== disk pulled while in use"; hdiutil detach $D -force >/dev/null; took ls $M; took bash -c "echo x > $M/new"; ls -la /Volumes | grep DISKX
D=$(at); sleep 1.2; echo "== disk back, same program, same mount"; took cat $M/one/two/c; echo "open file still writable:"; echo again >&7; echo "exit $?"; exec 7>&-; cat $M/one/two/c
pkill -f '[o]wn-mac'; sleep .3; cd ~/p; start; sleep 1.5; echo "== program started again"; took cat $M/one/two/c; (cd $M/g && git status --porcelain | wc -l)
/sbin/umount -f $M; pkill -f '[o]wn-mac'; hdiutil detach $D -force >/dev/null; cat files.log
echo "== APFS again"; files mac; client; mount_mac; rm -rf $M/w9
work() { mkdir -p $1 && cd $1 || return 1
 echo " 500 small files:"; took bash -c 'for i in $(seq 1 500); do echo "file $i" > f$i; done'
 echo " git init, add, commit:"; took bash -c 'git init -q . && git config user.email p@p && git config user.name p && git add -A && git commit -qm one'
 echo " git status:"; took git status --porcelain
 echo " big file, 200 MB, written with sync:"; took bash -c 'dd if=/dev/urandom of=big bs=1048576 count=200 2>/dev/null && sync big 2>/dev/null; cksum < big > sum'
 echo " read back:"; took bash -c 'cksum < big | diff - sum && echo same'
 echo " rename folder, delete all:"; took bash -c 'mkdir d && cp f1* d && mv d e && rm -rf e && ls | wc -l'
 git fsck 2>&1 | grep -ci error; cd ~; }
work $M/w9
