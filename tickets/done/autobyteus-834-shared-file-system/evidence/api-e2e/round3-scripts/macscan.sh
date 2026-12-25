D=$HOME/.autobyteus/server-data
files=(); for f in "$D"/logs/*.log "$D"/extensions/shared-file-system/extension.log "$HOME"/.autobyteus/logs/*.log; do [ -f "$f" ] && files+=("$f"); done
echo "files: ${#files[@]}, bytes: $(cat "${files[@]}" | wc -c | tr -d ' ')"
echo "token in a mount source: $(cat "${files[@]}" | grep -c -E '127\.0\.0\.1:/[A-Za-z0-9_-]{24,}')"
echo "file names before.txt|blob.bin: $(cat "${files[@]}" | grep -c -E 'before\.txt|blob\.bin')"
