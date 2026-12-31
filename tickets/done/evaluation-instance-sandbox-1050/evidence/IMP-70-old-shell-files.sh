#!/bin/bash
# autobyteus-1050, SR-008: what the shell files of macOS 12 and 13 ask before they run path_helper. First the tags of
# zsh and bash that Apple's release lists name (apple-oss-distributions/distribution-macOS; no list for 12.0, 12.6, 13.6
# under these names), then the lines of those tags' files (zsh: zprofile, bash: profile).
# usage: old-shell-files.sh
for r in 1201 121 122 123 124 125 130 131 132 133 134 135; do
  curl -sfL --max-time 30 "https://raw.githubusercontent.com/apple-oss-distributions/distribution-macOS/macos-$r/release.json" |
    python3 -I -c 'import json,sys
rows={p.get("project"):p.get("tag") for p in json.load(sys.stdin).get("projects",[])}
print("release " + sys.argv[1] + ": " + rows["zsh"] + " " + rows["bash"])' "macos-$r"
done
for f in /private/tmp/check-logs/1050/apple-zsh90-FjDDLu/zsh-90.zprofile /private/tmp/check-logs/1050/apple-src-XpkFPv/shell-files/zsh-92.zprofile /private/tmp/check-logs/1050/apple-src-XpkFPv/shell-files/zsh-94.zprofile /private/tmp/check-logs/1050/apple-src-XpkFPv/shell-files/zsh-97.zprofile /private/tmp/check-logs/1050/apple-src-XpkFPv/shell-files/bash-125.profile /private/tmp/check-logs/1050/apple-src-XpkFPv/shell-files/bash-131.profile; do
  echo "file ${f##*/}: $(grep -A1 'if \[ -x /usr/libexec/path_helper \]; then' "$f" | tr '\n\t' '  ')"
done
