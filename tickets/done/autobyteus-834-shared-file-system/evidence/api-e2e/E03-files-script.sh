#!/bin/bash
# The same work on a local disk and in the shared folder; the two listings (type, mode, link target, content) must match.
set -u
kernel=$(uname -r); node=$(hostname)
work() {
  cd "$1" || exit 1
  git init -q repo && cd repo && git config user.email e@e && git config user.name e
  printf 'one\n' > a.txt && git add -A && git commit -qm one && printf 'two\n' >> a.txt && git status --porcelain && git commit -qam two && git mv a.txt b.txt && git commit -qm moved && git checkout -q -b side && printf 's\n' > s.txt && git add -A && git commit -qm side && git checkout -q - && git merge -q --no-ff side -m merged && git log --format=%s | tr '\n' ' ' && echo && git fsck 2>&1 | grep -ci error
  cd ..
  mkdir many && for i in $(seq 1 500); do printf 'file %s\n' $i > many/f$i; done; ls many | wc -l | tr -d ' '
  mv many/f1 many/renamed && mkdir d1 && mv many/f2 d1/ && mv d1 d2
  printf '#!/bin/sh\necho ran\n' > run.sh && chmod +x run.sh && ./run.sh && chmod 600 many/f3 && stat -c '%a' many/f3 run.sh | tr '\n' ' ' && echo
  ln -s many/f4 soft && cat soft && ln many/f5 hard && printf 'more\n' >> hard && cat many/f5 && stat -c '%h' many/f5
  printf 'kept\n' > ro && chmod 444 ro && { sh -c 'echo over > ro' 2>/dev/null && echo "saved over read-only" || echo "save refused"; }; cat ro
  truncate -s 3 many/f6 && cat many/f6; echo
  rm -r d2 && rmdir d2 2>/dev/null; rm many/f7 && echo removed
}
manifest() { (cd "$1" && find . -path ./repo/.git -prune -o -printf '%p %y %m %l\n' | sort && find . -path ./repo/.git -prune -o -type f -print0 | sort -z | xargs -0 sha256sum); }
L=$(mktemp -d); S=/Volumes/autobyteus-files/projects/e03-$node; mkdir $S
work $L > /tmp/e03-local.out 2>&1
work $S > /tmp/e03-share.out 2>&1
sleep 4
echo "$node kernel $kernel"
echo "output local vs share: $(diff /tmp/e03-local.out /tmp/e03-share.out >/dev/null && echo same || echo DIFFERENT)"
cat /tmp/e03-share.out
diff <(manifest $L) <(manifest $S) > /tmp/e03.diff && echo "tree and contents: same ($(manifest $S | wc -l | tr -d ' ') lines)" || { echo "tree and contents: DIFFERENT"; head -20 /tmp/e03.diff; }
# A 200 MB file and 500 small files, timed (QR-002), with checksums read back.
dd if=/dev/urandom of=$L/big bs=1M count=200 status=none
t=$(date +%s.%N); cp $L/big $S/big && sync $S/big; echo "200 MB written in $(echo "$(date +%s.%N) - $t" | bc | cut -c1-5) s"
mkdir $L/small && for i in $(seq 1 500); do head -c 4096 /dev/urandom > $L/small/s$i; done
t=$(date +%s.%N); cp -r $L/small $S/small && sync -f $S; echo "500 small files written in $(echo "$(date +%s.%N) - $t" | bc | cut -c1-5) s"
echo "200 MB checksum: $(cmp $L/big $S/big && echo same || echo DIFFERENT); 500 files: $(diff -r $L/small $S/small >/dev/null && echo same || echo DIFFERENT)"
rm -rf $L $S/big
