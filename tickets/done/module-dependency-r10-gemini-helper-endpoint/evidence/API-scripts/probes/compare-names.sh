set -u
# host-side: compare the verbose test lines of the base-side named run (API-06a P1) and the HEAD named run (API-05b)
E=$1; B=$2
norm() { grep -E "^\s*(✓|×|↓) " | sed -E 's/ [0-9]+ms$//; s/^\s+//' | sort; }
norm < $B > /tmp/api105r10/names-base.n
grep -v "gemini-llm-helper-transport" $E/API-05b-named-gemini-tests.log | norm > /tmp/api105r10/names-head.n
grep "gemini-llm-helper-transport" $E/API-05b-named-gemini-tests.log | norm > /tmp/api105r10/names-seam.n
echo "names at base: $(wc -l < /tmp/api105r10/names-base.n); at HEAD without the seam file: $(wc -l < /tmp/api105r10/names-head.n); seam file: $(wc -l < /tmp/api105r10/names-seam.n); duplicates HEAD: $(uniq -d /tmp/api105r10/names-head.n | wc -l), base: $(uniq -d /tmp/api105r10/names-base.n | wc -l)"
echo "--- only at HEAD (added):"; comm -13 /tmp/api105r10/names-base.n /tmp/api105r10/names-head.n | cut -c1-230
echo "--- only at base (lost or renamed):"; comm -23 /tmp/api105r10/names-base.n /tmp/api105r10/names-head.n | cut -c1-230; echo "(end)"
echo "--- failing or skipped lines at base: $(grep -c -E '^(×|↓)' /tmp/api105r10/names-base.n); at HEAD: $(grep -c -E '^(×|↓)' /tmp/api105r10/names-head.n)"
