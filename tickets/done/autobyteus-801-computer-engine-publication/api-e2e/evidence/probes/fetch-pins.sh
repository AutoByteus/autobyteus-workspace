#!/bin/bash
# Downloads the four pinned files of computer-engine 1.0.0 (darwin-arm64) from their upstream URLs and checks each SHA-256 against the package's pin.
set -u
D=/private/tmp/a801/pins
fetch() { # file url sha
  curl -sSL --fail -o "$D/$1" "$2" || { echo "FAIL download $1"; return 1; }
  got=$(shasum -a 256 "$D/$1" | cut -d' ' -f1)
  if [ "$got" = "$3" ]; then echo "OK   $1 $got $(stat -f %z "$D/$1") bytes"; else echo "BAD  $1 got $got want $3"; fi
}
fetch lima-2.3.1-Darwin-arm64.tar.gz https://github.com/lima-vm/lima/releases/download/v2.3.1/lima-2.3.1-Darwin-arm64.tar.gz 79d2b6c357cfd1c4a93ead440d7f545c5b5e159d1c2090c4a2b418cfa4198bc1
fetch docker-29.10.2-linux-aarch64.tgz https://download.docker.com/linux/static/stable/aarch64/docker-29.10.2.tgz 99b00c61e432feedd1c723fb95c9d8b639e7d46948d527346764f467611d205f
fetch docker-29.10.2-darwin-aarch64.tgz https://download.docker.com/mac/static/stable/aarch64/docker-29.10.2.tgz d014808f55a299eb8f61c8c13c47fc673bf8092a92ff87c48b33dc975fe895f6
fetch ubuntu-26.04-server-cloudimg-arm64-20261129.img https://cloud-images.ubuntu.com/releases/resolute/release-20261129/ubuntu-26.04-server-cloudimg-arm64.img acb311a9343b123eab094ffd2bc21ba29dea96a39d40f24f0aff3feef1492a89
echo done
