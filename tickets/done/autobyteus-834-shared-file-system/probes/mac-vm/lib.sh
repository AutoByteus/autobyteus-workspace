export PATH=/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin
R=/Volumes/autobyteus-files
um() { /sbin/mount_nfs -o vers=3,tcp,port=$2,mountport=$2,noresvport,nolocks,soft,intr,timeo=10,retrans=2 127.0.0.1:/ "$1"; }
bg() { nohup "$@" > ~/p/$(basename "$1")-$RANDOM.log 2>&1 & }
now() { perl -MTime::HiRes=time -e 'print time'; }
client() { local m=$1 n=$2; mkdir -p $m/projects/agent$n; cd $m/projects/agent$n || exit 1
  for i in $(seq 1 300); do echo "agent$n file $i" > f$i || echo "write-failed $i"; done
  git init -q repo && cd repo && git config user.email p@p && git config user.name p && for k in 1 2 3; do cp ../f* . ; echo $k > v; git add -A && git commit -qm c$k; done; echo "agent$n commits=$(git log --oneline | wc -l | tr -d ' ') dirty=$(git status --porcelain | wc -l | tr -d ' ') fsck-errors=$(git fsck 2>&1 | grep -c -i error)"
  dd if=/dev/urandom of=../big bs=1048576 count=60 2>/dev/null; cksum < ../big; }
