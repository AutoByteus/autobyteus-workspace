# autobyteus-834 N-4: ordinary file work (AC-008), on the local disk and then through the door. Run after `up`.
. ~/n4/n4-lib.sh
work() {
  rm -rf "$1" 2>/dev/null; mkdir -p "$1" && cd "$1" || return 1
  echo " 500 small files:"; took bash -c 'for i in $(seq 1 500); do echo "file $i" > f$i; done'
  echo " git init, add, commit:"; took bash -c 'git init -q . && git config user.email p@p && git config user.name p && git add -A && git commit -qm one'
  echo " git status (lines):"; took bash -c 'git status --porcelain | wc -l'
  echo " big file, 200 MB, written and synced:"; took bash -c 'dd if=/dev/urandom of=big bs=1048576 count=200 2>/dev/null && cksum < big > ../sum'
  echo " read back:"; took bash -c 'cksum < big | diff - ../sum && echo same'
  echo " rename folder, delete all:"; took bash -c 'mkdir d && cp f1* d && mv d e && rm -rf e && ls | wc -l'
  echo " git fsck errors: $(git fsck 2>&1 | grep -ci error)"
  echo " executable bit, hard and symbolic link:"
  printf '#!/bin/sh\necho ran\n' > run.sh; chmod +x run.sh; ./run.sh; ln run.sh hard; ln -s run.sh soft; ./soft; ls -l run.sh hard soft | awk '{print "   " $1, $2, $NF}'
  echo " read-only file: write refused to others only by mode:"; echo x > ro; chmod 444 ro; (echo y >> ro) 2>/dev/null; echo "   append exit $?, content $(tr '\n' ' ' < ro)"
  echo " save by replacing, 20 times:"; for i in $(seq 1 20); do echo "v$i" > t.tmp && mv t.tmp doc.txt && [ "$(cat doc.txt)" = "v$i" ] || echo "WRONG at $i"; done; echo "   $(cat doc.txt)"
  cd ~
}
echo "== local disk ($OS)"; work $T/local
echo "== through the door"; work $M/w
echo "== the same bytes on the storage computer"; cmp $T/disk/w/big <(cat $M/w/big) && echo same; ls $T/disk/w | wc -l
echo "== second mount without the token, and with the used one"
if [ "$OS" = Darwin ]; then mkdir -p $T/m2; else sudo -n mkdir -p /tmp/n4-m2; fi
M2=$([ "$OS" = Darwin ] && echo $T/m2 || echo /tmp/n4-m2)
took mount_door a $M2 00000000000000000000000000000000; took mount_door a $M2; echo "   mounted there: $(mounted $M2)"
echo "== still working: $(cat $M/w/doc.txt)"
