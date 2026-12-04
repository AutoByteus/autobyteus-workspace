"""API-08b: what `autobyteus-docker status` prints for two nodes, against the fake Docker (no daemon).
Shows that the hint's step "run autobyteus-docker status to find its node name (the one with port N)" is possible."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(sys.argv[1]) / "scripts" / "tests"))
from test_public_docker_launcher_shared_workspace import fake_docker_environment, run_launcher, write_node_state, write_fake_container  # noqa: E402
with fake_docker_environment() as env:
    for name in ("autobyteus-server-0", "autobyteus-server-1"):
        write_node_state(env, name, name)
        write_fake_container(env, name, name)
    print(run_launcher(env, "status").stdout)
