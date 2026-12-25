# autobyteus-834 N-6, Linux VM: runs beside n6-cut-during-copy.sh. When the file on the storage side has not grown for
# 8 s while the copy still runs, it writes down once what the kernel says: the dirty-data figures and, for every thread
# of the storage program, of the program that holds the door and of the copy, the kernel functions it is waiting in.
. ~/n4/n4-lib.sh
# The kernel stacks of one process's threads, counted: the innermost six functions of each.
waiting_in() { sudo -n sh -c "for t in /proc/$1/task/*; do sed 's/.*\] //; s/+.*//' \$t/stack 2>/dev/null | head -6 | tr '\n' ' '; echo; done" | sort | uniq -c | sort -rn; }
last=-1 same=0
for i in $(seq 1 ${WATCH:-900}); do
  sleep 1
  dd=$(pgrep -x dd | head -1); [ -n "$dd" ] || { same=0; continue; }
  s=$(stat -c %s $T/disk/w/cut 2>/dev/null || echo 0)
  [ "$s" = "$last" ] && same=$((same + 1)) || same=0
  last=$s
  [ $same -ge 8 ] && [ $s -gt 0 ] || continue  # 0: the source file is still being made
  echo "stalled: the storage file has stayed at $((s / 1048576)) MB for $same s"
  grep -E "^(MemTotal|MemAvailable|Dirty|Writeback):" /proc/meminfo
  grep -E "^(nr_dirty|nr_writeback|nr_dirty_threshold|nr_dirty_background_threshold) " /proc/vmstat
  echo "-- storage program:"; waiting_in $(cat $T/share.pid)
  echo "-- door of computer a:"; waiting_in $(cat $T/a/door.pid)
  echo "-- the copy (dd):"; waiting_in $dd
  exit 0
done
echo "no stall seen"
