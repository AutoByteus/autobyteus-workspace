set -u
echo "=== the machine's own marker before: $(ls -la /.dockerenv)"
echo; echo "######## METHOD 1: a private mount namespace in which /.dockerenv does not exist (the machine's root is not changed)"
unshare --mount -- sh /tmp/api107r12/probes/hide-marker.sh bash /tmp/api107r12/probes/marker-inner.sh
echo "(method 1 exit: $?)"
echo; echo "=== the machine's own marker after: $(ls -la /.dockerenv)"
