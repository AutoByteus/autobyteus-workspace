import { X509Certificate, createHash, randomUUID } from "node:crypto";
import { linkSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
    const pem = readFileSync(this.#file, "utf8");
    const options: SecureContextOptions = { key: pem, cert: pem, minVersion: "TLSv1.3" };
    createSecureContext(options); // Validate that the key matches before accepting any connections.
    this.#fingerprint = createHash("sha256").update(new X509Certificate(pem).raw).digest("base64url");
    this.#options = options;
  }

  get tls(): SecureContextOptions | null { return this.#options; }

  ensure(): string {
    if (this.#fingerprint) return this.#fingerprint;
    mkdirSync(path.dirname(this.#file), { recursive: true, mode: 0o700 });
    const temp = this.#file + "." + randomUUID();
    try {
      writeFileSync(temp, selfSignedCertificate(), { mode: 0o600, flag: "wx", flush: true });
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
