// autobyteus-27 P-2b: a disposable draft of the Computer Engine's server part for linux-x64, to validate 770's data
// contract C-2 against the real dependencies on Linux (Lima 2.3.1 with QEMU/KVM, Ubuntu 26.04 amd64 cloud image,
// Docker 29.10.2 static, rootful in the VM, 9p mounts). Not product code. Adapted from 770's probes/p3/engine-part.mjs.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { constants, createReadStream } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export const PINS = {
  lima: { file: "lima-2.3.1-Linux-x86_64.tar.gz", sha256: "7689effbf7725295236084c620d8f6c53e3a5a8d262f14c92fd2e19459e51f13" },
  image: { file: "ubuntu-26.04-server-cloudimg-amd64-20261129.img", sha256: "28e6cfe70a195c262710462f8047639f7948b48adcb4a3f1417fe1a53850ab6d" },
  docker: { file: "docker-29.10.2-linux-x86_64.tgz", sha256: "6813af07af22b513006ef8c5a06ce9de8e19342274fdd300999ebd11ef5501d9" },
};
const INSTANCE = "c";
const TOOL_PATH = "/usr/bin:/bin:/usr/sbin:/sbin";

const sha256 = (file) => new Promise((resolve, reject) => {
  const hash = createHash("sha256");
  createReadStream(file).on("data", (c) => hash.update(c)).on("end", () => resolve(hash.digest("hex"))).on("error", reject);
});

export const run = (command, args, options = {}) => new Promise((resolve) => {
  const child = spawn(command, args, { env: options.env, stdio: ["ignore", "pipe", "pipe"] });
  let stdout = ""; let stderr = "";
  child.stdout.on("data", (c) => { stdout += c; });
  child.stderr.on("data", (c) => { stderr += c; });
  const timer = options.timeoutMs ? setTimeout(() => child.kill("SIGKILL"), options.timeoutMs) : null;
  child.on("close", (code) => { if (timer) clearTimeout(timer); resolve({ code, stdout, stderr }); });
  child.on("error", (error) => resolve({ code: null, stdout, stderr: String(error) }));
});

const onPath = async (name) => {
  for (const dir of TOOL_PATH.split(":")) {
    try { await fs.access(path.join(dir, name), constants.X_OK); return path.join(dir, name); } catch { /* next */ }
  }
  return null;
};

const osFamily = async () => {
  const text = await fs.readFile("/etc/os-release", "utf8").catch(() => "");
  const field = (k) => (text.match(new RegExp(`^${k}=("?)([^"\\n]*)\\1`, "m"))?.[2] ?? "").toLowerCase();
  const ids = [field("ID"), ...field("ID_LIKE").split(/\s+/)];
  if (ids.some((id) => id === "debian" || id === "ubuntu")) return "debian";
  if (ids.some((id) => id === "fedora" || id === "rhel")) return "fedora";
  if (ids.includes("arch")) return "arch";
  return "other";
};

const QEMU_STEP = {
  debian: "sudo apt install --no-install-recommends qemu-system-x86 qemu-utils",
  fedora: "sudo dnf install qemu-system-x86-core qemu-img",
  arch: "sudo pacman -S qemu-base",
};

/**
 * What the extension cannot bring itself, checked before anything is downloaded: KVM openable, QEMU and qemu-img,
 * the ssh client. Returns null, or the reason with the one step.
 */
export const missingPrerequisites = async () => {
  let kvm = null;
  try {
    const handle = await fs.open("/dev/kvm", constants.O_RDWR);
    await handle.close();
  } catch (error) {
    kvm = error.code === "ENOENT" ? "absent" : "denied";
  }
  if (kvm === "absent") {
    return "This computer offers no hardware virtualization (/dev/kvm is missing): turn on Intel VT-x or AMD-V in its firmware settings, then Install again.";
  }
  const missing = [];
  const steps = [];
  const qemu = (await onPath("qemu-system-x86_64")) && (await onPath("qemu-img"));
  if (!qemu) {
    missing.push("QEMU");
    const family = await osFamily();
    steps.push(QEMU_STEP[family] ?? "install QEMU (qemu-system-x86_64 and qemu-img) with your distribution's packages");
  }
  if (!(await onPath("ssh"))) { missing.push("the ssh client"); steps.push("install openssh-client"); }
  if (kvm === "denied") { missing.push("access to /dev/kvm"); steps.push("sudo usermod -aG kvm $USER (then log out and in)"); }
  if (missing.length === 0) return null;
  return `The Computer Engine needs ${missing.join(", ")} on this computer. Run once in a terminal: ${steps.join(" && ")}; then Install again.`;
};

const layout = (ctx) => ({
  limactl: path.join(ctx.dir, "lima", "bin", "limactl"),
  limaHome: ctx.shortDir,
  home: path.join(ctx.dir, "home"),
  downloads: path.join(ctx.dir, "downloads"),
  docker: path.join(ctx.dir, "docker", "docker"),
  dockerConfig: path.join(ctx.dir, "docker-config"),
});

const limaEnv = (ctx) => ({ PATH: TOOL_PATH, HOME: layout(ctx).home, LIMA_HOME: layout(ctx).limaHome });
export const limactl = (ctx, args, timeoutMs = 600_000) => run(layout(ctx).limactl, args, { env: limaEnv(ctx), timeoutMs });

const vmYaml = (ctx, hostFolders) => {
  const l = layout(ctx);
  const memoryGiB = Math.max(4, Math.floor(os.totalmem() / 2 ** 30 / 2));
  // Every host folder at /host<path> in the VM (Lima refuses /home, /tmp, /usr … as mount points, validate.go:186).
  // P-2c (808's REQ-010 question): the read-only mounts' 9p cache, when the probe names one (Lima's default: fscache).
  const roCache = process.env.AB27_9P_RO_CACHE?.trim();
  const cacheOf = (f) => (!f.writable && roCache ? `\n  9p:\n    cache: ${JSON.stringify(roCache)}` : "");
  const mounts = hostFolders.map((f) => `- location: ${JSON.stringify(f.path)}\n  mountPoint: ${JSON.stringify(`/host${f.path}`)}\n  writable: ${f.writable}${cacheOf(f)}`).join("\n");
  return `vmType: qemu
os: Linux
arch: x86_64
cpus: ${os.cpus().length}
memory: ${memoryGiB}GiB
disk: 100GiB
firmware:
  legacyBIOS: true
images:
- location: ${JSON.stringify(path.join(l.downloads, PINS.image.file))}
  arch: x86_64
  digest: "sha256:${PINS.image.sha256}"
mountType: 9p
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

const provision = [
  "set -eu",
  "tar -xzf /tmp/docker-linux.tgz -C /usr/local/bin --strip-components=1",
  "rm /tmp/docker-linux.tgz",
  "mkdir -p /etc/docker",
  `printf '%s\\n' '{"shutdown-timeout": 1}' > /etc/docker/daemon.json`,
  "cat > /etc/systemd/system/docker.service <<'UNIT'",
  "[Unit]", "Description=Docker Engine (AutoByteus Computer Engine)", "After=network-online.target", "Wants=network-online.target",
  "[Service]", "ExecStart=/usr/local/bin/dockerd", "Delegate=yes", "KillMode=process", "LimitNOFILE=infinity",
  "[Install]", "WantedBy=multi-user.target", "UNIT",
  "systemctl daemon-reload",
  "systemctl enable --now docker.service",
].join("\n");

export const endpointOf = (ctx) => ({
  dockerCommand: layout(ctx).docker,
  dockerHost: `unix://${path.join(layout(ctx).limaHome, INSTANCE, "sock", "docker.sock")}`,
  dockerConfig: layout(ctx).dockerConfig,
});

const vmState = async (ctx) => {
  const listed = await limactl(ctx, ["list", INSTANCE, "--format", "{{.Status}}"], 30_000);
  return listed.code === 0 ? listed.stdout.trim() : "Absent";
};

const waitForDocker = async (ctx, deadlineMs) => {
  const e = endpointOf(ctx);
  const env = { PATH: TOOL_PATH, DOCKER_HOST: e.dockerHost, DOCKER_CONFIG: e.dockerConfig };
  const until = Date.now() + deadlineMs;
  for (;;) {
    const info = await run(e.dockerCommand, ["info", "--format", "{{.ServerVersion}}"], { env, timeoutMs: 10_000 });
    if (info.code === 0) return info.stdout.trim();
    if (Date.now() > until) throw new Error(`Docker in the VM did not answer: ${info.stderr.trim().slice(0, 200)}`);
    await new Promise((r) => setTimeout(r, 500));
  }
};

const tail = (text) => text.trim().split("\n").slice(-5).join(" | ").slice(0, 600);

export default {
  async install(ctx, downloads) {
    const refused = await missingPrerequisites();
    if (refused) throw new Error(refused);
    const l = layout(ctx);
    await fs.mkdir(l.downloads, { recursive: true });
    for (const pin of Object.values(PINS)) {
      ctx.progress({ message: `Checking ${pin.file}` });
      const actual = await sha256(path.join(downloads, pin.file));
      if (actual !== pin.sha256) throw new Error(`${pin.file}: SHA-256 ${actual} does not match its pin`);
      await fs.copyFile(path.join(downloads, pin.file), path.join(l.downloads, pin.file));
    }
    for (const dir of [path.dirname(path.dirname(l.limactl)), l.home, l.dockerConfig, l.limaHome]) await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(l.dockerConfig, "config.json"), "{}\n");
    let r = await run("/usr/bin/tar", ["-xzf", path.join(l.downloads, PINS.lima.file), "-C", path.join(ctx.dir, "lima")]);
    if (r.code !== 0) throw new Error(`lima unpack: ${r.stderr}`);
    r = await run("/usr/bin/tar", ["-xzf", path.join(l.downloads, PINS.docker.file), "-C", ctx.dir, "docker/docker"]);
    if (r.code !== 0) throw new Error(`cli unpack: ${r.stderr}`);
    const yaml = path.join(ctx.dir, "vm.yaml");
    await fs.writeFile(yaml, vmYaml(ctx, []));
    ctx.progress({ message: "Creating the virtual machine" });
    r = await limactl(ctx, ["start", "--name", INSTANCE, "--tty=false", yaml]);
    if (r.code !== 0) throw new Error(`limactl start: ${tail(r.stderr)}`);
    ctx.progress({ message: "Installing Docker in the virtual machine" });
    r = await limactl(ctx, ["copy", path.join(l.downloads, PINS.docker.file), `${INSTANCE}:/tmp/docker-linux.tgz`]);
    if (r.code !== 0) throw new Error(`limactl copy: ${tail(r.stderr)}`);
    r = await limactl(ctx, ["shell", INSTANCE, "sudo", "sh", "-c", provision]);
    if (r.code !== 0) throw new Error(`provision: ${tail(r.stderr)}`);
    await waitForDocker(ctx, 60_000);
    r = await limactl(ctx, ["stop", INSTANCE], 60_000);
    if (r.code !== 0) throw new Error(`limactl stop: ${tail(r.stderr)}`);
  },

  async status(ctx) {
    const refused = await missingPrerequisites();
    if (refused) return { ready: false, message: refused };
    const state = await vmState(ctx);
    return { ready: state === "Running" || state === "Stopped", message: state === "Running" ? "Running" : "Stopped: starts when an agent creates a computer" };
  },

  async stop(ctx) {
    if ((await vmState(ctx)) !== "Running") return;
    const r = await limactl(ctx, ["stop", INSTANCE], 3_000);
    if (r.code !== 0) await limactl(ctx, ["stop", "--force", INSTANCE], 1_500);
  },

  actions: {
    async start(ctx, { json }) {
      const hostFolders = json?.hostFolders;
      if (!Array.isArray(hostFolders)) throw new Error("start needs hostFolders");
      if ((await vmState(ctx)) !== "Running") {
        const refused = await missingPrerequisites();
        if (refused) throw new Error(refused);
        await fs.writeFile(path.join(layout(ctx).limaHome, INSTANCE, "lima.yaml"), vmYaml(ctx, hostFolders));
        const r = await limactl(ctx, ["start", INSTANCE, "--tty=false"], 180_000);
        if (r.code !== 0) throw new Error(tail(r.stderr));
        await waitForDocker(ctx, 60_000);
      }
      return endpointOf(ctx);
    },
    async stop(ctx) {
      if ((await vmState(ctx)) === "Running") {
        const r = await limactl(ctx, ["stop", INSTANCE], 60_000);
        if (r.code !== 0) throw new Error(tail(r.stderr));
      }
      return {};
    },
  },
};
