# autobyteus-834 IR-005, macOS test VM only: the built file server program (the door of SR-010) with the Mac mount
# options of the built extension, on a real mount. It follows probes/mac-cache-options/check-3.sh, which measured the
# prototype. usage: check.sh <folder> "<the extension's Mac options without port and mountport>" [part...]
# Parts, all by default: look (the mount, what is seen, big and small files, edits), git, work (AC-008), away (AC-010),
# saves (evidence 14). Run it to a file inside the VM: a run of `tart exec` that is cut off then loses no output.
#
# <folder> holds: autobyteus-file-server, n4-lib.sh, n4-work.sh, n4-away.sh, carrier-stand-in-delayed.mjs, and
# big-reads.py, seen-after.py, edit-existing.py, edit-more.py, git-after-another.py, saves.sh, agent-shapes.sh.
# ~/sr008 holds evidence 14's carrier-stand-in.mjs and many-saves.sh.
HERE=$(cd "$1" && pwd); OPTIONS=$2; shift 2; PARTS=" ${*:-look git work away saves} "
wanted() { case "$PARTS" in *" $1 "*) return 0 ;; *) return 1 ;; esac; }
mkdir -p ~/t ~/n4; cp "$HERE/n4-lib.sh" "$HERE/n4-work.sh" "$HERE/n4-away.sh" ~/n4/
. ~/n4/n4-lib.sh
cp "$HERE/autobyteus-file-server" "$PROG"; chmod 755 "$PROG"
export DELAY_MS=1
timed() { local a=$(now); bash -c "$2" >/dev/null 2>&1; echo "  $(perl -e "printf '%6.2f', $(now)-$a") s  $1"; }
open_share() { MACOPTS=$OPTIONS; clean_all; rm -rf $T/disk; start_share $T/disk --make; start_door a; link a; mount_door a $M; start_door b; link b; mount_door b $N; [ "$(mounted $M)" = 1 ] || { echo NOT MOUNTED; exit 1; }; }

cp "$HERE/carrier-stand-in-delayed.mjs" $T/carrier-stand-in.mjs
sw_vers -productVersion; $PROG version
echo "options asked for: $OPTIONS"
if wanted look || wanted git; then open_share; fi
if wanted look; then
  echo "== the mount as macOS holds it"; nfsstat -m "$M" | sed -n '/Current mount parameters/,$p' | tr -s ' \n' ' '; echo
  echo "== files already there, seen after another computer's change"; python3 "$HERE/seen-after.py" $T/disk $M
  echo "== 200 MB read, by how the program reads"; python3 "$HERE/big-reads.py" $T/disk $M
  mkdir -p $M/w; cd $M/w
  timed "200 MB written" 'dd if=/dev/zero of=big bs=1048576 count=200'; rm big
  timed "500 small files written" 'for i in $(seq 1 500); do echo "file $i" > f$i; done'
  timed "git init, add, commit of them" 'git init -q . && git add -A && git -c user.name=x -c user.email=e@e commit -qm one'
  timed "git status, at once" 'git status --porcelain'
  sleep 5; timed "git status, 5 s later" 'git status --porcelain'
  cd ~
  echo "== edits right after another computer's change"
  python3 "$HERE/edit-existing.py" $T/disk $M 15
  python3 "$HERE/edit-more.py" $T/disk $M 15
fi
if wanted git; then echo "== git commits right after another computer's commit"; python3 "$HERE/git-after-another.py" $T/disk $M 40; fi

if wanted work || wanted away; then cp ~/sr008/carrier-stand-in.mjs $T/carrier-stand-in.mjs; fi
if wanted work; then echo; echo "== ordinary work (AC-008)"; open_share; bash ~/n4/n4-work.sh 2>&1; fi
if wanted away; then echo; echo "== storage away and frozen (AC-010)"; open_share; bash ~/n4/n4-away.sh; fi
clean_all

# Evidence 14's save cases, mounted with the same options.
if wanted saves; then
  S=$(mktemp -d "$HOME/i5saves.XXXXXX")
  cp "$HERE/autobyteus-file-server" ~/sr008/carrier-stand-in.mjs "$S/"
  for s in saves agent-shapes many-saves; do
    from="$HERE/$s.sh"; [ -f "$from" ] || from=~/sr008/$s.sh
    sed "s#vers=3,tcp,port=\$PORT,mountport=\$PORT,noresvport,locallocks,soft,intr,timeo=100,retrans=2,actimeo=3,dumbtimer#$OPTIONS,port=\$PORT,mountport=\$PORT#" "$from" > "$S/$s.sh"
    echo; echo "== $s.sh (old Mac options left in it: $(grep -c 'actimeo=3,dumbtimer' "$S/$s.sh"))"
    bash "$S/$s.sh" "$S" | grep -v '^PASS'
  done
  rm -rf "$S"
fi
clean_all
echo "== check.sh done: $PARTS"
