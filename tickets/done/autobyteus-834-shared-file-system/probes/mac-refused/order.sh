. ~/n4/n4-lib.sh
t() { local a=$(now); "$@" >/dev/null 2>&1; echo "   exit $?, $(perl -e "printf '%.2f', $(now)-$a") s, mounted: $(mounted $M)  [$*]"; }
fresh() { bash ~/mc/setup-s.sh >/dev/null; ls $M >/dev/null; }
for how in "umount -f" "diskutil unmount force"; do
  echo "== $how"
  echo "healthy, before the stream ends:"; fresh; t $how $M
  echo "right after the stream ended:"; fresh; away a; t $how $M
  echo "6 s after the stream was lost:"; fresh; away a; sleep 6; t $how $M
  echo "stream frozen just now:"; fresh; freeze a; t $how $M
  echo "a program writing, healthy:"; fresh; (cd $M && exec dd if=/dev/zero of=w bs=65536 count=200000) 2>/dev/null & sleep 1; t $how $M; wait 2>/dev/null
done; clean_all
