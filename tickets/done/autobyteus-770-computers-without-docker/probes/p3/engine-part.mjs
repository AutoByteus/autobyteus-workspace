// autobyteus-770 P-3: a disposable draft of the Computer Engine's server part, to validate data contract C-2 against
// the real dependencies (Lima 2.3.1 vz, Ubuntu 26.04 cloud image, Docker 29.10.2 static, rootful in the VM).
// Not product code. Downloads are taken from a local folder of pinned files, each checked by SHA-256.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export const PINS = {
  lima: { file: "lima.tar.gz", sha256: "79d2b6c357cfd1c4a93ead440d7f545c5b5e159d1c2090c4a2b418cfa4198bc1" },
  image: { file: "ubuntu.img", sha256: "acb311a9343b123eab094ffd2bc21ba29dea96a39d40f24f0aff3feef1492a89" },
  engine: { file: "docker-linux.tgz", sha256: "99b00c61e432feedd1c723fb95c9d8b639e7d46948d527346764f467611d205f" },
  cli: { file: "docker-mac.tgz", sha256: "d014808f55a299eb8f61c8c13c47fc673bf8092a92ff87c48b33dc975fe895f6" },
};
const INSTANCE = "ce";

const sha256 = (file) => new Promise((resolve, reject) => {
  const hash = createHash("sha256");
  createReadStream(file).on("data", (chunk) => hash.update(chunk)).on("end", () => resolve(hash.digest("hex"))).on("error", reject);
});

const run = (command, args, options = {}) => new Promise((resolve) => {
  const child = spawn(command, args, { env: options.env, stdio: ["ignore", "pipe", "pipe"] });
  let stdout = ""; let stderr = "";
  child.stdout.on("data", (c) => { stdout += c; });
  child.stderr.on("data", (c) => { stderr += c; });
  const timer = options.timeoutMs ? setTimeout(() => child.kill("SIGKILL"), options.timeoutMs) : null;
  child.on("close", (code) => { if (timer) clearTimeout(timer); resolve({ code, stdout, stderr }); });
  child.on("error", (error) => resolve({ code: null, stdout, stderr: String(error) }));
});

const layout = (dir) => ({
  bin: path.join(dir, "lima", "bin", "limactl"),
  limaHome: path.join(dir, "vm"),
  home: path.join(dir, "home"),
  image: path.join(dir, "images", "ubuntu.img"),
  guestEngine: path.join(dir, "images", "docker-linux.tgz"),
  docker: path.join(dir, "docker", "docker"),
  dockerConfig: path.join(dir, "docker-config"),
});

const limaEnv = (dir) => {
  const l = layout(dir);
  // Only what limactl needs; HOME and LIMA_HOME inside ctx.dir, so nothing lands in ~/.lima or ~/Library/Caches/lima.
  return { PATH: "/usr/bin:/bin:/usr/sbin:/sbin", HOME: l.home, LIMA_HOME: l.limaHome };
};

const limactl = (dir, args, timeoutMs = 600_000) => run(layout(dir).bin, args, { env: limaEnv(dir), timeoutMs });

/** The VM's description: our own, no Lima template, no download by Lima. */
const vmYaml = (dir, hostFolders) => {
  const l = layout(dir);
  const cpus = os.cpus().length;
  const memoryGiB = Math.max(4, Math.floor(os.totalmem() / 2 ** 30 / 2));
  const mounts = hostFolders.map((f) => `- location: ${JSON.stringify(f.path)}\n  writable: ${f.writable}`).join("\n");
  return `vmType: vz
os: Linux
arch: aarch64
cpus: ${cpus}
memory: ${memoryGiB}GiB
disk: 100GiB
images:
- location: ${JSON.stringify(l.image)}
  arch: aarch64
  digest: "sha256:${PINS.image.sha256}"
mountType: virtiofs
mounts:${hostFolders.length ? `\n${mounts}` : " []"}
containerd:
  system: false
  user: false
ssh:
  loadDotSSHPubKeys: false
hostResolver:
  hosts:
    host.docker.internal: host.lima.internal
portForwards:
- guestSocket: /var/run/docker.sock
  hostSocket: "{{.Dir}}/sock/docker.sock"
`;
};

const DOCKER_UNIT = `[Unit]
Description=Docker Engine (AutoByteus Computer Engine)
After=network-online.target
Wants=network-online.target
[Service]
ExecStart=/usr/local/bin/dockerd
Delegate=yes
KillMode=process
LimitNOFILE=infinity
[Install]
WantedBy=multi-user.target
`;

const socketOf = (dir) => path.join(layout(dir).limaHome, INSTANCE, "sock", "docker.sock");

const endpointOf = (dir) => ({
  dockerCommand: layout(dir).docker,
  dockerHost: `unix://${socketOf(dir)}`,
  dockerConfig: layout(dir).dockerConfig,
});

const vmState = async (dir) => {
  const listed = await limactl(dir, ["list", INSTANCE, "--format", "{{.Status}}"], 30_000);
  return listed.code === 0 ? listed.stdout.trim() : "Absent";
};

const waitForDocker = async (dir, deadlineMs) => {
  const e = endpointOf(dir);
  const env = { PATH: "/usr/bin:/bin", DOCKER_HOST: e.dockerHost, DOCKER_CONFIG: e.dockerConfig };
  const until = Date.now() + deadlineMs;
  for (;;) {
    const info = await run(e.dockerCommand, ["info", "--format", "{{.ServerVersion}}"], { env, timeoutMs: 10_000 });
    if (info.code === 0) return info.stdout.trim();
    if (Date.now() > until) throw new Error(`Docker in the VM did not answer: ${info.stderr.trim().slice(0, 200)}`);
    await new Promise((r) => setTimeout(r, 500));
  }
};

export default {
  async install(ctx, downloads) {
    const l = layout(ctx.dir);
    for (const pin of Object.values(PINS)) {
      ctx.progress({ message: `Checking ${pin.file}`, percent: null });
      const actual = await sha256(path.join(downloads, pin.file));
      if (actual !== pin.sha256) throw new Error(`${pin.file}: SHA-256 ${actual} does not match its pin`);
    }
    await fs.mkdir(path.dirname(l.bin), { recursive: true });
    await fs.mkdir(l.home, { recursive: true });
    await fs.mkdir(path.dirname(l.image), { recursive: true });
    await fs.mkdir(l.dockerConfig, { recursive: true });
    await fs.writeFile(path.join(l.dockerConfig, "config.json"), "{}\n");
    let r = await run("/usr/bin/tar", ["-xzf", path.join(downloads, PINS.lima.file), "-C", path.join(ctx.dir, "lima")]);
    if (r.code !== 0) throw new Error(`lima unpack: ${r.stderr}`);
    r = await run("/usr/bin/tar", ["-xzf", path.join(downloads, PINS.cli.file), "-C", ctx.dir]);
    if (r.code !== 0) throw new Error(`cli unpack: ${r.stderr}`);
    await fs.copyFile(path.join(downloads, PINS.image.file), l.image);
    await fs.copyFile(path.join(downloads, PINS.engine.file), l.guestEngine);
    const yaml = path.join(ctx.dir, "vm.yaml");
    await fs.writeFile(yaml, vmYaml(ctx.dir, []));
    ctx.progress({ message: "Creating the virtual machine", percent: null });
    r = await limactl(ctx.dir, ["start", "--name", INSTANCE, "--tty=false", yaml]);
    if (r.code !== 0) throw new Error(`limactl start: ${r.stderr.trim().split("\n").slice(-5).join(" | ")}`);
    ctx.progress({ message: "Installing Docker in the virtual machine", percent: null });
    r = await limactl(ctx.dir, ["copy", l.guestEngine, `${INSTANCE}:/tmp/docker-linux.tgz`]);
    if (r.code !== 0) throw new Error(`limactl copy: ${r.stderr}`);
    const script = [
      "set -eu",
      "tar -xzf /tmp/docker-linux.tgz -C /usr/local/bin --strip-components=1",
      "rm /tmp/docker-linux.tgz",
      `cat > /etc/systemd/system/docker.service <<'UNIT'\n${DOCKER_UNIT}UNIT`,
      "systemctl daemon-reload",
      "systemctl enable --now docker.service",
    ].join("\n");
    r = await limactl(ctx.dir, ["shell", INSTANCE, "sudo", "sh", "-c", script]);
    if (r.code !== 0) throw new Error(`provision: ${r.stderr}`);
    await waitForDocker(ctx.dir, 60_000);
    await fs.rm(l.guestEngine);
    r = await limactl(ctx.dir, ["stop", INSTANCE], 60_000);
    if (r.code !== 0) throw new Error(`limactl stop: ${r.stderr}`);
  },

  async status(ctx) {
    const state = await vmState(ctx.dir);
    return { ready: state === "Running" || state === "Stopped", message: state === "Running" ? "Running" : "Stopped: starts when an agent creates a computer" };
  },

  async stop(ctx) {
    if ((await vmState(ctx.dir)) !== "Running") return;
    const r = await limactl(ctx.dir, ["stop", INSTANCE], 4_000);
    if (r.code !== 0) await limactl(ctx.dir, ["stop", "--force", INSTANCE], 10_000);
  },

  actions: {
    async start(ctx, { json }) {
      const hostFolders = json?.hostFolders;
      if (!Array.isArray(hostFolders) || !hostFolders.every((f) => typeof f?.path === "string" && path.isAbsolute(f.path) && typeof f.writable === "boolean")) {
        throw new Error("start needs hostFolders: [{ path, writable }]");
      }
      if ((await vmState(ctx.dir)) !== "Running") {
        // The folders apply at each start: the instance's own lima.yaml is rewritten while the VM is stopped.
        await fs.writeFile(path.join(layout(ctx.dir).limaHome, INSTANCE, "lima.yaml"), vmYaml(ctx.dir, hostFolders));
        const r = await limactl(ctx.dir, ["start", INSTANCE, "--tty=false"], 180_000);
        if (r.code !== 0) throw new Error(r.stderr.trim().split("\n").slice(-3).join(" | "));
        await waitForDocker(ctx.dir, 60_000);
      }
      return endpointOf(ctx.dir);
    },
    async stop(ctx) {
      if ((await vmState(ctx.dir)) === "Running") {
        const r = await limactl(ctx.dir, ["stop", INSTANCE], 60_000);
        if (r.code !== 0) throw new Error(r.stderr.trim().slice(0, 300));
      }
      return {};
    },
  },
};
