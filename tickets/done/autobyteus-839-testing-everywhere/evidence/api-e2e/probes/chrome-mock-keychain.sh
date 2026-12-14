#!/bin/bash
# Chrome with the mock keychain, so no keychain dialog can open on this Mac.
exec "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --use-mock-keychain --password-store=basic "$@"
