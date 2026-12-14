echo "uid=$(id -u) caps: $(grep -E '^Cap(Eff|Prm)' /proc/self/status | tr '\n' ' ')"
