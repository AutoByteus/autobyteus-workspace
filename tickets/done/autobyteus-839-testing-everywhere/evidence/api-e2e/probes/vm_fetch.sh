#!/bin/bash
# Fetch Lima (checksum from its release) and the Ubuntu image into new folders under the scratch area.
S=/private/tmp/api839.6Qy2FV
V="$S/vm"; mkdir -p "$V/dl-lima" "$V/dl-image" "$V/lima" "$V/home" "$V/lh"
tag=$(gh release view --repo lima-vm/lima --json tagName --jq .tagName)
echo "lima $tag"
gh release download "$tag" --repo lima-vm/lima --dir "$V/dl-lima" --pattern "lima-${tag#v}-Darwin-arm64.tar.gz" --pattern SHA256SUMS
(cd "$V/dl-lima" && grep " lima-${tag#v}-Darwin-arm64.tar.gz\$" SHA256SUMS | shasum -a 256 -c -) || exit 1
tar -xzf "$V/dl-lima/lima-${tag#v}-Darwin-arm64.tar.gz" -C "$V/lima"
url="https://cloud-images.ubuntu.com/releases/noble/release-20261017/ubuntu-24.04-server-cloudimg-arm64.img"
curl -fsSL -o "$V/dl-image/ubuntu.img" "$url"
echo "50e24e1fb79e89116e939d90aa7738f7af48c442fa1bc2510131e0b39c50348e  $V/dl-image/ubuntu.img" | shasum -a 256 -c - || exit 1
echo "fetched"
