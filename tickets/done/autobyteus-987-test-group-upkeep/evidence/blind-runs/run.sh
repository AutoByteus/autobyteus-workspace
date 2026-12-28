#!/bin/bash
# run.sh <tree> <prompt>: one fresh agent, no user settings, no MCP, only file tools and the catalog scripts
cd /tmp/987blind/$1 || exit 1
env -u CLAUDECODE -u CLAUDE_CODE_SESSION_ID -u CLAUDE_CODE_CHILD_SESSION -u CLAUDE_CODE_MESSAGING_SOCKET -u CLAUDE_CODE_MESSAGING_TOKEN -u CLAUDE_CODE_ENTRYPOINT -u CLAUDE_PID -u CLAUDE_CODE_CHILD_NOTES_DIR \
 claude -p "$(cat /tmp/987blind/$2)" --setting-sources "" --strict-mcp-config --permission-mode acceptEdits \
 --tools Read,Grep,Glob,Edit,Write,Bash \
 --allowedTools "Bash(git mv:*)" "Bash(git status:*)" "Bash(git diff:*)" "Bash(mv:*)" "Bash(mkdir:*)" "Bash(ls:*)" "Bash(node scripts/test-catalog/*)" "Bash(git grep:*)" "Bash(rmdir:*)" "Bash(wc:*)" \
 --output-format stream-json --verbose < /dev/null > /tmp/987blind/$1.jsonl 2> /tmp/987blind/$1.err
echo "$1 exit $?"
