# 884: which channel a copy names in `grok --version`, for both of xAI installers run in their own home, and what they write outside it. No account.
# docker run --rm --entrypoint bash -v <probes>:/s:ro -v <downloaded installers>:/in:ro <image> /s/version-names-channel.sh
inst() { S=/tmp/s/$1; mkdir -p $S/.tmp; env -i HOME=$S GROK_HOME=$S/.grok GROK_BIN_DIR=$S/.grok/bin GROK_DEPLOYMENT_KEY= GROK_CHANNEL=stable TMPDIR=$S/.tmp PATH=$S/.grok/bin:/usr/local/bin:/usr/bin:/bin bash $2 $3 </dev/null >/tmp/o-$1 2>&1; echo "$1 $3 exit $?; $(ls /usr/local/bin | grep -cE '^(grok|gork|agent)$') links outside"; env -i HOME=/tmp/h-$1 PATH=/usr/bin:/bin GROK_DISABLE_AUTOUPDATER=1 "$(readlink -f $S/.grok/bin/$4)" --version; }
inst stable /in/install.sh 1.0.116 grok & inst unified /in/unified_install.sh 2.0.25 agent-host & wait
echo "image: $(/usr/bin/grok --version)"
