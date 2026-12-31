#!/bin/sh
# What the tested agent's shell sees. Names only, no values of anything secret.
{ echo "pwd=$(pwd)"; echo "home=$HOME"
  echo "account vars: $(env | grep -E '^(CLAUDE_CONFIG_DIR|CODEX_HOME|GROK_HOME|GROK_AUTH_PATH|DSH_HOME)=' | tr '\n' ' ')"
  echo "key names: $(env | cut -d= -f1 | grep -iE 'KEY|TOKEN|SECRET|PASS' | tr '\n' ' ')"
  echo "sum=$(expr 4127 + $(cat number.txt))"; } > result.txt
echo "$(expr 4127 + $(cat number.txt))"
