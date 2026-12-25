#!/bin/bash
# The HTTP request lines in a capture (no headers or bodies), in order, identical neighbours counted.
tcpdump -n -A -r "$1" 2>/dev/null | awk '/ IP /{split($0,p," "); src=p[3]; dst=p[5]; sub(/:$/,"",dst)} /(GET|POST|PUT|DELETE) \/[^ ]* HTTP\/1.1/{match($0,/(GET|POST|PUT|DELETE) \/[^ ]* HTTP/); print src" -> "dst"  "substr($0,RSTART,RLENGTH-5)}' | sed -E 's/\.[0-9]+ -> / -> /' | uniq -c | head -${2:-60}
