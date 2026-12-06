#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
EVIDENCE_DIR="${1:-$ROOT_DIR/build/transport-check-evidence}"
PORT="${AUTOBYTEUS_TRANSPORT_PORT:-29877}"
IOS_BUNDLE_ID="${IOS_BUNDLE_ID:-org.autobyteus.mobile}"
IOS_SHARE_EXTENSION_BUNDLE_ID="${IOS_SHARE_EXTENSION_BUNDLE_ID:-org.autobyteus.mobile.share}"
MARKETING_VERSION="${MARKETING_VERSION:-0.1.0}"
CURRENT_PROJECT_VERSION="${CURRENT_PROJECT_VERSION:-1}"

# phone-setup-followups PFU-002 (REQ-001…003; AC-001…004; D-2). Four lo0 aliases in the private ranges Phone Setup
# offers (open: ATS must allow them) plus one public-looking alias (refused: ATS must still block it). A single fake
# node answers on all of them (fake-mobile-server.py --host 0.0.0.0 binds every local address). Before the app ever
# runs, this script curls every alias from the host so a later "Can't reach" inside the app can only be the app's own
# ATS policy, never an unreachable alias.
OPEN_ALIASES=(100.64.0.10 10.255.0.10 172.31.0.10 192.168.255.10)
REFUSED_ALIAS=203.0.113.10
ALL_ALIASES=("${OPEN_ALIASES[@]}" "$REFUSED_ALIAS")

mkdir -p "$EVIDENCE_DIR"

if [[ ! "$MARKETING_VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Transport check requires MARKETING_VERSION to be MAJOR.MINOR.PATCH digits only; received '$MARKETING_VERSION'." >&2
  exit 64
fi
if [[ ! "$CURRENT_PROJECT_VERSION" =~ ^[0-9]+$ ]]; then
  echo "Transport check requires CURRENT_PROJECT_VERSION to be numeric only; received '$CURRENT_PROJECT_VERSION'." >&2
  exit 64
fi

ADDED_ALIASES=()
SERVER_PID=""
cleanup() {
  if [[ -n "$SERVER_PID" ]]; then
    kill "$SERVER_PID" >/dev/null 2>&1 || true
  fi
  for alias_ip in "${ADDED_ALIASES[@]}"; do
    sudo -n ifconfig lo0 -alias "$alias_ip" >/dev/null 2>&1 || true
  done
}
trap cleanup EXIT

for alias_ip in "${ALL_ALIASES[@]}"; do
  sudo -n ifconfig lo0 alias "$alias_ip/32" >/dev/null
  ADDED_ALIASES+=("$alias_ip")
done

python3 "$ROOT_DIR/scripts/fake-mobile-server.py" --host 0.0.0.0 --port "$PORT" >"$EVIDENCE_DIR/fake-mobile-server.log" 2>&1 &
SERVER_PID=$!
sleep 1

# D-2 host precheck diagnostics (SR-004, P-6): try every alias, never stopping at the first failure, so one run shows
# whether the problem is one alias or all of them. On any failure the full diagnostics below go into host-precheck.txt
# before the script exits non-zero, so the cause (H1 application firewall, H1b pf, H2 a competing route) is decided
# from one dispatch instead of guessed at.
ANY_PRECHECK_FAILED=0
PRECHECK_LINES=()
for alias_ip in "${ALL_ALIASES[@]}"; do
  url="http://$alias_ip:$PORT/rest/remote-access/status"
  set +e
  body="$(curl --fail --silent --show-error --max-time 5 "$url" 2>&1)"
  curl_rc=$?
  set -e
  if [[ $curl_rc -eq 0 ]]; then
    PRECHECK_LINES+=("$alias_ip: answered: $body")
  elif [[ $curl_rc -eq 7 ]]; then
    PRECHECK_LINES+=("$alias_ip: refused ($body)")
    ANY_PRECHECK_FAILED=1
  else
    PRECHECK_LINES+=("$alias_ip: timed out ($body)")
    ANY_PRECHECK_FAILED=1
  fi
done

{
  echo "Host precheck of every alias (curl http://<alias>:$PORT/rest/remote-access/status), the refused one included:"
  printf '%s\n' "${PRECHECK_LINES[@]}"
} | tee "$EVIDENCE_DIR/host-precheck.txt"

if [[ "$ANY_PRECHECK_FAILED" -eq 1 ]]; then
  {
    echo
    echo "--- Diagnostics (one or more aliases did not answer) ---"
    echo "## ifconfig lo0"
    ifconfig lo0 2>&1 || true
    echo "## netstat -rn -f inet"
    netstat -rn -f inet 2>&1 || true
    for alias_ip in "${ALL_ALIASES[@]}"; do
      echo "## route -n get $alias_ip"
      route -n get "$alias_ip" 2>&1 || true
    done
    echo "## /usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate --getstealthmode --getallowsigned"
    /usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate --getstealthmode --getallowsigned 2>&1 || true
    # R-5 (ARCH-REV-003): a pf drop looks exactly like the application firewall off, and would otherwise reach O-3
    # with no cause; both reads are read-only.
    echo "## sudo -n pfctl -s info"
    sudo -n pfctl -s info 2>&1 || true
    echo "## sudo -n pfctl -s rules"
    sudo -n pfctl -s rules 2>&1 || true
    echo "## fake-mobile-server.log"
    cat "$EVIDENCE_DIR/fake-mobile-server.log" 2>&1 || true
  } >> "$EVIDENCE_DIR/host-precheck.txt"
  cat "$EVIDENCE_DIR/host-precheck.txt" >&2
  echo "Transport check failed: one or more aliases did not answer from the host; see $EVIDENCE_DIR/host-precheck.txt for the diagnostics (D-2)." >&2
  exit 65
fi

export IOS_BUNDLE_ID IOS_SHARE_EXTENSION_BUNDLE_ID MARKETING_VERSION CURRENT_PROJECT_VERSION
"$ROOT_DIR/scripts/generate-project.sh"

UDID="$("$ROOT_DIR/scripts/select-ios-simulator.py")"
xcrun simctl boot "$UDID" >/dev/null 2>&1 || true
xcrun simctl bootstatus "$UDID" -b

OPEN_ADDRESSES="$(IFS=,; echo "${OPEN_ALIASES[*]/%/:$PORT}")"
REFUSED_ADDRESS="$REFUSED_ALIAS:$PORT"

rm -rf "$EVIDENCE_DIR/PrivateAddressTransportUITests.xcresult"
xcodebuild \
  -project "$ROOT_DIR/AutoByteusMobile.xcodeproj" \
  -scheme AutoByteusMobile \
  -destination "platform=iOS Simulator,id=$UDID" \
  -resultBundlePath "$EVIDENCE_DIR/PrivateAddressTransportUITests.xcresult" \
  -only-testing:AutoByteusMobileUITests/PrivateAddressTransportUITests \
  IOS_BUNDLE_ID="$IOS_BUNDLE_ID" \
  IOS_SHARE_EXTENSION_BUNDLE_ID="$IOS_SHARE_EXTENSION_BUNDLE_ID" \
  MARKETING_VERSION="$MARKETING_VERSION" \
  CURRENT_PROJECT_VERSION="$CURRENT_PROJECT_VERSION" \
  AUTOBYTEUS_TRANSPORT_OPEN_ADDRESSES="$OPEN_ADDRESSES" \
  AUTOBYTEUS_TRANSPORT_REFUSED_ADDRESS="$REFUSED_ADDRESS" \
  AUTOBYTEUS_TRANSPORT_TESTS_REQUIRED=1 \
  test | tee "$EVIDENCE_DIR/xcodebuild-test.log"

if grep -Eq 'Test skipped|with [1-9][0-9]* tests skipped' "$EVIDENCE_DIR/xcodebuild-test.log"; then
  echo "Transport check failed: PrivateAddressTransportUITests was skipped." >&2
  exit 2
fi
if ! grep -Eq "Test Case .*testPrivateAddressesOpenAndAPublicLookingAddressIsRefused.* passed" "$EVIDENCE_DIR/xcodebuild-test.log"; then
  echo "Transport check failed: testPrivateAddressesOpenAndAPublicLookingAddressIsRefused did not pass." >&2
  exit 3
fi

cat > "$EVIDENCE_DIR/summary.txt" <<SUMMARY
Simulator UDID: $UDID
Open addresses (must open): $OPEN_ADDRESSES
Refused address (must stay refused by ATS): $REFUSED_ADDRESS
Host precheck: $EVIDENCE_DIR/host-precheck.txt
Xcode result bundle: $EVIDENCE_DIR/PrivateAddressTransportUITests.xcresult
Test log: $EVIDENCE_DIR/xcodebuild-test.log
SUMMARY
cat "$EVIDENCE_DIR/summary.txt"
