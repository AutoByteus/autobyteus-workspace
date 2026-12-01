#!/bin/bash
# API-T2-01/04: the program's repository checks in API/E2E's clone (with the new durable tests).
cd /tmp/661-api/t2/net || exit 1
git status --short
go vet ./... && echo VET-OK
echo "gofmt: [$(gofmt -l .)]"
go test ./... -count=1
echo "TEST-EXIT $?"
go test -race ./cmd/... ./internal/... -count=1
echo "RACE-EXIT $?"
mkdir -p /tmp/661-api/t2/bin/x
for t in darwin/arm64 darwin/amd64 linux/amd64 linux/arm64 windows/amd64; do
  os=${t%/*}; arch=${t#*/}; o=/tmp/661-api/t2/bin/x/$os-$arch
  CGO_ENABLED=0 GOOS=$os GOARCH=$arch go build -trimpath -tags ts_omit_logtail -o "$o" ./cmd/autobyteus-network || { echo "BUILD FAIL $t"; continue; }
  tags=$(go version -m "$o" | grep -c 'ts_omit_logtail')
  host=$(grep -c 'log.tailscale.com' "$o")
  echo "$t tagged:$tags logtail-host-matches:$host"
done
go run ./tools/notices /tmp/661-api/t2/bin/autobyteus-network > /tmp/661-api/t2/THIRD_PARTY_NOTICES.txt
echo "notices exit $? lines $(wc -l < /tmp/661-api/t2/THIRD_PARTY_NOTICES.txt) tailscale $(grep -c 'Tailscale Inc' /tmp/661-api/t2/THIRD_PARTY_NOTICES.txt)"
