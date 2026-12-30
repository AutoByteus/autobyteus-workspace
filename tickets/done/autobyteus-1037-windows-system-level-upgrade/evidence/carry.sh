set -euo pipefail
o=/mnt/wsl/abt-1037-old
grep abt-1037 /proc/self/mountinfo || { echo "NOT VISIBLE"; exit 1; }
cat $o/opt/autobyteus/system-level /opt/autobyteus/system-level
cmp $o/etc/machine-id /etc/machine-id && echo "same machine-id"
list() { (cd "$1/home" && find . -xdev -path ./autobyteus/server-packages/\* -prune -o -printf '%P\t%y\t%m\t%U:%G\t%s\t%T@\t%l\n' | awk -F'\t' '$2!="s"' | awk -F'\t' 'BEGIN{OFS="\t"}{if($2=="d")$5="";print}' | LC_ALL=C sort | sha256sum); }
s=$(date +%s.%N)
rm -rf /home/vncuser /home/autobyteus/data /home/autobyteus/workspace
cp -a $o/home/vncuser /home/
for x in $(ls -A $o/home/autobyteus); do [ $x = server-packages ] || cp -a $o/home/autobyteus/$x /home/autobyteus/; done
sync; e=$(date +%s.%N); echo "copy seconds: $(echo "$e - $s" | bc 2>/dev/null || awk "BEGIN{print $e-$s}")"
s=$(date +%s); a=$(list $o); b=$(list ""); echo "$a"; echo "$b"; [ "$a" = "$b" ] && echo "LISTS EQUAL"; echo "list seconds: $(($(date +%s)-s))"
du -sh /home; du -h /home/autobyteus/data/vm-disk.raw; stat -c '%h %n' /home/autobyteus/data/big.bin
