import { randomBytes } from "node:crypto";
import path from "node:path";
import { appConfigProvider } from "../../config/app-config-provider.js";
import { readJsonFile, writeJsonFile } from "../../persistence/file/store-utils.js";

/** The stored identity file, `<data>/remote-access/node-identity.json`. */
type NodeIdentityFile = {
  nodeId?: string;
  createdAt?: string;
};

type AppConfigLike = {
  getAppDataDir(): string;
};

export const NODE_IDENTITY_FILE_NAME = "node-identity.json";
const isValidNodeId = (value: unknown): value is string =>
  typeof value === "string" && /^srv_[A-Za-z0-9_-]{32,}$/.test(value);

const createNodeId = (): string =>
  `srv_${randomBytes(24).toString("base64url")}`;

/** This node's ID (`srv_…`), created once and kept for the life of the data directory. */
export class NodeIdentityService {
  private cachedId: string | null = null;

  constructor(private readonly config: AppConfigLike = appConfigProvider.config) {}

  getFilePath(): string {
    return path.join(this.config.getAppDataDir(), "remote-access", NODE_IDENTITY_FILE_NAME);
  }

  async getNodeId(): Promise<string> {
    if (this.cachedId) {
      return this.cachedId;
    }

    const filePath = this.getFilePath();
    const existing = await readJsonFile<NodeIdentityFile>(filePath, {});
    if (isValidNodeId(existing.nodeId)) {
      this.cachedId = existing.nodeId;
      return this.cachedId;
    }

    const nextId = createNodeId();
    const next: NodeIdentityFile = {
      nodeId: nextId,
      createdAt: new Date().toISOString(),
    };
    await writeJsonFile(filePath, next);
    this.cachedId = nextId;
    return nextId;
  }

  /**
   * When this node's identity was created (its stored `createdAt`), or `null` when the node has no such record (an
   * identity written before the field, or none yet). autobyteus-661: "since" of the desktop that started this node.
   */
  async getCreatedAt(): Promise<string | null> {
    const existing = await readJsonFile<NodeIdentityFile>(this.getFilePath(), {});
    return isValidNodeId(existing.nodeId) && typeof existing.createdAt === "string" && !Number.isNaN(Date.parse(existing.createdAt))
      ? existing.createdAt : null;
  }
}

let singleton: NodeIdentityService | null = null;

export const getNodeIdentityService = (): NodeIdentityService => {
  singleton ??= new NodeIdentityService();
  return singleton;
};

export const resetNodeIdentityServiceForTests = (): void => {
  singleton = null;
};
