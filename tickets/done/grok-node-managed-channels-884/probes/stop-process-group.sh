# 884: stopping a script install with hanging downloads: a signal to its process group ends bash and every curl. No account.
# docker run --rm --entrypoint bash -v <probes>:/s:ro -v <downloaded installers>:/in:ro <image> /s/stop-process-group.sh
mkdir -p /tmp/f; printf '#!/bin/sh\ncase "$*" in *" -r "*) sleep 60;; *) exec /usr/bin/curl "$@";; esac\n' > /tmp/f/curl; chmod +x /tmp/f/curl
for s in install.sh:1.0.116 unified_install.sh:2.0.25; do S=/tmp/s-${s#*:}; mkdir -p $S/.tmp; env -i HOME=$S GROK_HOME=$S/.grok GROK_BIN_DIR=$S/.grok/bin TMPDIR=$S/.tmp PATH=/tmp/f:$S/.grok/bin:/usr/bin:/bin setsid bash /in/${s%:*} ${s#*:} </dev/null >/dev/null 2>&1 & p=$!; sleep 5; echo "$s before: $(pgrep -g $p | wc -l)"; kill -TERM -- -$p; sleep 1; echo "after TERM: $(pgrep -g $p | wc -l)"; done
