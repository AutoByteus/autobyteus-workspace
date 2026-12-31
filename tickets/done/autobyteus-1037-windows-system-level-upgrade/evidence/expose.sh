set -e
p=/mnt/wsl/abt-1037-old; mkdir -p $p; mountpoint -q $p || mount --bind / $p; mount -o remount,bind,ro $p
grep abt-1037 /proc/self/mountinfo; touch $p/x 2>&1 || echo "read only: ok"
