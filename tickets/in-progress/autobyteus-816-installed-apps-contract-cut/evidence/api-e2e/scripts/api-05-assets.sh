#!/bin/bash
set -euo pipefail
cd "$R/files"
echo "API-05 release inputs for AB 1d1d02fef0 PF 546bdc0; gh release download/verify; $(uname -sm) $(date)"
get() {
  local repo=AutoByteus/autobyteus-$1 tag=v$2 file=$3
  local sha=$(gh release view "$tag" -R "$repo" --json assets --jq ".assets[] | select(.name==\"$file\") | .digest" | sed 's/^sha256://')
  test -n "$sha"
  if [[ ! -e "$file" ]]; then gh release download "$tag" -R "$repo" -p "$file"; fi
  echo "$sha  $file" | shasum -a256 -c -
  echo "$repo $tag $sha"
}
get lead-radar 1.1.0 lead-radar-1.1.0.tar.gz
get lead-radar 1.2.0 lead-radar-1.2.0.tar.gz
get proofline 0.2.2 proofline-0.2.2.tar.gz
cp "$P/dist/ir002/proofline-0.3.0.tar.gz" .
echo "5297b7fce4daa05f4c95e8800e79f2041311ef02295ff6cf8a603c8d2eea2f83  proofline-0.3.0.tar.gz" | shasum -a256 -c -
for k in 6 9; do
  f=AutoByteus_personal_macos-arm64-1.5.16-beta.$k.zip
  if [[ $k = 9 && -f /tmp/p816.IKpDpp/beta.zip && ! -e "$f" ]]; then cp /tmp/p816.IKpDpp/beta.zip "$f"; fi
  get workspace "1.5.16-beta.$k" "$f"
  mkdir "$R/b$k"
  ditto -x -k "$f" "$R/b$k"
done
