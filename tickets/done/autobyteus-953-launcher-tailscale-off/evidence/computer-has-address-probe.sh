set -euo pipefail
computer_has_address() {
  local listing
  listing="$( { ip -4 addr show || true; ifconfig || true; } 2>/dev/null )"
  grep -Eq "inet (addr:)?${1//./\\.}([/ ]|\$)" <<<"$listing"
}
real="$(ifconfig | awk '/inet /&&$2!="127.0.0.1"{print $2;exit}')"
computer_has_address "$real" && echo "an address this Mac has: found"
computer_has_address "${real%?}" && echo "BAD prefix match" || echo "a prefix of it: not found"
ts="$(tailscale ip -4 | head -1)"; computer_has_address "$ts" && echo "tailscale: found" || echo "the stopped Tailscale's address: not found"
( PATH=/nowhere; computer_has_address "$real" 2>/dev/null ) && echo found || echo "no ip/ifconfig: not found, exit handled"
