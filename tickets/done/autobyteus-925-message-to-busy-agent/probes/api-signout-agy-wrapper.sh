#!/bin/sh
# While the marker exists agy runs signed out: an empty HOME that holds only this conversation's own files (no
# credentials). The real sign-in and configuration are not touched.
if [ -e /private/tmp/api925r4/signout/marker ]; then
  id=""; prev=""
  for a in "$@"; do [ "$prev" = "--conversation" ] && id="$a"; prev="$a"; done
  if [ -n "$id" ]; then
    src="$HOME/.gemini/antigravity-cli"; dst="/private/tmp/api925r4/signout/home/.gemini/antigravity-cli"
    mkdir -p "$dst/conversations" "$dst/brain"
    cp "$src/conversations/$id".db* "$dst/conversations/" && cp -R "$src/brain/$id" "$dst/brain/"
    echo "signed-out start of $id" >> /private/tmp/api925r4/signout/wrapper.log
  fi
  HOME=/private/tmp/api925r4/signout/home PATH=/private/tmp/api925r4/signout/shim:$PATH BROWSER=/usr/bin/false exec /Users/normy/.local/bin/agy "$@"
fi
exec /Users/normy/.local/bin/agy "$@"
