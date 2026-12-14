set -u
BASE=a3492e07f0
PAT="llm_request_recovery|output_limit_recovery|['\"]system_instruction['\"]|SYSTEM_INSTRUCTIONS_SUPPLIED"
PATHS="autobyteus-ts/src autobyteus-server-ts/src"
EXCL=":!autobyteus-server-ts/src/app-data-migrations/frozen"
echo "pattern: $PAT   (frozen migrations excluded)"
b=$(git grep -nE "$PAT" $BASE -- $PATHS "$EXCL" | wc -l); h=$(git grep -nE "$PAT" HEAD -- $PATHS "$EXCL" | wc -l)
echo "hits at base $BASE: $b ; hits at HEAD: $h"
echo "=== removed and added hits (HEAD vs base), by file:line:text"
diff <(git grep -nE "$PAT" $BASE -- $PATHS "$EXCL" | sed "s#^$BASE:##" | sed -E 's/^([^:]+):[0-9]+:/\1: /' | sort) <(git grep -nE "$PAT" HEAD -- $PATHS "$EXCL" | sed "s#^HEAD:##" | sed -E 's/^([^:]+):[0-9]+:/\1: /' | sort) | cut -c1-220
echo "=== every hit at HEAD, grouped by file"
git grep -nE "$PAT" HEAD -- $PATHS "$EXCL" | sed "s#^HEAD:##" | cut -c1-200
echo "=== the CODE VALUES (a quoted trace type string) outside the owner modules"
git grep -nE "['\"](llm_request_recovery|output_limit_recovery|system_instruction)['\"]" HEAD -- $PATHS "$EXCL" | sed "s#^HEAD:##" | cut -c1-200
echo "=== where the three owner constants are defined (export const ...)"
git grep -nE "export const (LLM_REQUEST_RECOVERY_TRACE_TYPE|OUTPUT_LIMIT_RECOVERY_TRACE_TYPE|SYSTEM_INSTRUCTION_TRACE_TYPE|SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT)\b" HEAD -- . ':!tickets' | sed "s#^HEAD:##"
echo "=== every production use of the owner constants (src, excluding the owner files)"
git grep -nE "\b(LLM_REQUEST_RECOVERY_TRACE_TYPE|OUTPUT_LIMIT_RECOVERY_TRACE_TYPE|SYSTEM_INSTRUCTION_TRACE_TYPE|SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT)\b" HEAD -- $PATHS "$EXCL" | sed "s#^HEAD:##" | cut -c1-200
