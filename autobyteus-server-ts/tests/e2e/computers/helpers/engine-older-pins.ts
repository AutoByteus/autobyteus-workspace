/** SKL-02/11: the old catalog version changes programs, never the base image or another platform. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ENGINE_TEST_PLATFORM } from "./engine-test-platform.js";

const linux = ENGINE_TEST_PLATFORM?.id === "linux-x64";
const programs = [
  { label: "Lima", current: "2.3.1", older: "2.3.0", file: linux ? "lima-2.3.1-Linux-x86_64.tar.gz" : "lima-2.3.1-Darwin-arm64.tar.gz" },
  ...(linux ? [{ label: "Docker", file: "docker-29.10.2-linux-x86_64.tgz" }] : [
    { label: "Docker Engine", file: "docker-29.10.2-linux-aarch64.tgz" },
    { label: "Docker CLI", file: "docker-29.10.2-darwin-aarch64.tgz" },
  ]).map((program) => ({ ...program, current: "29.10.2", older: "29.10.1" })),
];
const sumsName = "lima-2.3.0-SHA256SUMS";
export const olderFiles = [sumsName, ...programs.map((p) => p.file.replace(p.current, p.older))];

export const olderPins = (downloads: string, source: string): string => {
  const sums = readFileSync(path.join(downloads, sumsName), "utf8").split(/\r?\n/);
  const changes = new Map<string, string>();
  for (const { label, current, older, file } of programs) {
    const name = file.replace(current, older);
    const sha = createHash("sha256").update(readFileSync(path.join(downloads, name))).digest("hex");
    if (label === "Lima") {
      const expected = sums.map((line) => line.trim().split(/\s+\*?/)).filter(([, entry]) => entry === name);
      assert.deepEqual(expected, [[sha, name]], "older Lima must match exactly one official checksum");
    } else if (linux) {
      assert.equal(sha, process.env.COMPUTER_ENGINE_LIVE_E2E_OLD_DOCKER_SHA256, "verify the older Linux archive before use");
    }

    // Match the exact descriptor, not the first shared label. Linux references the one Docker descriptor twice.
    const identity = `label: '${label} ${current}', file: '${file}'`;
    assert.equal(source.split(identity).length, 2, `expected exactly one ${file} descriptor`);
    const match = source.slice(source.indexOf(identity)).match(/^label: '[^']+', file: '[^']+',\s+url: '(https:\/\/[^']+)',\s+sha256: '([a-f0-9]{64})'/);
    assert.ok(match, `unexpected pin format for ${file}`);
    const [block, url, currentSha] = match;
    const versions = url!.split(current);
    assert.equal(versions.length, label === "Lima" ? 3 : 2);
    assert.notEqual(currentSha, sha);
    changes.set(block, block.replace(identity, `label: '${label} ${older}', file: '${name}'`)
      .replace(url!, versions.join(older)).replace(currentSha!, sha));
  }
  assert.equal(changes.size, linux ? 2 : 3);
  let candidate = source;
  for (const [from, to] of changes) candidate = candidate.replace(from, to);
  let restored = candidate;
  for (const [from, to] of changes) {
    assert.equal(candidate.split(to).length, 2);
    assert.ok(!candidate.includes(from));
    restored = restored.replace(to, from);
  }
  assert.equal(restored, source, "image, other platform and runtime code must remain byte-identical");
  return candidate;
};
