# xAI's own installers in our image: plain, and into a managed version folder beside an existing Grok home. No account.
run() { local h=$1; shift; env -i HOME=$h TMPDIR=/tmp SHELL=/bin/bash PATH=$h/.local/bin:$h/.grok/bin:/usr/local/bin:/usr/bin:/bin "$@"; }
snap() { (cd $1 && find . -type f -exec sha256sum {} + | sort -k2 | sha256sum); }
case $1 in
plain) H=/tmp/p; mkdir -p $H; t=$(date +%s); run $H bash /in/install.sh </dev/null 2>&1 | tail -4; echo "exit ${PIPESTATUS[0]} $(( $(date +%s)-t ))s"
 run $H sh -c 'command -v grok; readlink -f $(command -v grok); grok --version; grok update --check --json; cat ~/.grok/config.toml'
 echo "# switch, signed out"; run $H grok update --channel unified </dev/null 2>&1 | tail -4; echo "exit ${PIPESTATUS[0]}"
 echo "# unified installer over it"; run $H bash /in/unified_install.sh </dev/null 2>&1 | tail -3; run $H sh -c 'readlink -f $(command -v grok); grok --version; grok update --check --json; cat ~/.grok/config.toml | head -4' ;;
managed) R=/tmp/root; mkdir -p $R/.grok; echo '{"marker":"sign-in"}' > $R/.grok/auth.json; echo '[ui]' > $R/.grok/config.toml; before=$(snap $R)
 inst() { local S=/tmp/store/.staging/$2; mkdir -p $S; t=$(date +%s); env -i HOME=$S/.home GROK_HOME=$S/.home/.grok GROK_BIN_DIR=$S/.home/bin TMPDIR=/tmp SHELL=/bin/sh PATH=/usr/bin:/bin bash $1 $2 </dev/null 2>&1 | tail -2; echo "exit ${PIPESTATUS[0]} $(( $(date +%s)-t ))s"; find $S/.home \( -type l -printf '%P -> %l\n' \) -o \( -type f -size +20M -printf '%P %s\n' \) | grep -v runtime/ ; du -sh $S; }
 inst /in/install.sh 1.0.112; inst /in/install.sh 1.0.116; inst /in/unified_install.sh 2.0.25
 echo "user's Grok home untouched: $([ "$before" = "$(snap $R)" ] && echo yes || echo NO)"
 for v in 1.0.112 1.0.116 2.0.25; do d=/tmp/store/$v; mkdir -p $d; b=$(find /tmp/store/.staging/$v/.home/.grok/downloads -type f -size +20M | head -1); cp $b $d/grok; echo "$v single file: $(run /tmp/clean GROK_DISABLE_AUTOUPDATER=1 $d/grok --version) $(du -h $d/grok | cut -f1)"; done ;;
esac
