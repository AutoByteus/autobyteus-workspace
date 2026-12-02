#!/bin/bash
# IR-006 FU-661-06: an untagged build refuses to start (exit 1, the reason), --version included; a tagged one runs.
cd /tmp/661-api/t2r/net || exit 1
mkdir -p /tmp/661-api/t2r/bin
CGO_ENABLED=0 go build -trimpath -tags ts_omit_logtail -o /tmp/661-api/t2r/bin/autobyteus-network ./cmd/autobyteus-network
CGO_ENABLED=0 go build -trimpath -o /tmp/661-api/t2r/bin/autobyteus-network-plain ./cmd/autobyteus-network
T=/tmp/661-api/t2r/bin/autobyteus-network; P=/tmp/661-api/t2r/bin/autobyteus-network-plain
show() { out=$("$@" 2>/tmp/661-api/t2r/err.txt); code=$?; echo "exit=$code stdout=[$out] stderr=[$(cat /tmp/661-api/t2r/err.txt)]"; }
echo "G-01 untagged --version:"; show $P --version
echo "G-02 untagged, no flags:"; show $P
S=/tmp/661-api/t2r/guard-state; rm -rf $S
echo "G-03 untagged, every flag (a control that would answer):"; show $P --state-dir $S --hostname g --caller-socket /tmp/661-api/t2r/g.sock --control-url http://127.0.0.1:9
echo "G-03b the state folder was not made: $(test -e $S && echo MADE || echo absent)"
echo "G-04 tagged --version:"; show $T --version
echo "G-05 tagged, no flags (exit 2 as before):"; show $T
echo "G-06 go version -m tags: tagged=$(go version -m $T | grep -c ts_omit_logtail) plain=$(go version -m $P | grep -c ts_omit_logtail)"
