/**
 * The access code (autobyteus-661 pairing-contract §6, REQ-021): today's one-time setup code (NA-5, NA-10), with the
 * node it is for and where another computer reaches it, so nobody types an address.
 *
 *   abps_ + base64url of {"nodeId":"srv_…","address":"100.88.80.80:8000","otherAddresses":["192.168.2.10:29695"],
 *                         "setupCode":"…","expiresAt":"…"}
 *
 * Every address is `host:port` without a scheme. `address` is the default one. `otherAddresses` (autobyteus-944) are
 * the node's other addresses another computer reaches, its accepted local-network ones: at most 8, never `address`
 * again, and left out when there are none. The setup code inside keeps its rules: 30 minutes, one use, a hash on the
 * node, never written to a file or a log.
 */
export const ACCESS_CODE_PREFIX = "abps_";
const OTHER_ADDRESSES_MAX = 8;

type AccessCodeFields = Readonly<{ nodeId: string; address: string; otherAddresses: readonly string[]; setupCode: string; expiresAt: string }>;

const NODE_ID = /^srv_[A-Za-z0-9_-]{8,}$/;
const ADDRESS = /^([A-Za-z0-9.-]+|\[[0-9A-Fa-f:]+\]):\d{1,5}$/;

/** `host:port` of an address with or without its scheme (`http://100.88.80.80:8000` → `100.88.80.80:8000`). */
export const accessCodeAddressOf = (address: string): string => address.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");

export const formatAccessCode = (fields: Omit<AccessCodeFields, "otherAddresses"> & Readonly<{ otherAddresses?: readonly string[] }>): string => {
  const address = accessCodeAddressOf(fields.address);
  const others = [...new Set((fields.otherAddresses ?? []).map(accessCodeAddressOf))]
    .filter((other) => other !== address).slice(0, OTHER_ADDRESSES_MAX);
  const body = { nodeId: fields.nodeId, address, ...(others.length ? { otherAddresses: others } : {}),
    setupCode: fields.setupCode, expiresAt: fields.expiresAt };
  return `${ACCESS_CODE_PREFIX}${Buffer.from(JSON.stringify(body), "utf8").toString("base64url")}`;
};

const isAddress = (value: unknown): value is string => typeof value === "string" && ADDRESS.test(value);

/** The fields of an access code, read strictly; `null` for anything else. */
export const readAccessCode = (text: string): AccessCodeFields | null => {
  const value = String(text ?? "").trim();
  if (!value.startsWith(ACCESS_CODE_PREFIX)) return null;
  try {
    const body = JSON.parse(Buffer.from(value.slice(ACCESS_CODE_PREFIX.length), "base64url").toString("utf8")) as Record<string, unknown>;
    const { nodeId, address, otherAddresses = [], setupCode, expiresAt } = body;
    if (typeof nodeId !== "string" || !NODE_ID.test(nodeId) || !isAddress(address)
      || !Array.isArray(otherAddresses) || otherAddresses.length > OTHER_ADDRESSES_MAX || !otherAddresses.every(isAddress)
      || typeof setupCode !== "string" || !setupCode || typeof expiresAt !== "string" || Number.isNaN(Date.parse(expiresAt))) return null;
    return Object.freeze({ nodeId, address, otherAddresses: Object.freeze([...otherAddresses]), setupCode, expiresAt });
  } catch {
    return null;
  }
};
