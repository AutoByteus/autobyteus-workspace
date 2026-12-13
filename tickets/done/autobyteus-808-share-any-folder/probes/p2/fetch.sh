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
fetch lima-2.3.1-Darwin-arm64.tar.gz https://github.com/lima-vm/lima/releases/download/v2.3.1/lima-2.3.1-Darwin-arm64.tar.gz 79d2b6c357cfd1c4a93ead440d7f545c5b5e159d1c2090c4a2b418cfa4198bc1
fetch ubuntu-26.04-server-cloudimg-arm64-20261129.img https://cloud-images.ubuntu.com/releases/resolute/release-20261129/ubuntu-26.04-server-cloudimg-arm64.img acb311a9343b123eab094ffd2bc21ba29dea96a39d40f24f0aff3feef1492a89
fetch docker-29.10.2-linux-aarch64.tgz https://download.docker.com/linux/static/stable/aarch64/docker-29.10.2.tgz 99b00c61e432feedd1c723fb95c9d8b639e7d46948d527346764f467611d205f
fetch docker-29.10.2-darwin-aarch64.tgz https://download.docker.com/mac/static/stable/aarch64/docker-29.10.2.tgz d014808f55a299eb8f61c8c13c47fc673bf8092a92ff87c48b33dc975fe895f6
fetch lima-2.3.0-Darwin-arm64.tar.gz https://github.com/lima-vm/lima/releases/download/v2.3.0/lima-2.3.0-Darwin-arm64.tar.gz -
fetch docker-29.10.1-linux-aarch64.tgz https://download.docker.com/linux/static/stable/aarch64/docker-29.10.1.tgz -
fetch docker-29.10.1-darwin-aarch64.tgz https://download.docker.com/mac/static/stable/aarch64/docker-29.10.1.tgz -
fetch lima-2.3.0-SHA256SUMS https://github.com/lima-vm/lima/releases/download/v2.3.0/SHA256SUMS -
grep "Darwin-arm64.tar.gz" "$dir/lima-2.3.0-SHA256SUMS"
echo DONE
