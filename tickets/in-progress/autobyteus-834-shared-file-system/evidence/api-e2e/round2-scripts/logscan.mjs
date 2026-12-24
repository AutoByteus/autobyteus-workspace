// Design rule "Never in a log: tokens, the secret, file names of the user's files": searched on each node itself,
// so no secret leaves it. Only counts are printed.
import { sh, say } from './vm.mjs'
const scan = `cd ~/j
logs=$( (ls server.log; find data -type f \\( -name '*.log' -o -path '*logs*' \\)) 2>/dev/null | sort -u )
echo "log files: $(echo "$logs" | wc -l | tr -d ' '), lines: $(cat $logs | wc -l | tr -d ' ')"
tokens=$( (grep -ho '127\\.0\\.0\\.1:/[A-Za-z0-9_-]\\{16,\\}' /proc/self/mountinfo 2>/dev/null; /sbin/mount 2>/dev/null | grep -o '127\\.0\\.0\\.1:/[A-Za-z0-9_-]\\{16,\\}') | sed 's#.*:/##' | sort -u )
n=0; hit=0; for t in $tokens; do n=$((n+1)); hit=$((hit + $(cat $logs | grep -cF -- "$t"))); done; echo "mounted door tokens: $n, lines holding one: $hit"
echo "lines holding a token-like mount source: $(cat $logs | grep -cE '127\\.0\\.0\\.1:/[A-Za-z0-9_-]{16,}')"
echo "lines holding the owner credential: $(cat $logs | grep -cF -- "$(cat cred)")"
echo "lines holding the provider pass: $(cat $logs | grep -cF -- "$(cat pass 2>/dev/null || echo no-pass-file-here)")"
for f in e31-unread notes.txt before.txt word.txt answer.txt e27 e28 e08 ; do c=$(cat $logs | grep -cF -- "$f"); [ "$c" != 0 ] && echo "lines naming $f: $c"; done
echo "lines of the file server or the extension that name a path in a share: $(cat $logs | grep -iE 'file-server|shared-file-system|autobyteus-files' | grep -cE 'autobyteus-files/[^/ "]+/[^ "]+')"`
for (const node of ['office', 'laptop', 'mac']) { const r = sh(node, scan, undefined, 120_000); say(node, r.out.replaceAll('\n', ' | '), r.err.slice(0, 200)) }
