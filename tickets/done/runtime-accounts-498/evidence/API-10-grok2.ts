// API-10g2 (DEC-010, 2.x): the approved adapter. The stand-in keeps sign-in and readings; an agent's own command runs the real program, which gets the
// loopback address and an invented key only after the adapter has checked GROK_AUTH_PATH and that the product removed the four credential variables.
import { offeredTools, startGrokLocalModel } from "./tests/support/grok-local-model.js";
const VARIABLES = ["XAI_API_KEY", "GROK_API_KEY", "GROK_AUTH_PROVIDER_ACCESS_TOKEN", "GROK_XAI_API_BASE_URL"];
it.runIf(process.env.RUN_GROK_VERSIONS_E2E === "1")("real Grok 2.x through Switch, Switch back and Remove", async () => {
  const kind = "grok_build", binary = process.env.PROBE_EXECUTABLE!, home = path.join(fake.root, ".grok");
  vi.stubEnv("GROK_DISABLE_AUTOUPDATER", "1");
  const model = await startGrokLocalModel("invented-local-model-only");
  const held: Array<() => void> = [];
  fs.mkdirSync(path.join(home, "skills", "fixture498"), { recursive: true });
  fs.writeFileSync(path.join(home, "skills", "fixture498", "SKILL.md"), "---\nname: fixture498\ndescription: Check the status of an invented parcel.\n---\nUse the fixture.");
  try {
    const version = run(binary, ["--version"], { cwd: fake.root, env: process.env, encoding: "utf8" }).trim();
    say("version", version);
    states.set("grok-version", /\d+\.\d+\.\d+/.exec(version)![0]);
    const added = await node.login(kind);
    for (const key of VARIABLES) vi.stubEnv(key, "invented");
    const folder = path.join(fake.dataDir, "agent-runtime-accounts", kind, added);
    const processLog = path.join(fake.stateDir, "real-programs");
    const standin = path.join(fake.binDir, "grok"), backup = path.join(fake.root, "stub", "grok");
    fs.mkdirSync(path.dirname(backup));
    fs.renameSync(standin, backup);
    fs.writeFileSync(standin, `#!/bin/sh
case "$PWD:$*" in
  "${fake.root}/workspace-"*agent*stdio*)
    [ "$HOME" = "${fake.root}" ] || exit 78
    case "\${GROK_AUTH_PATH-none}" in
      "${folder}/auth.json") test -z "${VARIABLES.map((v) => "${" + v + "+x}").join("")}" || exit 75; echo "added $$" >> "${processLog}" ;;
      none) echo "own $$" >> "${processLog}" ;;
      *) echo "unknown $$" >> "${processLog}"; exit 72 ;;
    esac
    unset GROK_API_KEY GROK_AUTH_PROVIDER_ACCESS_TOKEN
    export XAI_API_KEY=invented-local-model-only GROK_XAI_API_BASE_URL="${model.url}"
    exec "${binary}" "$@" ;;
esac
exec "${backup}" "$@"
`, { mode: 0o700 });
    await journey({ cli: "grok", kind, model: "grok-4.7", added, processLog, personal: ["fixture498"], local: grokModel(model, held) });
  } finally {
    held.forEach((release) => release());
    await model.close();
  }
}, 300_000);
