import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { create } from "tar";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GitHubAgentPackageInstaller } from "../../../src/agent-packages/installers/github-agent-package-installer.js";
import { normalizeGitHubRepositorySource } from "../../../src/integrations/github/github-repository-source.js";

describe("GitHubAgentPackageInstaller downloads through the GitHub client", () => {
  const SHA = "d".repeat(40);
  const source = normalizeGitHubRepositorySource("https://github.com/acme/private-pack");
  const roots: string[] = [];
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
  });

  /** A client fake that writes the archive of a package with one agent, in GitHub's layout (one top folder named by the revision). */
  const installerWith = () => {
    const appData = fs.mkdtempSync(path.join(os.tmpdir(), "agent-package-installer-"));
    roots.push(appData);
    const downloads: Array<{ owner: string; repo: string; revision: string; destination: string }> = [];
    const githubClient = {
      fetchRepositoryRevisionMetadata: vi.fn(async () => ({
        owner: "acme", repo: "private-pack", canonicalUrl: source.canonicalUrl, defaultBranch: "main", latestRevision: SHA,
      })),
      downloadArchive: vi.fn(async (owner: string, repo: string, revision: string, destination: string) => {
        downloads.push({ owner, repo, revision, destination });
        const upstream = path.join(appData, "upstream"), topFolder = `private-pack-${revision}`;
        fs.mkdirSync(path.join(upstream, topFolder, "agents", "helper"), { recursive: true });
        fs.writeFileSync(path.join(upstream, topFolder, "agents", "helper", "agent.md"), "agent");
        await create({ gzip: true, file: destination, cwd: upstream, portable: true }, [topFolder]);
      }),
    };
    const installer = new GitHubAgentPackageInstaller({
      githubClient,
      config: { getAppDataDir: () => appData },
    });
    return { installer, githubClient, downloads, appData };
  };

  it("installs the commit the client's metadata names, downloading it into the staging folder", async () => {
    const { installer, downloads, appData } = installerWith();
    const result = await installer.installPackage(source);
    expect(result).toMatchObject({ canonicalSourceUrl: source.canonicalUrl, defaultBranch: "main", installedRevision: SHA });
    expect(downloads).toHaveLength(1);
    expect(downloads[0]).toMatchObject({ owner: "acme", repo: "private-pack", revision: SHA });
    expect(downloads[0]!.destination.startsWith(path.join(appData, "agent-packages", ".staging"))).toBe(true);
    expect(path.basename(downloads[0]!.destination)).toBe("repository.tar.gz");
    expect(fs.existsSync(path.join(result.rootPath, "agents", "helper", "agent.md"))).toBe(true);
    expect(fs.readdirSync(path.join(appData, "agent-packages", ".staging"))).toEqual([]);
  });

  it("downloadRevision fetches exactly the given commit under the caller's folder", async () => {
    const { installer, downloads, appData } = installerWith();
    const target = path.join(appData, "capture");
    const root = await installer.downloadRevision(source, "e".repeat(40), target);
    expect(downloads).toEqual([{ owner: "acme", repo: "private-pack", revision: "e".repeat(40),
      destination: path.join(target, "download", "repository.tar.gz") }]);
    expect(fs.existsSync(path.join(root, "agents", "helper", "agent.md"))).toBe(true);
  });

  it("a failed download leaves no install and no staging", async () => {
    const { installer, githubClient, appData } = installerWith();
    githubClient.downloadArchive.mockRejectedValueOnce(new Error("GitHub rejected this node's GitHub token (expired or revoked). Reconnect GitHub on this node."));
    await expect(installer.installPackage(source)).rejects.toThrow("Reconnect GitHub");
    expect(fs.existsSync(installer.getManagedInstallDir(source.installKey))).toBe(false);
    expect(fs.readdirSync(path.join(appData, "agent-packages", ".staging"))).toEqual([]);
  });

  describe("extraction on Windows", () => {
    /** This process as a Windows node whose PATH starts with `tar.exe` running this script (none: no `tar.exe`). */
    const onWindows = (tarExe: string | null): { calls: () => string[] } => {
      const bin = fs.mkdtempSync(path.join(os.tmpdir(), "agent-package-installer-bin-"));
      roots.push(bin);
      const log = path.join(bin, "calls.txt");
      if (tarExe) fs.writeFileSync(path.join(bin, "tar.exe"), `#!/bin/sh\necho tar.exe >> "${log}"\n${tarExe}\n`, { mode: 0o755 });
      vi.stubEnv("PATH", `${bin}${path.delimiter}${process.env.PATH ?? ""}`);
      vi.spyOn(process, "platform", "get").mockReturnValue("win32");
      return { calls: () => fs.existsSync(log) ? fs.readFileSync(log, "utf-8").trim().split("\n") : [] };
    };

    it("extracts with Windows' own tar.exe", async () => {
      const { installer } = installerWith();
      const { calls } = onWindows('exec tar "$@"');
      const { rootPath } = await installer.installPackage(source);
      expect(calls()).toEqual(["tar.exe"]);
      expect(fs.existsSync(path.join(rootPath, "agents", "helper", "agent.md"))).toBe(true);
    });

    it("falls back to a tar on the PATH when there is no tar.exe", async () => {
      const { installer } = installerWith();
      onWindows(null);
      const { rootPath } = await installer.installPackage(source);
      expect(fs.existsSync(path.join(rootPath, "agents", "helper", "agent.md"))).toBe(true);
    });

    it("a tar.exe that fails ends the install; it is not tried again with tar", async () => {
      const { installer } = installerWith();
      onWindows("exit 2");
      await expect(installer.installPackage(source)).rejects.toThrow("archive extraction failed with exit code 2");
    });
  });
});
