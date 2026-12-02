#!/bin/bash
# The new cmd tests: native, amd64 (Rosetta; the CI ubuntu/windows architecture), Windows/Linux compile, and mutations.
cd /tmp/661-api/t2/net || exit 1
gofmt -l .
echo "== native"; go test ./cmd/... -count=1 -v 2>&1 | grep -E "^(--- |ok|FAIL)|main_test.go:[0-9]+:" | grep -v DERP
echo "== GOARCH=amd64 (Rosetta)"; GOARCH=amd64 go test ./cmd/... -count=1 -run TestReleaseBuild -v 2>&1 | grep -E "^(--- |ok|FAIL)|main_test.go:[0-9]+:"
echo "== windows/linux vet"; GOOS=windows go vet ./cmd/... && GOOS=linux go vet ./cmd/... && echo cross-vet-OK
echo "== mutation: release build without the tag"
sed -i '' 's/"-trimpath", "-tags", "ts_omit_logtail", "-o"/"-trimpath", "-o"/' cmd/autobyteus-network/main_test.go
go test ./cmd/... -count=1 -run TestReleaseBuild 2>&1 | grep -E "^(--- |ok|FAIL)|main_test.go:[0-9]+:" | head -3
sed -i '' 's/"-trimpath", "-o"/"-trimpath", "-tags", "ts_omit_logtail", "-o"/' cmd/autobyteus-network/main_test.go
echo "== mutation: tag kept but uploader check bypassed is not possible; mutation 3: uploader in a tagged build (none in this tree)"
grep -c '"-tags", "ts_omit_logtail"' cmd/autobyteus-network/main_test.go
