#!/bin/sh
# AC-003: the journal bytes before and after the change.
if cmp "$D/journal-before.md" "$D/journal-after.md"; then echo "journal bytes: identical"; else echo "journal bytes: DIFFERENT"; diff "$D/journal-before.md" "$D/journal-after.md" | head -20; exit 1; fi
echo "before: $(wc -c < "$D/journal-before.md") bytes sha256 $(sha256sum "$D/journal-before.md" | cut -c1-64)"
echo "after:  $(wc -c < "$D/journal-after.md") bytes sha256 $(sha256sum "$D/journal-after.md" | cut -c1-64)"
grep -c '^=== runtime' "$D/journal-after.md" | sed 's/^/runtimes rendered: /'
grep '^=== runtime' "$D/journal-after.md"
