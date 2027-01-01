/**
 * The path someone types to install an application: what it is, and why one that cannot be installed is refused. Real
 * files, folders, links and a pipe in a temp folder. The unreadable cases are skipped when the test runs as root, which
 * may read everything.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { APPLICATION_PACKAGE_MAX_BYTES } from "../../../src/application-packages/installers/application-package-archive-installer.js";
import { requireApplicationPackageFolder, resolveApplicationImportPath } from "../../../src/application-packages/services/application-import-path.js";

const posix = process.platform !== "win32";
const canBeRefusedByPermissions = posix && process.getuid?.() !== 0;

let folder: string;
const locked: string[] = [];
beforeEach(async () => { folder = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "import-path-"))); });
afterEach(async () => {
  for (const target of locked.splice(0)) await fs.chmod(target, 0o700);
  await fs.rm(folder, { recursive: true, force: true });
});

const inFolder = (name: string) => path.join(folder, name);
const file = async (name: string, bytes = 1) => {
  const target = inFolder(name);
  await fs.writeFile(target, "");
  await fs.truncate(target, bytes);
  return target;
};
const lock = async (target: string) => {
  await fs.chmod(target, 0o000);
  locked.push(target);
  return target;
};
const refusal = async (source: string, message: string) => {
  await expect(resolveApplicationImportPath(source)).rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED", message });
};
const notAPackageFile = (name: string) =>
  `${name} is not a .tar.gz file. Enter the path of a .tar.gz application file or of an application folder.`;

describe("resolveApplicationImportPath", () => {
  it("says a .tar.gz or .tgz file is a file and a folder is a folder, following links", async () => {
    for (const name of ["todo-1.0.0.tar.gz", "todo.tgz"]) {
      const target = await file(name);
      await expect(resolveApplicationImportPath(target)).resolves.toEqual({ kind: "file", path: target });
    }
    const packageFolder = inFolder("package");
    await fs.mkdir(packageFolder);
    await expect(resolveApplicationImportPath(`${packageFolder}/`)).resolves.toEqual({ kind: "folder", path: packageFolder });
    await fs.symlink(packageFolder, inFolder("to-folder"));
    await expect(resolveApplicationImportPath(inFolder("to-folder"))).resolves.toEqual({ kind: "folder", path: inFolder("to-folder") });
    await fs.symlink(inFolder("todo.tgz"), inFolder("latest.tar.gz"));
    await expect(resolveApplicationImportPath(inFolder("latest.tar.gz"))).resolves.toEqual({ kind: "file", path: inFolder("latest.tar.gz") });
  });

  it("asks for an absolute path for a path that is not one", async () => {
    for (const source of ["~/app.tar.gz", "app.tar.gz", "./app", ...(posix ? ["C:\\Users\\me\\app.tar.gz"] : [])]) {
      await refusal(source, "Enter an absolute path on this node, for example /home/me/app.tar.gz.");
    }
  });

  it("says nothing is there, also below a file", async () => {
    await refusal(inFolder("missing.tar.gz"), `There is no file or folder at ${inFolder("missing.tar.gz")} on this node.`);
    const target = await file("todo.tar.gz");
    await refusal(path.join(target, "child"), `There is no file or folder at ${path.join(target, "child")} on this node.`);
  });

  it("refuses a file that is not a .tar.gz", async () => {
    for (const name of ["todo.zip", "todo.tar", "todo.gz", "tar.gz"]) await refusal(await file(name), notAPackageFile(name));
  });

  it.skipIf(!posix)("refuses a pipe without opening it, which would wait", async () => {
    const pipe = inFolder("pipe.tar.gz");
    execFileSync("mkfifo", [pipe]);
    await refusal(pipe, notAPackageFile("pipe.tar.gz"));
  });

  it("takes a file of exactly 100 MiB and refuses a larger one", async () => {
    const atLimit = await file("limit.tar.gz", APPLICATION_PACKAGE_MAX_BYTES);
    await expect(resolveApplicationImportPath(atLimit)).resolves.toMatchObject({ kind: "file" });
    await refusal(await file("huge.tar.gz", APPLICATION_PACKAGE_MAX_BYTES + 1), "huge.tar.gz is larger than 100 MiB.");
  });

  it.skipIf(!canBeRefusedByPermissions)("says AutoByteus is not allowed to read an unreadable file or folder", async () => {
    const unreadableFile = await lock(await file("secret.tar.gz"));
    await refusal(unreadableFile, `AutoByteus is not allowed to read ${unreadableFile}.`);
    await fs.mkdir(inFolder("secret-folder"));
    const unreadableFolder = await lock(inFolder("secret-folder"));
    await refusal(unreadableFolder, `AutoByteus is not allowed to read ${unreadableFolder}.`);
  });

  it.skipIf(!canBeRefusedByPermissions)("says the same when a folder on the way may not be entered", async () => {
    await fs.mkdir(inFolder("closed"));
    await file(path.join("closed", "todo.tar.gz"));
    await lock(inFolder("closed"));
    const inside = path.join(inFolder("closed"), "todo.tar.gz");
    await refusal(inside, `AutoByteus is not allowed to read ${inside}.`);
  });

  it.skipIf(!posix)("gives the system's reason for any other failure", async () => {
    await fs.symlink(inFolder("b"), inFolder("a"));
    await fs.symlink(inFolder("a"), inFolder("b"));
    await expect(resolveApplicationImportPath(inFolder("a"))).rejects.toMatchObject({
      code: "APPLICATION_PACKAGE_REFUSED",
      message: expect.stringContaining(`AutoByteus cannot read ${inFolder("a")}: ELOOP`),
    });
  });
});

describe("requireApplicationPackageFolder", () => {
  const refusalOf = (folderPath: string, message: string) =>
    expect(requireApplicationPackageFolder(folderPath)).rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED", message });

  it("takes a folder with an applications folder", async () => {
    await fs.mkdir(path.join(inFolder("package"), "applications"), { recursive: true });
    await expect(requireApplicationPackageFolder(inFolder("package"))).resolves.toBeUndefined();
  });

  it("names a folder that is gone, and one that holds no applications folder", async () => {
    await refusalOf(inFolder("moved"), `There is no file or folder at ${inFolder("moved")} on this node.`);
    await fs.mkdir(inFolder("plain"));
    await refusalOf(inFolder("plain"), `${inFolder("plain")} is not an application package: it has no 'applications' folder.`);
  });

  it.skipIf(!canBeRefusedByPermissions)("says AutoByteus is not allowed to read an unreadable applications folder", async () => {
    const applications = path.join(inFolder("package"), "applications");
    await fs.mkdir(applications, { recursive: true });
    await lock(applications);
    await refusalOf(inFolder("package"), `AutoByteus is not allowed to read ${applications}.`);
  });
});
