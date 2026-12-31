#!/bin/bash
# The folders rule on an invented home, on the Mac or in our Linux image. usage: bash try-folders.sh </dev/null
HERE=$(cd "$(dirname "$0")" && pwd); T=/tmp; [ "$(uname)" = Darwin ] && T=/private/tmp
D=$(mktemp -d ${1:-/var/tmp}/rule1050.XXXX); D=$(cd "$D" && pwd -P); H=$D/home; I=$D/t/autobyteus-evaluation-n-ei_00000000aa; OTHER=$D/t/autobyteus-evaluation-n-ei_00000000bb
mkdir -p $H/dotfiles/nvim $H/tools/v2/bin $H/pkgs/real/agents $H/apps/codex $H/projects/shop $H/certs $H/bin $H/.config $H/.autobyteus/db $I/tmp $OTHER; chmod 1777 $I/tmp
printf '[user]\n\tname=x\n' > $H/dotfiles/gitconfig; ln -s dotfiles/gitconfig $H/.gitconfig; echo set > $H/dotfiles/nvim/init; ln -s ../dotfiles/nvim $H/.config/nvim
echo private > $H/dotfiles/private; echo cert > $H/certs/company.pem; echo key > $H/certs/key; echo data > $H/.autobyteus/db/production.db; echo s > $OTHER/s; echo shop > $H/projects/shop/f; echo loose > $H/loose.txt
for f in tools/v2/bin/mytool apps/codex/codex bin/homebin; do printf '#!/bin/sh\necho works\n' > $H/$f; chmod +x $H/$f; done
ln -s v2 $H/tools/current; ln -s real $H/pkgs/link
cat > $I/try.sh <<X
say() { printf '%-48s' "\$1"; shift; "\$@" 2>&1 | tail -1 | tail -c 60; }
say "git with a linked ~/.gitconfig: x" git config --global user.name
say "linked folder below ~/.config: set" cat $H/.config/nvim/init
say "tool on PATH through a link: works" mytool
say "tool in ~/bin: works" homebin
say "package through a link: agents" ls $H/pkgs/link
say "package's link, written through:" sh -c 'echo x > $H/pkgs/link/agents/w && echo written'
say "program named by a setting: works" $H/apps/codex/codex
say "file named by a setting: cert" cat $H/certs/company.pem
echo "--- closed:"
for p in $H/dotfiles/private $H/certs/key $H/.autobyteus/db/production.db $H/projects/shop/f $H/loose.txt $OTHER/s; do say "\${p#$D}" sh -c "cat \$p; echo [end]"; cat \$p >/dev/null 2>&1 && [ -s \$p ] && echo "  OPEN!"; done
X
HOME=$H PATH=$H/tools/current/bin:$H/bin:$PATH CODEX_APP_SERVER_COMMAND=$H/apps/codex/codex NODE_EXTRA_CA_CERTS=$H/certs/company.pem DB_FILE=$H/.autobyteus/db/production.db \
  node "$HERE/sandbox-folders.mjs" run $I $H $H/pkgs/link -- bash $I/try.sh 2>&1 | grep -v "Warning: Ignoring extra certs"
if [ "$(uname)" = Darwin ]; then
  echo "=== an instance started from inside an instance (its folders lie in the first one's temporary folder)"
  A=/private/tmp/ei_00000000aa; B=$A/autobyteus-evaluation-n-ei_00000000cc; mkdir -p $A $B; echo a > $A/s; cp $I/try.sh $B/try.sh
  echo "say 'the first one, closed to the second' sh -c 'cat $A/s; echo [end]'; say 'own folder' sh -c 'echo x > $B/own && echo written'; say 'ps shows the first one: 0' sh -c \"$HERE/macos/commands/ps -axo command= | grep 'mjs run $I' | grep -vc grep\"" >> $B/try.sh
  # the outer sandbox as in "run", with its own temporary folder open
  HOME=$H PATH=$H/tools/current/bin:$H/bin:$PATH CODEX_APP_SERVER_COMMAND=$H/apps/codex/codex NODE_EXTRA_CA_CERTS=$H/certs/company.pem OWN_TEMPORARY=$A \
    node "$HERE/sandbox-folders.mjs" run $I $H $H/pkgs/link -- node "$HERE/sandbox-folders.mjs" run $B $H $H/pkgs/link -- bash $B/try.sh 2>&1 | grep -v "Warning: Ignoring extra certs"
  rm -rf $A
fi
rm -rf "$D"
