set -u
python3 -m unittest scripts/tests/test_public_docker_launcher_shared_workspace.py 2>&1 | grep -vE "^\s*$" | tail -40
echo "unittest exit: ${PIPESTATUS[0]}"
