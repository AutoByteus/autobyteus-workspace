. ~/p/vm-lib.sh; N=/Volumes/autobyteus-files/second; /sbin/umount -f $M; /sbin/umount -f $N; pkill -f node.mjs; pkill -f '[o]wn-mac'
hdiutil create -size 600m -fs ExFAT -volname DISKX ~/x.dmg >/dev/null; at() { hdiutil attach ~/x.dmg | grep -o '/dev/disk[0-9]*' | head -1; }
D=$(at); X=/Volumes/DISKX; mkdir -p $X/Projects/one/two; echo a > $X/Projects/a; echo b > $X/Projects/one/b; echo c > $X/Projects/one/two/c
ids() { (cd $X/Projects; stat -f '%i %B %N' . a one one/b one/two one/two/c | sort -k3); }
echo "== inode numbers before and after taking the disk out and in"; ids > ~/i1; hdiutil detach $D -force >/dev/null; D=$(at); ids > ~/i2; diff ~/i1 ~/i2 && echo same
mv $X/Projects/one/b $X/Projects/one/b2; echo longer text to move the file >> $X/Projects/a; hdiutil detach $D -force >/dev/null; D=$(at); ids > ~/i3 2>/dev/null; echo "after a rename and a change:"; diff ~/i1 ~/i3
start() { bg files.log ~/p/own-mac $X/Projects ~/p/s.sock; sleep 0.5; }
cd ~/p; : > files.log; start; storage; client; mount_mac; ls -l $M
echo "== work on exFAT"; mkdir $M/g; cd $M/g; took bash -c 'for i in $(seq 1 100); do echo "f $i" > f$i; done; git init -q . && git config user.email p@p && git config user.name p && git add -A && git commit -qm one; git status --porcelain | wc -l; git fsck 2>&1 | grep -ci error'; ln -s f1 l 2>&1 | head -1; chmod 755 f1; echo "chmod: $?"
cd ~; echo "== disk pulled while in use"; hdiutil detach $D -force >/dev/null; took ls $M; took bash -c "echo x > $M/new"; ls -la /Volumes | grep DISKX
D=$(at); echo "== disk back, same program"; took ls $M; pkill -f '[o]wn-mac'; sleep .3; cd ~/p; start; sleep 1.5; echo "== program started again"; took cat $M/one/b2; hdiutil detach $D -force >/dev/null; cat files.log
