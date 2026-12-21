# 884: xAI's 2.x script run the way the node and the image would: own home, own TMPDIR, exact version. What it leaves, and whether anything keeps running. No account.
# docker run --rm [--platform linux/amd64] --entrypoint bash -v <probes>:/s:ro -v <downloaded installers>:/in:ro <image> /s/latest-in-image.sh
S=/data/.staging/grok-x; mkdir -p $S/.tmp; uname -m; ls -A /tmp > /tmp/.b; t=$(date +%s)
env -i HOME=$S GROK_HOME=$S/.grok GROK_CHANNEL=stable TMPDIR=$S/.tmp PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin bash /in/unified_install.sh 2.0.25 </dev/null 2>&1 | tail -1; echo "exit ${PIPESTATUS[0]} $(( $(date +%s)-t ))s, $(du -sh $S | cut -f1) in staging"
readlink $S/.grok/bin/agent-host; mkdir -p /data/grok/2.0.25; mv "$(readlink -f $S/.grok/bin/agent-host)" /data/grok/2.0.25/grok; rm -rf $S
echo "still running from it:"; for p in /proc/[0-9]*; do e=$(readlink $p/exe 2>/dev/null); case "$e" in *grok*|*agent-host*) echo "$p $e";; esac; done
echo "new outside staging: $(ls -A /tmp | grep -vxFf /tmp/.b | tr '\n' ' ') / $(ls -A /root/.grok /root/.local 2>&1 | head -3 | tr '\n' ' ')"
t=$(date +%s); env -i HOME=/tmp/h2 PATH=/usr/bin:/bin GROK_DISABLE_AUTOUPDATER=1 /data/grok/2.0.25/grok --version; echo "exit $? $(( $(date +%s)-t ))s"; ls -A /tmp/h2 2>/dev/null
echo "missing version:"; env -i HOME=/tmp/h3 GROK_HOME=/tmp/h3/.grok TMPDIR=/tmp PATH=/usr/bin:/bin bash /in/unified_install.sh 2.99.99 </dev/null 2>&1 | tail -1; echo "exit ${PIPESTATUS[0]}"
