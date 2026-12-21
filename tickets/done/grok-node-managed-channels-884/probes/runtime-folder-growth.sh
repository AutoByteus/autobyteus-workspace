# 884: does Grok 2.x remove an older version's unpacked runtime (about 375 MB in ~/.grok/runtime) after an update? No account.
# docker run --rm --entrypoint bash -v <probes>:/s:ro -v <downloaded installers>:/in:ro <image> /s/runtime-folder-growth.sh
H=/tmp/home; mkdir -p $H
inst() { S=/tmp/s/$1; mkdir -p $S/.tmp; env -i HOME=$S GROK_HOME=$S/.grok TMPDIR=$S/.tmp PATH=/usr/bin:/bin bash /in/unified_install.sh $1 </dev/null >/dev/null 2>&1; echo "install $1: $?"; mkdir -p /g/$1; mv "$(readlink -f $S/.grok/bin/agent-host)" /g/$1/grok; rm -rf $S; }
inst 2.0.21 & inst 2.0.25 & wait
for v in 2.0.21 2.0.25 2.0.25; do echo "$v turns ended: $(env -i PATH=$(dirname $(command -v node)):/usr/bin:/bin HOME=$H TMPDIR=/tmp XAI_API_KEY=fake-key node /s/turn-ends-and-compaction.mjs /g/$v/grok compact-typed 2>&1 | grep -c 'turn_completed.*end_turn')"; du -sh $H/.grok/runtime/* 2>/dev/null; done
