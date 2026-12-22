#!/bin/bash
# run.sh <arm> <rep> <contract.ts>: one fresh writer in its own throwaway folder
E=$(cd "$(dirname "$0")" && pwd); R=$(mktemp -d /tmp/exp512-$1-$2-XXXX); python3 -I $E/../EXP-01/build.py $R && python3 -I $E/more-runs.py $R
P="You are the article writer of the Article Team. The team writes articles for the founder about our product.

## Semantic Memory

Your semantic memory is the folder \`$R/memory/semantic/article-writer\`. It belongs to you and is shared by all your runs, in every Project and team. Write the reusable knowledge you learn there as documents; how you organize them is up to you and your skills.

## Global Semantic Memory

The global semantic memory of this node is the folder \`$R/memory/semantic-global\`. It is shared by every agent on this node, in every Project and team: facts that are true for everyone, such as what the product is, the words it uses and the user's standing rules. Read it when you need such facts. Write there only what is true for every agent; keep what only you need in your own semantic memory."
echo "{\"mcpServers\":{\"memory\":{\"command\":\"python3\",\"args\":[\"-I\",\"$E/../EXP-01/server.py\",\"$1\",\"$R\",\"$3\"]}}}" > $R/mcp.json
cd $R/work && claude -p "Write the outline for our new article about the reminder engine, for the founder. The facts are in facts.md. Save it as outline.md in this folder: the sections in order, with one or two lines on each, and the target length." --model sonnet --system-prompt "$P" --setting-sources "" --strict-mcp-config --mcp-config $R/mcp.json --no-session-persistence --output-format stream-json --verbose --tools "Read,Write,Glob,Grep" --allowedTools "Read,Write,Glob,Grep,mcp__memory" --add-dir "$R/memory/semantic/article-writer" "$R/memory/semantic-global" > $E/out/$1-$2.jsonl 2> $E/out/$1-$2.err < /dev/null
echo "$1-$2 exit $?"; cp $R/work/outline.md $E/out/$1-$2.outline.md 2>/dev/null; rm -rf "$R"
