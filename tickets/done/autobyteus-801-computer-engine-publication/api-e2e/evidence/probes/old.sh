#!/bin/bash
# Downloads the engine parts for Mac probe P-2 into a new folder given as $1.
# Current pins are checked against the engine's PINS; older ones are recorded.
set -u
dir="$1"
mkdir "$dir" || exit 1
fetch() {
  name="$1"; url="$2"; want="$3"
  if ! curl -fsSL --retry 3 -o "$dir/$name" "$url"; then echo "FAIL $name"; return; fi
  got=$(shasum -a 256 "$dir/$name" | cut -d' ' -f1)
  if [ "$want" = "-" ]; then echo "GOT $name $got"
  elif [ "$got" = "$want" ]; then echo "OK $name"
  else echo "SHA-MISMATCH $name $got"; fi
}
fetch lima-2.3.0-Darwin-arm64.tar.gz https://github.com/lima-vm/lima/releases/download/v2.3.0/lima-2.3.0-Darwin-arm64.tar.gz -
fetch docker-29.10.1-linux-aarch64.tgz https://download.docker.com/linux/static/stable/aarch64/docker-29.10.1.tgz -
fetch docker-29.10.1-darwin-aarch64.tgz https://download.docker.com/mac/static/stable/aarch64/docker-29.10.1.tgz -
fetch lima-2.3.0-SHA256SUMS https://github.com/lima-vm/lima/releases/download/v2.3.0/SHA256SUMS -
