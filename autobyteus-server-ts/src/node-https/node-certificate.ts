import { certificateFingerprint } from "autobyteus-ts/node-certificate/certificate-fingerprint.js";
import { assertWindowsExclusiveAcl, hardenWindowsAcl } from "autobyteus-ts/secrets/vault/windows-exclusive-acl.js";
import { X509Certificate, randomUUID } from "node:crypto";
import { lstatSync, linkSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createSecureContext, type SecureContextOptions } from "node:tls";
import { selfSignedCertificate } from "./self-signed-certificate.js";

export const nodeCertificateDirectory = (appDataDir: string): string => path.join(appDataDir, "node-certificate");

/** One durable identity on the app-data directory. Never replace a damaged identity on startup. */
export class NodeCertificate {
  readonly #file: string;
  #options: SecureContextOptions | null = null;
  #fingerprint: string | null = null;

  constructor(appDataDir: string) {
    this.#file = path.join(nodeCertificateDirectory(appDataDir), "node.pem");
    try {
      this.load();
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw new Error("Cannot read the node certificate.");
    }
  }

  private load(): void {
    const stat = lstatSync(this.#file);
    if (!stat.isFile()) throw new Error("Invalid certificate file.");
    if (process.platform === "win32") assertWindowsExclusiveAcl(this.#file);
    else if ((stat.mode & 0o077) || stat.uid !== process.getuid?.()) throw new Error("Unsafe certificate permissions.");
    const pem = readFileSync(this.#file, "utf8");
    const options: SecureContextOptions = { key: pem, cert: pem, minVersion: "TLSv1.3" };
    createSecureContext(options); // Validate that the key matches before accepting any connections.
    this.#fingerprint = certificateFingerprint(new X509Certificate(pem).raw);
    this.#options = options;
  }

  get tls(): SecureContextOptions | null { return this.#options; }

  ensure(): string {
    if (this.#fingerprint) return this.#fingerprint;
    mkdirSync(path.dirname(this.#file), { recursive: true, mode: 0o700 });
    const temp = this.#file + "." + randomUUID();
    try {
      writeFileSync(temp, selfSignedCertificate(), { mode: 0o600, flag: "wx", flush: true });
      hardenWindowsAcl(temp);
      // Publish the whole pair at once and never overwrite another writer's identity.
      linkSync(temp, this.#file);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw new Error("Cannot save the node certificate.");
    } finally {
      rmSync(temp, { force: true });
    }
    this.load();
    return this.#fingerprint!;
  }
}
