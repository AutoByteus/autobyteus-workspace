// The addresses Settings → Key Vault offers other computers, from the node's network report, the window's address and
// AUTOBYTEUS_SERVER_HOST. The list is display only; the MCP gateway page builds on the same rules.
import { describe, expect, it } from "vitest";
import { KeyVault } from "../../../../src/key-vault/key-vault.js";
import type { NodeNetwork } from "../../../../src/remote-access/domain/models.js";

const network = (over: Partial<NodeNetwork> = {}): NodeNetwork => ({
  computerName: "Test computer", runsInContainer: false, wslNetworking: null, configuredBaseUrl: null,
  tailscale: null, vpnAddresses: [], localNetwork: null, ...over,
});
const lan = (...addresses: string[]) => ({ networkId: "lan", addresses, allowed: false });

const offered = async (input: { network?: Partial<NodeNetwork>; window?: string; configured?: string }) => {
  const keyVault = new KeyVault({
    sharing: { enabled: false, listAccessKeys: () => [] },
    network: async () => network(input.network),
    readSetting: (key: string) => key === "AUTOBYTEUS_SERVER_HOST" ? input.configured : undefined,
  } as unknown as ConstructorParameters<typeof KeyVault>[0]);
  const { addresses, noOtherComputersReason } = await keyVault.sharing(input.window);
  return { addresses, noOtherComputersReason };
};

describe("Key Vault's address list", () => {
  it("offers Docker, each local network address and each private network address of a desktop node, on the window's port", async () => {
    await expect(offered({
      window: "http://127.0.0.1:29695",
      network: {
        localNetwork: lan("192.168.2.158", "fd00::1"),
        tailscale: { address: "100.99.1.2", dnsName: null }, vpnAddresses: ["10.8.0.2"],
      },
    })).resolves.toEqual({
      addresses: [
        { reach: "docker-same-computer", address: "https://host.docker.internal:29695" },
        { reach: "local-network", address: "https://192.168.2.158:29695" },
        { reach: "local-network", address: "https://[fd00::1]:29695" },
        { reach: "private-network", address: "https://100.99.1.2:29695" },
        { reach: "private-network", address: "https://10.8.0.2:29695" },
      ],
      noOtherComputersReason: null,
    });
  });

  it.each(["localhost", "127.0.0.1", "[::1]", "0.0.0.0"])("treats a window at %s as this computer", async (host) => {
    await expect(offered({ window: `http://${host}:8000` })).resolves.toEqual({
      addresses: [{ reach: "docker-same-computer", address: "https://host.docker.internal:8000" }],
      noOtherComputersReason: "NO_NETWORK",
    });
  });

  it("offers one address once", async () => {
    await expect(offered({
      window: "http://192.168.2.158:8000",
      network: { localNetwork: lan("192.168.2.158"), vpnAddresses: ["192.168.2.158"] },
    })).resolves.toEqual({
      addresses: [{ reach: "local-network", address: "https://192.168.2.158:8000" }],
      noOtherComputersReason: null,
    });
  });

  it("offers a container only the published address of its window, and says it cannot tell the others", async () => {
    await expect(offered({
      window: "http://localhost:8001",
      network: { runsInContainer: true, localNetwork: { networkId: "this-computer", addresses: [], allowed: false } },
    })).resolves.toEqual({
      addresses: [{ reach: "same-computer", address: "https://localhost:8001" }],
      noOtherComputersReason: "CONTAINER_CANNOT_TELL",
    });
  });

  it.each(["100.101.2.3", "node.tail1234.ts.net"])("offers a container the private network address its window uses (%s)", async (host) => {
    await expect(offered({ window: `http://${host}:8001`, network: { runsInContainer: true } })).resolves.toEqual({
      addresses: [{ reach: "private-network", address: `https://${host}:8001` }],
      noOtherComputersReason: null,
    });
  });

  it("offers a container nothing for another window address", async () => {
    await expect(offered({ window: "http://192.168.2.20:8001", network: { runsInContainer: true } })).resolves.toEqual({
      addresses: [],
      noOtherComputersReason: "CONTAINER_CANNOT_TELL",
    });
  });

  it("adds the https address of the window and of AUTOBYTEUS_SERVER_HOST", async () => {
    await expect(offered({
      window: "https://window.example.com:9443/settings?page=vault",
      configured: "https://configured.example.com",
    })).resolves.toEqual({
      addresses: [
        { reach: "https", address: "https://window.example.com:9443" },
        { reach: "https", address: "https://configured.example.com" },
      ],
      noOtherComputersReason: null,
    });
  });

  it("uses AUTOBYTEUS_SERVER_HOST, else the node's configured address, when the page gives none", async () => {
    const networkAddress = { configuredBaseUrl: "http://report.example.com:8100", localNetwork: lan("192.168.2.158") };
    await expect(offered({ configured: "http://configured.example.com:8200", network: networkAddress })).resolves.toMatchObject({
      addresses: [{ reach: "local-network", address: "https://192.168.2.158:8200" }],
    });
    await expect(offered({ network: networkAddress })).resolves.toMatchObject({
      addresses: [{ reach: "local-network", address: "https://192.168.2.158:8100" }],
    });
  });

  it.each(["ftp://192.168.2.158:8000", "http://user:secret@192.168.2.158:8000", "not an address"])(
    "offers nothing for a window address it cannot use (%s)", async (window) => {
      await expect(offered({ window, network: { localNetwork: lan("192.168.2.158") } })).resolves.toEqual({
        addresses: [],
        noOtherComputersReason: "NO_NETWORK",
      });
    });
});
