set -u
I=/tmp/autobyteus-evaluation-n-a; rm -rf $I; mkdir -p $I/tmp /tmp/autobyteus-evaluation-n-b "$HOME/projects"; echo other > /tmp/autobyteus-evaluation-n-b/s; echo mine > "$HOME/projects/s"
sleep 777 &
id; uname -r; bwrap --version
printf '%s\0' --dev-bind / / --bind $I/tmp /tmp --bind $I $I --tmpfs "$HOME/projects" --unshare-pid --proc /proc --die-with-parent > $I/args
bwrap --args 9 -- bash -c 'echo "== inside"; ps -ef; ls -la /tmp "$HOME/projects"; pgrep -fl sleep; kill -0 1 && echo ok' 9< $I/args; echo "bwrap ended with $?"
kill %1
