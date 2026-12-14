#!/bin/bash
# The Linux layer: the files AutoByteus writes on top of the base image. The image build runs this,
# and the Windows app runs it (from its wsl-layer.tar) before each start of an existing install.
#
# Usage: install-wsl-layer.sh <this folder>   or   install-wsl-layer.sh --id <folder>
# Prints "LAYER unchanged <id>" or "LAYER installed <id>[ restart]"; "restart" means wsl.conf
# changed, which WSL reads only when the Linux boots. LAYER_ROOT prefixes every absolute path,
# for tests only.
#
# Contract with the image: the layer follows the app, while everything it relies on stays as the
# user's imported archive has it (/usr/bin/node, bash, tar, mktemp, setpriv, supervisord, base.conf,
# start-vnc.sh and the in-image starter with its flags). Layer files use only what every released
# archive has (today: v1.5.17-beta.2's). A change that needs more, such as a new package or a newer
# starter, goes through a base swap (FU-792-01), not the layer.
set -euo pipefail
umask 022
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
readonly root=${LAYER_ROOT:-}
readonly state=$root/etc/autobyteus
readonly mark=$state/wsl-layer-id staging=$state/.layer-staging
# The files of this folder; the id covers exactly these.
readonly sources=(wsl.conf supervisord-wsl.conf autobyteus-wsl-start wait-for-x-wsl.sh desktop-programs.mjs install-wsl-layer.sh)
# "<staged name> <installed as> <mode>", replaced in this order: a file another one names comes
# before it, and /etc/wsl.conf is last.
readonly files=(
  'wait-for-x-wsl.sh /usr/local/bin/wait-for-x-wsl.sh 755'
  'start-vnc-wsl.sh /usr/local/bin/start-vnc-wsl.sh 755'
  'desktop-wsl.conf /etc/supervisor/wsl/desktop-wsl.conf 644'
  'supervisord-wsl.conf /etc/supervisor/wsl/supervisord.conf 644'
  'autobyteus-wsl-start /usr/local/bin/autobyteus-wsl-start 755'
  'wsl.conf /etc/wsl.conf 644'
)

# Relative names, so the same files give the same id in any folder.
layer_id() { (cd -- "$1" && sha256sum -- "${sources[@]}") | sha256sum | cut -d ' ' -f 1; }

if [[ ${1:-} == --id ]]; then
  [[ $# == 2 ]] || exit 2
  layer_id "$2"
  exit
fi
[[ $# == 1 ]] || exit 2
readonly dir=$1
id=$(layer_id "$dir")
if [[ -f $mark && $(< "$mark") == "$id" ]]; then
  echo "LAYER unchanged $id"
  exit
fi

# An interrupted run leaves these behind; nothing else uses these names.
rm -rf -- "$staging"
rm -f -- "$mark.new"
for file in "${files[@]}"; do
  read -r _ target _ <<< "$file"
  rm -f -- "$root$target.new"
done

# Make and check every file before any installed one is touched.
install -d -o root -g root -m 0755 "$state" "$root/etc/supervisor/wsl"
mkdir -m 0700 -- "$staging"
for name in wsl.conf supervisord-wsl.conf autobyteus-wsl-start wait-for-x-wsl.sh; do
  cp -- "$dir/$name" "$staging/$name"
done
"$root/usr/bin/node" "$dir/desktop-programs.mjs" generate < "$root/etc/supervisor/conf.d/base.conf" > "$staging/desktop-wsl.conf"
"$root/usr/bin/node" "$dir/desktop-programs.mjs" check < "$staging/desktop-wsl.conf"
# Keep the pinned desktop's checks, geometry and session setup; only its VNC port becomes our socket.
original=$(find "$root/usr" "$root/opt" -name start-vnc.sh -type f -print -quit)
[[ -n $original ]]
sed -E 's@-rfbport[[:space:]]+[^[:space:]]+@-rfbport -1 -rfbunixpath /run/autobyteus/vnc.sock -rfbunixmode 0600@g' \
  "$original" > "$staging/start-vnc-wsl.sh"
grep -Fq -- '-rfbport -1 -rfbunixpath /run/autobyteus/vnc.sock' "$staging/start-vnc-wsl.sh"
for name in autobyteus-wsl-start wait-for-x-wsl.sh start-vnc-wsl.sh; do
  bash -n "$staging/$name"
done

restart=
cmp -s -- "$staging/wsl.conf" "$root/etc/wsl.conf" || restart=' restart'
for file in "${files[@]}"; do
  read -r name target mode <<< "$file"
  install -o root -g root -m "$mode" -- "$staging/$name" "$root$target.new"
done
for file in "${files[@]}"; do
  read -r _ target _ <<< "$file"
  mv -fT -- "$root$target.new" "$root$target"
done
# The mark last: without it the next start installs again.
printf '%s\n' "$id" > "$staging/wsl-layer-id"
install -o root -g root -m 0644 -- "$staging/wsl-layer-id" "$mark.new"
mv -fT -- "$mark.new" "$mark"
rm -rf -- "$staging"
echo "LAYER installed $id$restart"
