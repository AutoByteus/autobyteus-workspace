#!/bin/bash
# T-5 test-owned inputs: the program folders (the extension's developer override) and the extension package.
# The "program" in the archive is a wrapper that runs the real 36ff2d7 build with --control-url read from
# $T5_NET/control-url, the test network of this run (the extension itself passes no control URL).
set -eu
D=/tmp/661-api/t5
mkdir -p $D/progdir $D/progbad $D/wrap
cat > $D/wrap/autobyteus-network <<'SH'
#!/bin/sh
# API/E2E test wrapper (not a product file): the real program on the test network.
exec /tmp/661-api/t5/prog/autobyteus-network-real "$@" --control-url "$(cat /tmp/661-api/t5/tn/control-url)"
SH
chmod 755 $D/wrap/autobyteus-network
NAME=autobyteus-network-0.1.0-test-darwin-arm64.tar.gz
COPYFILE_DISABLE=1 tar --format ustar -C $D/wrap -czf $D/progdir/$NAME autobyteus-network
SUM=$(shasum -a 256 $D/progdir/$NAME | cut -d' ' -f1)
printf '%s  %s\n' "$SUM" "$NAME" > $D/progdir/SHA256SUMS
cp $D/progdir/$NAME $D/progbad/
printf '%s  %s\n' "$(printf '0%.0s' $(seq 1 64))" "$NAME" > $D/progbad/SHA256SUMS
tar -tzvf $D/progdir/$NAME
cat $D/progdir/SHA256SUMS $D/progbad/SHA256SUMS
cd $D/ext && node scripts/pack.mjs private-network 2>&1 | tail -2; ls -la dist/
