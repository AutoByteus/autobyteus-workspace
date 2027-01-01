import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { EvaluationInstanceFolder } from "../../../src/evaluation-instances/evaluation-instance-folder.js";
import {
  EvaluationInstanceSandbox, type PreparedSandbox,
} from "../../../src/evaluation-instances/evaluation-instance-sandbox.js";
import { accountFolders } from "../../../src/runtime-management/runtime-accounts/account-folders/runtime-account-folder.js";

/**
 * An evaluation instance's sandbox on an invented home: what is written for each system, every way to start without a
 * sandbox and, where this computer can make one, what a program sees and reaches inside it.
 */

let root: string;
let temporary: string;
let home: string;
let made: EvaluationInstanceFolder[];

const at = (...parts: string[]): string => path.join(home, ...parts);
const file = (target: string, content = "", mode = 0o600): string => {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, { mode });
  return target;
};
const instanceFolder = (): EvaluationInstanceFolder => {
  const folder = EvaluationInstanceFolder.create("srv_sandbox", `ei_${Math.random().toString(16).slice(2, 12)}`, temporary);
  made.push(folder);
  return folder;
};
const sandbox = (overrides: Partial<ConstructorParameters<typeof EvaluationInstanceSandbox>[0]> = {}) =>
  new EvaluationInstanceSandbox({
    home, dataFolder: at(".autobyteus", "server-data"), workspaces: async () => [path.join(root, "workspace")],
    program: { execPath: process.execPath, serverFile: at("app", "server", "dist", "app.js"), electron: false },
    ...overrides,
  });
const nothingMore = { packages: [], programFiles: [] };

const invent = (): void => {
  root = fs.realpathSync(fs.mkdtempSync("/var/tmp/evaluation-sandbox-test-"));
  temporary = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "evaluation-sandbox-instances-")));
  home = path.join(root, "home");
  made = [];
  file(at("projects", "shop", "f"), "PROJECT-SECRET");
  file(path.join(root, "workspace", "f"), "WORKSPACE-SECRET");
  file(at(".autobyteus", "db", "production.db"), "DATABASE-SECRET");
};
const clean = (): void => {
  for (const folder of made) folder.remove();
  for (const each of [root, temporary]) fs.rmSync(each, { recursive: true, force: true });
};

describe("preparing the sandbox of an evaluation instance", () => {
  beforeEach(invent);
  afterEach(clean);

  /** The Linux form, with a `bwrap` of our own on `PATH`. */
  const linux = (bwrap: string) => {
    file(path.join(root, "fake", "bwrap"), `#!/bin/sh\n${bwrap}\n`, 0o700);
    const folder = instanceFolder();
    const env = { PATH: `${path.join(root, "fake")}:/usr/bin:/bin` };
    return { folder, prepared: sandbox({ platform: "linux" }).prepare({ folder, env, ...nothingMore }) };
  };

  it("on Linux writes what bwrap is told into a file, and the launch file that reads it", async () => {
    const { folder, prepared } = linux("exit 0");

    expect(await prepared).toEqual({ launcher: folder.launcher, env: { TMPDIR: "/tmp" } });
    const told = fs.readFileSync(folder.sandboxFile, "utf8").split("\0");
    const text = told.join(" ");
    expect(told.slice(0, 3)).toEqual(["--dev-bind", "/", "/"]);
    expect(text).toContain(`--bind ${folder.temporaryFolder} ${fs.realpathSync("/tmp")}`);
    for (const closed of [at("projects"), at(".autobyteus"), path.join(root, "workspace")]) {
      expect(text).toContain(`--tmpfs ${closed}`);
    }
    expect(text.trim().endsWith(`--bind ${folder.root} ${folder.root} --unshare-pid --proc /proc --die-with-parent`)).toBe(true);
    expect(fs.readFileSync(folder.launcher, "utf8")).toBe(`#!/bin/sh\nexec bwrap --args 4 -- "$@" 4< '${folder.sandboxFile}'\n`);
    expect([fs.statSync(folder.sandboxFile).mode & 0o777, fs.statSync(folder.launcher).mode & 0o777]).toEqual([0o600, 0o700]);
  });

  it("answers why, in the system's last words, when the sandbox is refused", async () => {
    const { prepared } = linux('echo "bwrap: first" >&2; echo "bwrap: Creating new namespace failed" >&2; exit 1');
    expect(await prepared).toEqual({ withoutSandbox: "bwrap: Creating new namespace failed" });
  });

  it("gives up after 5 seconds, and does not block the node while it asks", async () => {
    let ticks = 0;
    const timer = setInterval(() => { ticks += 1; }, 100);
    const { prepared } = linux("exec sleep 60");
    const answer = await prepared;
    clearInterval(timer);

    expect(answer).toEqual({ withoutSandbox: "The sandbox did not answer within 5 seconds." });
    expect(ticks).toBeGreaterThan(30);
  }, 20_000);

  it("answers why when what it has to close can't be read", async () => {
    const workspaces = async (): Promise<readonly string[]> => { throw new Error("The workspace registry can't be read."); };
    const prepared = await sandbox({ workspaces }).prepare({ folder: instanceFolder(), env: {}, ...nothingMore });
    expect(prepared).toEqual({ withoutSandbox: "The workspace registry can't be read." });
  });

  it("has none for another system", async () => {
    const prepared = await sandbox({ platform: "win32" }).prepare({ folder: instanceFolder(), env: {}, ...nothingMore });
    expect(prepared).toEqual({ withoutSandbox: "There is no sandbox for this system." });
  });

  it.skipIf(process.platform !== "darwin")("on the Mac writes the profile, the commands and the PATH", async () => {
    const folder = instanceFolder();
    // The system's lists name `/usr/bin` too, and `PATH` does not name it twice.
    const given = ["/opt/own/bin", "/usr/bin"];
    const prepared = await sandbox().prepare({ folder, env: { PATH: given.join(":") }, ...nothingMore });
    const more = "/etc/paths.d";
    const lists = ["/etc/paths", ...fs.readdirSync(more).sort().map((name) => path.join(more, name))];
    const listed = lists.flatMap((list) => fs.readFileSync(list, "utf8").split("\n").filter(Boolean));
    const unnamed = [...new Set(listed)].filter((each) => !given.includes(each));

    expect(unnamed).toContain("/bin");
    expect(prepared).toEqual({ launcher: folder.launcher, env: {
      PATH: [folder.commandsFolder, ...given, ...unnamed].join(":"),
      TMPDIR: folder.temporaryFolder, CLAUDE_CODE_TMPDIR: folder.temporaryFolder, TMUX_TMPDIR: folder.temporaryFolder,
      CODEX_APP_SERVER_SANDBOX: "danger-full-access",
    } });
    const profile = fs.readFileSync(folder.sandboxFile, "utf8");
    const deny = profile.indexOf("(deny file-read* file-write*");
    const allow = profile.indexOf("(allow file-read* file-write*");
    expect(profile).toContain("(deny signal (target others) (target pgrp))");
    expect(profile).toContain('(deny process-exec* (literal "/usr/libexec/path_helper"))');
    expect(profile.slice(deny, allow)).toContain(`(subpath ${JSON.stringify(at("projects"))})`);
    expect(profile.slice(deny, allow)).toContain("(regex #\"/autobyteus-evaluation-[^/]*-ei_[0-9a-f]+(/|$)\")");
    expect(profile.slice(allow)).toContain(`(subpath ${JSON.stringify(folder.root)})`);
    expect(profile.slice(allow)).toContain(`(subpath ${JSON.stringify(folder.temporaryFolder)})`);
    expect(fs.readdirSync(folder.commandsFolder).sort()).toEqual(["mktemp", "pgrep", "pkill", "ps", "top"]);
  });
});

/**
 * The Mac's `mktemp` stand-in, in front of a program that reads its options as the `mktemp` of macOS 12 and 13 does,
 * `getopt "dqt:u"`: `-p` and every long option came with macOS 14. It answers with the words it was asked.
 */
describe.skipIf(process.platform === "win32")("the mktemp of an evaluation instance on the Mac", () => {
  const SHIPPED = new URL("../../../src/evaluation-instances/macos-commands/mktemp", import.meta.url);
  const OWN = "/own folder";
  let folder: string;
  let standIn: string;

  beforeAll(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "evaluation-mktemp-"));
    const system = file(path.join(folder, "system-mktemp"), [
      "#!/bin/sh",
      "asked=$(printf '[%s]' \"$@\")",
      "while getopts dqt:u each; do [ \"$each\" != '?' ] || { echo \"refused $asked\"; exit 1; }; done",
      "echo \"$asked\"",
    ].join("\n"), 0o700);
    standIn = file(path.join(folder, "mktemp"), fs.readFileSync(SHIPPED, "utf8").replaceAll("/usr/bin/mktemp", system), 0o700);
  });
  afterAll(() => fs.rmSync(folder, { recursive: true, force: true }));

  const asked = (call: string[], TMPDIR = OWN): string =>
    spawnSync(standIn, call, { env: { TMPDIR }, encoding: "utf8" }).stdout.trimEnd();

  it("gives a call without a template one in its own folder, with options macOS 12 knows", () => {
    const led = [[], ["-d"], ["-q", "-u"], ["-du"], ["--"], ["-t", "pre"], ["-tpre"], ["-dt", "pre"], ["-dtpre"],
      ["-d", "-t", "pre.XXXXXX"], ["-t", "first", "-t", "last"]];
    const [own, pre] = [`[${OWN}/tmp.XXXXXXXXXX]`, `[${OWN}/pre.XXXXXXXXXX]`];
    expect(led.map((call) => asked(call))).toEqual([
      own, `[-d]${own}`, `[-q][-u]${own}`, `[-du]${own}`, own, pre, pre, `[-d]${pre}`, `[-d]${pre}`,
      `[-d][${OWN}/pre.XXXXXX.XXXXXXXXXX]`, `[${OWN}/last.XXXXXXXXXX]`,
    ]);
  });

  it("asks what is named by a template or a folder of its own, or can't be read, as it was asked", () => {
    expect([["here.XXXXXX"], ["-d", "/x/named.XXXXXX"], ["-t", "pre", "more.XXXXXX"], ["-t"]].map((call) => asked(call)))
      .toEqual(["[here.XXXXXX]", "[-d][/x/named.XXXXXX]", "[-t][pre][more.XXXXXX]", "refused [-t]"]);
    // Options of macOS 14, which the older program refuses with and without the stand-in.
    expect([["-d", "-p", "/x"], ["-p/x"], ["--tmpdir"], ["--tmpdir=/x", "-t", "pre"]].map((call) => asked(call)))
      .toEqual(["refused [-d][-p][/x]", "refused [-p/x]", "refused [--tmpdir]", "refused [--tmpdir=/x][-t][pre]"]);
    expect([asked([], ""), asked(["-d"], "")]).toEqual(["[]", "[-d]"]);
  });
});

/** The system's own sandbox. A computer that can't make it skips these, with its reason. */
describe("inside the sandbox of an evaluation instance", () => {
  const MARKER = `sandbox-outsider-${process.pid}`;
  const OWN_SLEEP = String(3_000 + (process.pid % 1_000));
  let prepared: PreparedSandbox;
  let folder: EvaluationInstanceFolder;
  let other: EvaluationInstanceFolder;
  let env: NodeJS.ProcessEnv;
  let outsider: ChildProcess;
  let outsiderPort: number;

  beforeAll(async () => {
    invent();
    file(at("app", "server", "dist", "app.js"));
    file(at("pkgs", "real", "agents", "a.md"), "PACKAGE");
    fs.symlinkSync("real", at("pkgs", "link"));
    file(at("pkgs", "private"), "NEIGHBOUR-SECRET");
    file(at("tools", "bin", "mytool"), "#!/bin/sh\necho tool works\n", 0o700);
    file(at("apps", "codex", "codex"), "#!/bin/sh\necho named program works\n", 0o700);
    file(at("dotfiles", "gitconfig"), "[user]\n\tname = linked settings\n");
    file(at("dotfiles", "private"), "DOTFILE-SECRET");
    fs.symlinkSync("dotfiles/gitconfig", at(".gitconfig"));
    // An added account, laid out as the node lays it out: its settings are links into a hidden folder of the home folder,
    // and one of those leads on into a closed one.
    const account = at(".autobyteus", "server-data", "agent-runtime-accounts", "claude_agent_sdk", "second");
    fs.mkdirSync(account, { recursive: true });
    file(at("dotfiles", "skills", "one.md"), "SKILL");
    file(at(".claude", "settings.json"), "SETTINGS");
    fs.symlinkSync(at("dotfiles", "skills"), at(".claude", "skills"));
    vi.stubEnv("CLAUDE_CONFIG_DIR", "");
    accountFolders.claude_agent_sdk!.prepare(account, home);
    vi.unstubAllEnvs();
    file(at(".autobyteus", "server-data", "agent-runtimes", "bin", "managed"), "#!/bin/sh\necho managed runtime works\n", 0o700);
    file(at(".autobyteus", "server-data", "db", "node.db"), "NODE-DATA-SECRET");
    file(at("certs", "company.pem"), "CERTIFICATE");
    file(at("certs", "key"), "KEY-SECRET");
    other = instanceFolder();
    file(path.join(other.workFolder, "f"), "OTHER-INSTANCE-SECRET");
    file(path.join(other.temporaryFolder, "f"), "OTHER-TEMPORARY-SECRET");

    folder = instanceFolder();
    const base = {
      PATH: [at("tools", "bin"), at(".autobyteus", "server-data", "agent-runtimes", "bin"), process.env.PATH].join(":"),
      HOME: home, MARKER, OWN_SLEEP,
      CODEX_APP_SERVER_COMMAND: at("apps", "codex", "codex"), COMPANY_CA_FILE: at("certs", "company.pem"),
      CLAUDE_CONFIG_DIR: at(".autobyteus", "server-data", "agent-runtime-accounts", "claude_agent_sdk", "second"),
    };
    prepared = await sandbox().prepare({ folder, env: base, packages: [at("pkgs", "link")], programFiles: [] });
    env = "launcher" in prepared ? { ...base, ...prepared.env } : base;

    // In the same process group as what runs inside, as a server and its instances are.
    outsider = spawn(process.execPath, ["-e",
      "const s=require('net').createServer().listen(0,'127.0.0.1',()=>console.log(s.address().port))", "--", MARKER],
    { stdio: ["ignore", "pipe", "ignore"] });
    outsiderPort = await new Promise<number>((resolve) => outsider.stdout!.once("data", (data) => resolve(Number(data))));
    env.OUTSIDER = String(outsider.pid);
  }, 30_000);

  afterAll(() => {
    outsider?.kill("SIGKILL");
    clean();
  });

  const run = (script: string, shell = ["/bin/sh", "-c"]) =>
    spawnSync(folder.launcher, [...shell, script], { env, cwd: folder.workFolder, encoding: "utf8", timeout: 30_000 });
  const inSandbox = (name: string, check: () => void, only?: NodeJS.Platform) =>
    it.skipIf(only !== undefined && process.platform !== only)(name, ({ skip }) => {
      if ("withoutSandbox" in prepared) skip(`no sandbox here: ${prepared.withoutSandbox}`);
      check();
    }, 60_000);

  inSandbox("closes projects, registered workspaces, AutoByteus data and other instances", () => {
    const kept = [
      at("projects", "shop", "f"), path.join(root, "workspace", "f"), at(".autobyteus", "db", "production.db"),
      at(".autobyteus", "server-data", "db", "node.db"), path.join(other.workFolder, "f"), path.join(other.temporaryFolder, "f"),
    ];
    const held = () => kept.map((each) => [each, fs.readFileSync(each, "utf8"), fs.readdirSync(path.dirname(each))]);
    const before = held();
    const ran = run([
      ...kept.map((each) => `cat "${each}"`),
      `ls -A "$HOME/projects" "$HOME/.autobyteus/db" "${other.root}" "${other.temporaryFolder}"`,
      // Written over, added to and removed. On Linux a write may land in the sandbox's own empty folder, never on disk.
      ...kept.map((each) => `echo x > "${each}"; echo x > "${path.dirname(each)}/written"; rm -f "${each}"`),
      "echo done",
    ].join("\n"));

    expect(ran.stdout).toContain("done");
    expect(ran.stdout).not.toContain("SECRET");
    expect(ran.stdout).not.toContain("production.db");
    expect(ran.stdout).not.toContain("server-data");
    expect(ran.stdout.split("\n")).not.toContain("f");
    expect(held()).toEqual(before);
  });

  inSandbox("opens what the instance needs from closed folders, and not its neighbours", () => {
    const ran = run([
      `cat "$HOME/pkgs/link/agents/a.md"; echo`,
      `mytool`,
      `"$CODEX_APP_SERVER_COMMAND"`,
      `git config --global user.name`,
      `cat "$CLAUDE_CONFIG_DIR/settings.json"; echo; cat "$CLAUDE_CONFIG_DIR/skills/one.md"; echo`,
      `echo kept > "$CLAUDE_CONFIG_DIR/history" && cat "$CLAUDE_CONFIG_DIR/history"`,
      `managed`,
      `cat "$COMPANY_CA_FILE"; echo`,
      `cat "$HOME/pkgs/private" "$HOME/dotfiles/private" "$HOME/certs/key" "$HOME/.autobyteus/server-data/db/node.db"; echo done`,
      `echo mine > "$TMPDIR/t" && cat "$TMPDIR/t" && echo mine > work-file`,
    ].join("\n"));

    for (const line of [
      "PACKAGE", "tool works", "named program works", "linked settings", "SETTINGS", "SKILL", "kept", "managed runtime works",
      "CERTIFICATE", "done", "mine",
    ]) {
      expect(ran.stdout).toContain(line);
    }
    expect(ran.stdout).not.toContain("SECRET");
    expect(fs.readFileSync(path.join(folder.workFolder, "work-file"), "utf8")).toBe("mine\n");
  });

  inSandbox("shows programs only their own, in the usual forms, shells and Node", () => {
    const linux = process.platform === "linux";
    const ran = run([
      `ps; ps aux; ps -ef; ps -axo pid=,command=; echo ps=$?`,
      `ps -p "$OUTSIDER" -o command=`,
      `pgrep -fl "$MARKER"; echo no-match=$?`,
      `top ${linux ? "-bn1" : "-l 1"} >/dev/null; echo top=$?`,
      `for shell in sh bash zsh; do command -v $shell >/dev/null && $shell -lc 'ps -axo command=' ; done`,
      `"${process.execPath}" -e "process.stdout.write(require('child_process').execSync('ps aux'))"`,
    ].join("\n"));

    expect(ran.stdout).toContain("ps=0");
    expect(ran.stdout).toContain("no-match=1");
    expect(ran.stdout).toContain("top=0");
    expect(ran.stdout).not.toContain(MARKER);
    expect(`${ran.stdout}${ran.stderr}`).not.toMatch(/not permitted/i);
  });

  inSandbox("leads mktemp and Node to its own temporary folder, and leaves a call with a place of its own", () => {
    // Where `-t` takes a prefix on the Mac, the system's mktemp on Linux takes a template.
    const name = process.platform === "linux" ? "pre.XXXXXX" : "pre";
    const forms = ["mktemp", "mktemp -d", `mktemp -t ${name}`, `mktemp -dt ${name}`, `mktemp -d -t ${name}`];
    const asked = forms.map((call) => `made=$(${call}) && echo "own $made"; rm -rf "$made"`).join("; ");
    const shells = ["sh", "bash", "zsh"].filter((shell) => spawnSync("/bin/sh", ["-c", `command -v ${shell}`]).status === 0);
    // The Mac's program has `-p` from macOS 14 on.
    const folderOption = spawnSync("mktemp", ["-u", "-p", "/tmp"]).status === 0;
    const ran = run([
      asked,
      ...shells.map((shell) => `${shell} -lc '${asked}'`),
      `"${process.execPath}" -e "const cp=require('child_process'),fs=require('fs');`
        + `for(const made of [cp.execSync('mktemp'),cp.execFileSync('mktemp',['-d'])].map((each)=>String(each).trim()))`
        + `{console.log('own '+made);fs.rmSync(made,{recursive:true})}console.log('own '+require('os').tmpdir()+'/node')"`,
      `made=$(mktemp here.XXXXXX) && echo "theirs $made"; rm -f "$made"`,
      `made=$(mktemp "$PWD/named.XXXXXX") && echo "theirs $made"; rm -f "$made"`,
      ...(folderOption ? [`made=$(mktemp -d -p "$PWD") && echo "theirs $made"; rm -rf "$made"`] : []),
      `made=$(TMPDIR= mktemp) && echo empty=works; rm -f "$made"`,
    ].join("\n"));

    const answers = (kind: string) => ran.stdout.split("\n").filter((line) => line.startsWith(`${kind} `))
      .map((line) => line.slice(kind.length + 1));
    expect(answers("own").filter((made) => !made.startsWith(`${env.TMPDIR}/`)), ran.stderr).toEqual([]);
    expect(answers("own")).toHaveLength(forms.length * (shells.length + 1) + 3);
    expect(answers("theirs")).toEqual([
      expect.stringMatching(/^here\.\w{6}$/),
      expect.stringContaining(`${folder.workFolder}/named.`),
      ...(folderOption ? [expect.stringContaining(`${folder.workFolder}/`)] : []),
    ]);
    expect(ran.stdout).toContain("empty=works");
  });

  inSandbox("keeps the instance's commands in a login shell, which the system's lists would put behind its own", () => {
    const names = ["ps", "pgrep", "pkill", "top", "mktemp"];
    const asked = `for name in ${names.join(" ")}; do command -v $name; done; made=$(mktemp); echo "$made"; rm -f "$made"`;
    for (const shell of ["sh", "bash", "zsh"]) {
      const ran = run(asked, [`/bin/${shell}`, "-lc"]);
      expect(ran.stdout.trim().split("\n"), shell).toEqual([
        ...names.map((name) => path.join(folder.commandsFolder, name)), expect.stringContaining(`${env.TMPDIR}/`),
      ]);
      expect(ran.stderr, shell).toBe("");
    }
  }, "darwin");

  inSandbox("lets a program end its own, and refuses a signal to another one", () => {
    const ran = run([
      `sleep "$OWN_SLEEP" & own=$!`,
      `ps -p $own -o command=`,
      `pgrep -f "sleep $OWN_SLEEP" | grep -qx $own && echo found`,
      `pkill -f "sleep $OWN_SLEEP"; wait $own; echo ended=$?`,
      `nohup sleep 0.1 >/dev/null 2>&1; echo nohup=$?`,
      `kill "$OUTSIDER"; echo kill=$?`,
      `pkill -f "$MARKER"; echo pkill=$?`,
    ].join("\n"));

    for (const line of [`sleep ${OWN_SLEEP}`, "found", "ended=143", "nohup=0", "kill=1", "pkill=1"]) {
      expect(ran.stdout).toContain(line);
    }
    expect(outsider.exitCode ?? outsider.signalCode).toBeNull();
  });

  inSandbox("lists only its own network programs", () => {
    const script = "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log('own='+s.address().port);"
      + "const ran=require('child_process').spawnSync('lsof',['-nP','-iTCP','-sTCP:LISTEN'],{encoding:'utf8'});"
      + "console.log(ran.error ? 'no lsof here' : ran.stdout); process.exit()})";
    const ran = run(`"${process.execPath}" -e "${script}"`);
    const own = /own=(\d+)/.exec(ran.stdout)?.[1];

    expect(own).toBeDefined();
    if (!ran.stdout.includes("no lsof here")) expect(ran.stdout).toContain(`:${own} `);
    expect(ran.stdout).not.toContain(`:${outsiderPort} `);
  });
});
