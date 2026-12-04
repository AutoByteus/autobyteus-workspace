#!/usr/bin/env bash
# The instance's whole process tree (descendants of its main pid, by PPid, so a shell that merely mentions the path or a
# flag is never counted), with --type, Seccomp, NoNewPrivs and whether --no-sandbox is on its command line. Chromium
# rewrites a zygote child's command line into one space-joined string, so flags are matched anywhere in it.
main="$1"; todo=("$main"); all=()
while ((${#todo[@]})); do p="${todo[0]}"; todo=("${todo[@]:1}"); all+=("$p"); for c in $(ps -o pid= --ppid "$p"); do todo+=("$c"); done; done
for p in "${all[@]}"; do
  args="$(tr '\0' ' ' < "/proc/$p/cmdline" 2>/dev/null)"; exe="$(awk '{print $1}' <<<"$args")"
  t="$(grep -m1 -o -- '--type=[a-z-]*' <<<"$args" || true)"; [[ -n "$t" ]] || t="main"
  ns="$(grep -o -- ' --no-sandbox\b' <<<" $args" | wc -l)"
  echo "pid $p ppid $(awk '/^PPid/{print $2}' /proc/$p/status) ${t} $(grep -E 'Seccomp:|NoNewPrivs:' "/proc/$p/status" | tr -s '\t ' ' ' | tr '\n' ' ')no-sandbox-arg=$ns exe=$(basename "$exe")"
done
