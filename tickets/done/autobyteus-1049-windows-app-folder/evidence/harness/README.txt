Copies of the throwaway test scripts (branch e2e/1049-app-folder, deleted after the round).
They run only on GitHub-hosted windows-2025 runners and change those machines (accounts, registry, WSL).
Workflow: e2e-1049.yml. One job per case: e2e/run.ps1 -Script <name> -Variant <variant>.
These are the final versions. Each case log names the harness commit it ran with; the changes between
versions were fixes to the checks and helpers, listed in ../../api-e2e-revision-record.md.
