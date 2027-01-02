import { SecretValue } from "autobyteus-ts";
import { SharedVaultClient } from "autobyteus-ts/secrets/shared-vault-client.js";
import { VaultRequestError } from "autobyteus-ts/secrets/shared-vault-https.js";
import { readVaultAccessKey } from "autobyteus-ts/secrets/vault-access-key.js";
import { describe, expect, it, vi } from "vitest";
import { NodeKeyrings } from "../../../../src/secret-management/keyrings/node-keyrings.js";
import { RunKeys } from "../../../../src/secret-management/run-keys.js";

const keyring = "provider.openai.api-key";
const consumer = { kind: "llm", providerId: "OPENAI", credentialSlot: "apiKey" } as const;
const access = readVaultAccessKey("vak_" + "s".repeat(43) + "." + "f".repeat(43))!;
const own = { list: async () => ({ [keyring]: { inUse: "own", organizations: [{ id: "own", entryId: "e", label: "Own key", key: null }] } }) };

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};

const connectedTo = (send: () => Promise<unknown>) => new NodeKeyrings(own as never, { read: async () => null, save: async () => undefined } as never,
  (target) => new SharedVaultClient(target, async () => "Here", send), { address: "https://vault.invalid", access, nodeName: "Vault" });

describe("the names of the organizations that paid", () => {
  it("knows this node's own keys without a connected vault", async () => {
    const names = await new NodeKeyrings(own as never, { read: async () => null } as never, () => { throw new Error("no vault"); }).organizationNames();
    expect([...names.labels]).toEqual([["own", "Own key"]]);
    expect(names.complete).toBe(true);
  });

  it("knows the connected vault's keys and still the own ones", async () => {
    const names = await connectedTo(async () => ({ node: { name: "Vault" }, keyrings: [{ id: keyring, inUse: "v", organizations: [{ id: "v", label: "Company", key: null }] }] })).organizationNames();
    expect(Object.fromEntries(names.labels)).toEqual({ v: "Company", own: "Own key" });
    expect(names.complete).toBe(true);
  });

  it("waits once for a vault that never answers, then answers at once and says it is not complete", async () => {
    const failFirst = deferred<never>();
    const never = new Promise<never>(() => undefined);
    const send = vi.fn(() => send.mock.calls.length === 1 ? failFirst.promise : never);
    const keyrings = connectedTo(send);
    let answered = false;
    const first = keyrings.organizationNames().then((names) => { answered = true; return names; });
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(answered).toBe(false);
    failFirst.reject(new VaultRequestError("UNREACHABLE"));
    expect(await first).toMatchObject({ complete: false });
    // The second attempt hangs; the names do not.
    expect(await keyrings.organizationNames()).toMatchObject({ complete: false });
    expect(await keyrings.organizationNames()).toMatchObject({ complete: false });
    expect(send).toHaveBeenCalledTimes(2);
  });
});

describe("the key a run holds", () => {
  const key = (organizationId: string) => ({ keyring, organizationId, label: organizationId, value: SecretValue.fromString("made-up"), vault: null });

  it("is the key taken at the first call, whatever is chosen later; none before it, after a failure and after release", async () => {
    const lookup = deferred<ReturnType<typeof key>>();
    const resolveKey = vi.fn(() => lookup.promise);
    const keys = new RunKeys(() => ({ keyringOf: () => keyring, resolveKey, askAnew: () => undefined }) as never);
    expect(await keys.heldOrganizationIdOf("run", keyring)).toBeNull();
    const taking = keys.keyFor("run", consumer);
    const held = keys.heldOrganizationIdOf("run", keyring);
    lookup.resolve(key("first"));
    await taking;
    expect(await held).toBe("first");
    expect(await keys.heldOrganizationIdOf("run", "provider.anthropic.api-key")).toBeNull();
    expect(resolveKey).toHaveBeenCalledTimes(1);
    keys.release("run");
    expect(await keys.heldOrganizationIdOf("run", keyring)).toBeNull();
    resolveKey.mockRejectedValueOnce(new Error("no key"));
    const failing = keys.keyFor("run", consumer);
    const none = keys.heldOrganizationIdOf("run", keyring);
    await expect(failing).rejects.toThrow("no key");
    expect(await none).toBeNull();
  });
});
