import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sandboxFolders } from "../../../src/evaluation-instances/sandbox-folders.js";

/**
 * The folders rule of an evaluation instance's sandbox, on an invented home: what is closed, what is opened again by
 * name, and the links on the way. Not under `/tmp`, which the Linux form replaces as a whole.
 */

let root: string;
let home: string;
let data: string;

const at = (...parts: string[]): string => path.join(home, ...parts);
const file = (target: string, content = "", mode = 0o600): string => {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, { mode });
  return target;
};
const folder = (target: string): string => { fs.mkdirSync(target, { recursive: true }); return target; };
const link = (name: string, target: string): void => { folder(path.dirname(name)); fs.symlinkSync(target, name); };
const sorted = (list: readonly string[]): string[] => [...list].sort();

const rule = (overrides: Partial<Parameters<typeof sandboxFolders>[0]> = {}) => sandboxFolders({
  system: "darwin", home, dataFolder: data, temporaryFolder: path.join(root, "temporary"),
  workspaces: [], packages: [], env: {}, programFiles: [],
  program: { execPath: "/usr/bin/true", serverFile: "/usr/lib/none/app.js", electron: false },
  ...overrides,
});

beforeEach(() => {
  root = fs.realpathSync(fs.mkdtempSync("/var/tmp/sandbox-folders-test-"));
  home = folder(path.join(root, "home"));
  data = folder(at(".autobyteus", "server-data"));
  folder(path.join(root, "temporary"));
  file(at("projects", "shop", "f"));
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

describe("what the sandbox closes", () => {
  it("is the home folder's visible entries, AutoByteus data, and registered workspaces outside the home folder", () => {
    file(at("loose.txt"));
    for (const open of ["Library", "Applications", "snap", "go"]) folder(at(open));
    folder(at(".config"));
    const outside = folder(path.join(root, "elsewhere", "workspace"));
    const nodeData = folder(path.join(root, "node-data"));

    const { closed, openedAgain, closedAgain } = rule({
      dataFolder: nodeData,
      workspaces: [outside, at("projects", "shop"), "/", path.join(root, "missing")],
    });

    expect(sorted(closed)).toEqual(sorted([at("projects"), at("loose.txt"), at(".autobyteus"), nodeData, outside]));
    expect(openedAgain).toEqual([]);
    expect(closedAgain).toEqual([]);
  });

  it("is named by real path, so a home entry that is a link closes what it leads to", () => {
    const real = folder(path.join(root, "disk", "repositories"));
    link(at("code"), real);
    expect(rule().closed).toContain(real);
  });
});

describe("what the sandbox opens again", () => {
  it("is the packages given to the start, also through a link, which then works too", () => {
    folder(at("pkgs", "real", "agents"));
    link(at("pkgs", "link"), "real");

    const { openedAgain, links } = rule({ packages: [at("pkgs", "link")] });

    expect(openedAgain).toEqual([at("pkgs", "real")]);
    expect(links).toEqual([{ path: at("pkgs", "link"), target: "real" }]);
  });

  it("is the tool folders of PATH and of names ending in _HOME or GOPATH, a bin with what lies beside it", () => {
    file(at("tools", "v2", "bin", "mytool"), "", 0o700);
    link(at("tools", "current"), "v2");
    file(at("bin", "homebin"), "", 0o700);
    for (const each of [at("jdk", "install"), at("gopath")]) folder(each);
    const runtimes = folder(path.join(data, "agent-runtimes"));
    folder(path.join(runtimes, "bin"));

    const { openedAgain, links } = rule({ env: {
      PATH: [at("tools", "current", "bin"), at("bin"), path.join(runtimes, "bin"), at("missing"), "relative/bin"].join(":"),
      JAVA_HOME: at("jdk", "install"), GOPATH: at("gopath"),
    } });

    // A `bin` directly in the home folder is opened alone: the folder above is the home folder.
    expect(sorted(openedAgain)).toEqual(sorted([at("tools", "v2"), at("bin"), runtimes, at("jdk", "install"), at("gopath")]));
    expect(links).toEqual([{ path: at("tools", "current"), target: "v2" }]);
  });

  it("is never the home folder, a data folder, or a folder a setting only mentions", () => {
    const { openedAgain } = rule({
      env: {
        PATH: [home, data, at(".autobyteus")].join(":"), NODE_HOME: "/", PWD: at("projects", "shop"),
        DB_NAME: file(at(".autobyteus", "db", "production.db")),
      },
      packages: [home, at(".autobyteus")],
    });
    expect(openedAgain).toEqual([]);
  });

  it("is the files a setting names, with a program's folder", () => {
    const certificate = file(at("certs", "company.pem"), "cert");
    file(at("certs", "key"), "key");
    const codex = file(at("apps", "codex", "codex"), "", 0o700);
    const agy = file(at("apps", "agy", "bin", "agy"), "", 0o700);

    const { openedAgain } = rule({
      env: { NODE_EXTRA_CA_CERTS: certificate, CODEX_APP_SERVER_COMMAND: codex },
      programFiles: [agy, "agy"],
    });

    expect(sorted(openedAgain)).toEqual(sorted([certificate, codex, at("apps", "codex"), agy, at("apps", "agy")]));
  });

  it("is what the settings in the home folder link to, directly or one folder down, and no deeper", () => {
    const gitconfig = file(at("dotfiles", "gitconfig"));
    const nvim = folder(at("dotfiles", "nvim"));
    const deep = file(at("dotfiles", "private"));
    link(at(".gitconfig"), "dotfiles/gitconfig");
    link(at(".config", "nvim"), nvim);
    link(at(".config", "tool", "commands", "one"), deep);
    link(at(".autobyteus", "linked"), at("projects", "shop"));

    expect(sorted(rule().openedAgain)).toEqual(sorted([gitconfig, nvim]));
  });

  it("is this node's program and the outermost folder of its server that holds a node_modules", () => {
    const execPath = file(at("runtime", "bin", "node"), "", 0o700);
    const serverFile = file(at("source", "app", "server", "dist", "app.js"));
    for (const each of [at("source", "app", "node_modules"), at("source", "app", "server", "node_modules")]) folder(each);
    // A stray one in the closed folder itself must not open all of it.
    folder(at("source", "node_modules"));

    const { openedAgain, closedAgain } = rule({ program: { execPath, serverFile, electron: false } });

    expect(sorted(openedAgain)).toEqual(sorted([at("runtime"), at("source", "app")]));
    expect(closedAgain).toEqual([]);
  });

  it("is a whole checkout that lies directly in the home folder, when it is a pnpm workspace", () => {
    const serverFile = file(at("checkout", "server", "dist", "app.js"));
    for (const each of [at("checkout", "node_modules"), at("checkout", "server", "node_modules")]) folder(each);
    file(at("checkout", "pnpm-workspace.yaml"));

    const { openedAgain } = rule({ program: { execPath: "/usr/bin/true", serverFile, electron: false } });

    expect(openedAgain).toEqual([at("checkout")]);
  });

  it("stops at the server's own checkout: never a folder of projects around it, a pnpm workspace or not", () => {
    // As a worktree inside a folder of projects that has a `node_modules` and a workspace file of its own.
    const checkout = at("org", "worktrees", "one");
    const serverFile = file(path.join(checkout, "server", "dist", "app.js"));
    for (const each of [at("org"), at("org", "worktrees"), checkout, path.join(checkout, "server")]) {
      folder(path.join(each, "node_modules"));
    }
    for (const each of [at("org"), checkout]) file(path.join(each, "pnpm-workspace.yaml"));
    file(at("org", "private-project", "f"));

    const { openedAgain } = rule({ program: { execPath: "/usr/bin/true", serverFile, electron: false } });

    expect(openedAgain).toEqual([checkout]);
  });

  it("opens nothing around a packaged app for its server, which lies in the program's folder", () => {
    // As an app built inside a checkout: the checkout stays closed.
    const contents = at("code", "checkout", "out", "App.app", "Contents");
    const execPath = file(path.join(contents, "MacOS", "App"), "", 0o700);
    const serverFile = file(path.join(contents, "Resources", "server", "dist", "app.js"));
    for (const each of [at("code", "checkout"), path.join(contents, "Resources", "server")]) {
      folder(path.join(each, "node_modules"));
    }

    const { openedAgain } = rule({ program: { execPath, serverFile, electron: true } });

    expect(openedAgain).toEqual([contents]);
  });

  it("is the added runtime accounts of the node", () => {
    const accounts = folder(path.join(data, "agent-runtime-accounts"));
    expect(rule().openedAgain).toEqual([accounts]);
  });

  it("closes a source-run node's data once more inside its own program folder, and opens its accounts in it again", () => {
    const worktree = at("code", "worktree");
    const serverFile = file(path.join(worktree, "server", "dist", "app.js"));
    folder(path.join(worktree, "node_modules"));
    const inside = folder(path.join(worktree, ".autobyteus", "development", "server-data"));
    const accounts = folder(path.join(inside, "agent-runtime-accounts"));
    const program = { execPath: "/usr/bin/true", serverFile, electron: false };

    const { openedAgain, closedAgain, openedOnceMore } = rule({ dataFolder: inside, program });

    expect(sorted(openedAgain)).toEqual(sorted([worktree, accounts]));
    expect(closedAgain).toEqual([inside]);
    expect(openedOnceMore).toEqual([accounts]);
    // A server that runs from its data folder itself can't have it closed.
    expect(rule({ dataFolder: path.join(worktree, "server"), program }).closedAgain).toEqual([]);
  });
});

describe("the folders rule for an instance started inside an instance, and on Linux", () => {
  it("opens a package from another instance's work folder, which the Mac closes by its name", () => {
    const outer = folder(path.join(root, "temporary", "autobyteus-evaluation-n-ei_00000000aa", "work", "pkg"));
    expect(rule({ packages: [outer] }).openedAgain).toEqual([outer]);
    expect(rule().openedAgain).toEqual([]);
  });

  it("replaces the temporary folders on Linux and opens what is needed from them", () => {
    const temporary = path.join(root, "temporary");
    const package_ = folder(path.join(temporary, "work", "pkg"));
    const agent = file(path.join(temporary, "ssh", "agent.sock"));
    const nodeData = folder(path.join(temporary, "node-data"));

    const { hidden, closed, openedAgain } = rule({
      system: "linux", dataFolder: nodeData, packages: [package_], env: { SSH_AUTH_SOCK: agent, PATH: temporary },
    });

    expect(sorted(hidden)).toEqual(sorted([fs.realpathSync("/tmp"), temporary]));
    // `bwrap` would create a closed path inside a replaced folder, and the whole folder is never opened again.
    expect(closed).not.toContain(nodeData);
    expect(openedAgain).toEqual(expect.arrayContaining([package_, path.dirname(agent)]));
    expect(openedAgain).not.toContain(temporary);
  });
});
