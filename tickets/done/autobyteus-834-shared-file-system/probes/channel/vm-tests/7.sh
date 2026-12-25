. ~/p/vm-lib.sh; N=/Volumes/autobyteus-files/second; : > files.log
echo "== the storage program restarts while a file is open and a folder is being worked in"
mkdir -p $M/deep/a/b/c; echo start > $M/deep/a/b/c/open.txt; exec 7>> $M/deep/a/b/c/open.txt; cd $M/deep/a/b/c
pkill -f '[o]wn-mac'; sleep 1; (cd ~/p; bg files.log ~/p/own-mac ~/disk ~/p/s.sock); sleep 3
echo after >&7; echo "   write to the open file: exit $?"; exec 7>&-; cat open.txt; pwd; ls; cd ~
echo "== delete a folder of 3000 files while listing it"; mkdir $M/many; (cd ~/disk/many; for i in $(seq 1 3000); do : > f$i; done); sleep 4; echo "   listed: $(ls $M/many | wc -l) of 3000"; took rm -rf $M/many
echo "== rename a folder on one computer, the other goes on inside it"; mkdir -p $M/r1/x; echo hi > $M/r1/x/f; cat $N/r1/x/f; exec 8< $N/r1/x/f; mv $M/r1 $M/r2; sleep 4; cat <&8; cat $N/r2/x/f; ls $N/r1 2>&1 | head -1
echo "== links that lead outside, on the storage computer"; ln -s /etc ~/disk/w/out; ls -d $M/w/out/hosts; echo "   (the link is followed on this computer, by its own system)"
echo "== a read-only file, run a program, extended attributes, cp -Rp, Finder-like files"; echo x > $M/w/ro; chmod 444 $M/w/ro; echo y >> $M/w/ro; cp /bin/ls $M/w/ls1 && $M/w/ls1 -d / ; xattr -w user.test hello $M/w/ls1; xattr -l $M/w/ls1 | head -2; ls -a $M/w | grep '^\._' | head -3
df -h $M | tail -1; cat files.log | head
