#!/bin/bash
# Pair each commit of an old branch head with the commit of the same position on the new head, and check that both
# have the same tree (the evidence recorded on the old commit then holds for the new one).
# usage: commit_map.sh <repo> <base> <old head> <new head>
repo="$1"; base="$2"; old="$3"; new="$4"
cd "$repo" || exit 2
git rev-list --reverse "$base..$old" > /tmp/ab839-old.txt
git rev-list --reverse "$base..$new" > /tmp/ab839-new.txt
bad=0
echo "# $(basename "$repo"): old commit -> new commit, same tree?"
while read -r o && read -r n <&3; do
  to=$(git rev-parse "$o^{tree}"); tn=$(git rev-parse "$n^{tree}")
  if [ "$to" = "$tn" ]; then same=yes; else same=NO; bad=1; fi
  echo "$(git rev-parse --short "$o") -> $(git rev-parse --short "$n")  tree same: $same  $(git log -1 --format=%s "$n")"
done < /tmp/ab839-old.txt 3< /tmp/ab839-new.txt
echo "counts: old $(wc -l < /tmp/ab839-old.txt | tr -d ' '), new $(wc -l < /tmp/ab839-new.txt | tr -d ' ')"
rm -f /tmp/ab839-old.txt /tmp/ab839-new.txt
exit $bad
