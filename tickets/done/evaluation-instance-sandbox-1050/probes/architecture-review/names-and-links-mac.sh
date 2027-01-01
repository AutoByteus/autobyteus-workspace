#!/bin/bash
# ARCH-REV-001, AR-002 to AR-004: the planned Mac folders rule on an invented home. usage: bash names-and-links-mac.sh </dev/null
D=$(mktemp -d /private/tmp/ar1050.XXXX); H=$D/home; HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p $H/dotfiles $H/tools/v2/bin $H/pkgs/real/agents $H/apps/codex
printf '[user]\n\tname=x\n' > $H/dotfiles/gitconfig; ln -s $H/dotfiles/gitconfig $H/.gitconfig
for f in tools/v2/bin/mytool apps/codex/codex; do printf '#!/bin/sh\necho works\n' > $H/$f; chmod +x $H/$f; done
ln -s v2 $H/tools/current; ln -s real $H/pkgs/link
{ cat "$HERE/../macos/profile.sb"; echo "(deny file-read* file-write*"; for e in $H/*; do echo "(subpath \"$e\")"; done; echo '(regex #"^/private/tmp/ei_[0-9a-f]"))'
  echo "(allow file-read-metadata (literal \"$H/tools\") (literal \"$H/pkgs\"))"
  echo "(allow file-read* file-write* (subpath \"$H/tools/v2\") (subpath \"$H/pkgs/real\"))"; } > $D/planned.sb
{ cat $D/planned.sb; echo "(allow file-read-metadata (literal \"$H/dotfiles\") (literal \"$H/apps\"))"
  echo "(allow file-read* file-write* (subpath \"$H/dotfiles/gitconfig\") (literal \"$H/tools/current\") (literal \"$H/pkgs/link\") (subpath \"$H/apps/codex\"))"; } > $D/corrected.sb
cat > $D/try.sh <<X
export HOME=$H CODEX_APP_SERVER_COMMAND=$H/apps/codex/codex
echo "git, ~/.gitconfig is a link into ~/dotfiles:  \$(git config --global user.name 2>&1; git init -q $D/r 2>&1 | tail -1; rm -rf $D/r)"
echo "tool on PATH through a link:                  \$(PATH=$H/tools/current/bin:\$PATH; mytool 2>&1)"
echo "package given through a link:                 \$(node -e 'console.log(require("fs").readdirSync("$H/pkgs/link").join())' 2>&1 | grep -E '^agents|^Error')"
echo "program named by CODEX_APP_SERVER_COMMAND:    \$(\$CODEX_APP_SERVER_COMMAND 2>&1)"
echo "own temporary folder of an instance started in this one: \$(mkdir /private/tmp/ei_00000000ff 2>&1 && echo made && rmdir /private/tmp/ei_00000000ff)"
X
for p in planned corrected; do echo "=== $p"; sandbox-exec -f $D/$p.sb bash $D/try.sh; done
rm -rf $D
