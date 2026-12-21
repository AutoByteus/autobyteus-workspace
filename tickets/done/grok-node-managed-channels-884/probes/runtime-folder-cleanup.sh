# 884: has Grok 2.x its own way to remove older unpacked runtimes? Its commands, and text in the program. No account.
S=/tmp/s; mkdir -p $S/.tmp; env -i HOME=$S GROK_HOME=$S/.grok TMPDIR=$S/.tmp PATH=/usr/bin:/bin bash /in/unified_install.sh 2.0.25 </dev/null >/dev/null 2>&1; g=$(readlink -f $S/.grok/bin/agent-host)
run() { env -i HOME=/tmp/h PATH=/usr/bin:/bin GROK_DISABLE_AUTOUPDATER=1 timeout 15 $g "$@" </dev/null 2>&1 | head -${N:-40}; }
echo "## agent-host --help"; run agent-host --help; echo "## agent-host unpack --help"; run agent-host unpack --help; echo "## du/clean words in help"; N=200 run --help | grep -iE 'clean|prune|gc|cache|runtime'
echo "## program text"; LC_ALL=C grep -aoE '[ -~]{0,90}(runtime dir|old runtime|stale runtime|prune[ds]? runtime|unused runtime|/runtime/)[ -~]{0,120}' $g | sort -u | head -25
echo "## environment names"; LC_ALL=C grep -aoE '(GROK|AGENT_HOST)_[A-Z_]*(RUNTIME|KEEP|PRUNE|UNPACK|CACHE)[A-Z_]*' $g | sort -u | head -20
ls -la $S/.grok/runtime $S/.grok/runtime/* | head -20
