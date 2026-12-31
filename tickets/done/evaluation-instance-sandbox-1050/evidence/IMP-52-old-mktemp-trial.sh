#!/bin/bash
# autobyteus-1050, CR-002: the shipped mktemp stand-in in front of the mktemp of macOS 13 (compiled from Apple's
# shell_cmds-279.120.2) and of this Mac, beside the stand-in of IR-002 and each program alone. Prints where each answer
# lies (own = TMPDIR, shared = the user's temporary folder, here = the current folder), no paths.
# usage: old-mktemp-trial.sh <worktree> <compiled old mktemp>
set -u
tree=$1 old=$2
file=autobyteus-server-ts/src/evaluation-instances/macos-commands/mktemp
work=$(/usr/bin/mktemp -d /private/tmp/check-logs/1050/old-mktemp-XXXXXX)
mkdir "$work/own" "$work/here"
shared=$(/usr/bin/getconf DARWIN_USER_TEMP_DIR)

stand_in() { sed "s#/usr/bin/mktemp#$2#g" > "$work/$1"; chmod 700 "$work/$1"; }
git -C "$tree" show "af02bc57a0:$file" | stand_in before-old "$old"
stand_in now-old "$old" < "$tree/$file"
stand_in now-today /usr/bin/mktemp < "$tree/$file"

answer() {
  local out status
  out=$(cd "$work/here" && TMPDIR="$work/own" "$@" 2>"$work/err")
  status=$?
  if [ $status -ne 0 ]; then echo "exit $status ($(head -1 "$work/err" | sed 's/^[^:]*: //' | cut -c1-40))"; return; fi
  case $out in
    "$work/own"/*) echo own ;;
    "${shared%/}"/*) echo shared ;;
    /*) echo other ;;
    *) echo "here" ;;
  esac
  (cd "$work/here" && rm -rf -- $out)
}

table() {
  local title=$1; shift
  echo "== $title"
  local form
  for form in "" "-d" "-q" "-u" "--" "-t foo" "-tfoo" "-dt foo" "-d -t foo" "-t foo.XXXXXX" "here.XXXXXX" \
    "$work/own/x.XXXXXX" "-t"; do
    local line="mktemp ${form/$work\/own/\$TMPDIR}" program
    printf '%-24s' "$line"
    for program in "$@"; do printf ' | %-44s' "$(answer "$program" $form)"; done
    echo
  done
}

table "macOS 13 program: alone | behind the stand-in of IR-002 | behind this stand-in" \
  "$old" "$work/before-old" "$work/now-old"
table "this Mac ($(sw_vers -productVersion)): alone | behind this stand-in" /usr/bin/mktemp "$work/now-today"
rm -rf "$work"
