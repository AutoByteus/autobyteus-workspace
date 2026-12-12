import { describe, expect, it, vi } from "vitest";
import type { BearerCredentialVerifier, PeerRequestVerifier } from "../../../src/node-access/domain/credential-verification.js";
import { NodeCredentialResolver, type PhonePagePassForm } from "../../../src/node-access/services/node-credential-resolver.js";
import { NO_PHONE_PAGE_PASSES } from "../../helpers/node-access-test-gate.js";

/** Design DS-001: exactly one credential form per request; one verifier per kind (by prefix, or peer headers). */

const verifier = (prefix: string): BearerCredentialVerifier & { verify: ReturnType<typeof vi.fn> } => ({
  prefix,
  verify: vi.fn(async (credential: string) => ({ ok: true as const, identity: { kind: "owner" as const, credentialId: credential } })),
});
const peer = (): PeerRequestVerifier & { verify: ReturnType<typeof vi.fn> } => ({
  isSigned: (request) => request.headers["x-autobyteus-peer-signature"] !== undefined,
  verify: vi.fn(async () => ({ ok: true as const, identity: { kind: "peer" as const, nodeId: "srv_peer" } })),
});
const request = (
  headers: Record<string, string>,
  webSocketQueryCredential: string | null = null,
  applicationPage: { applicationId: string; pageToken: string } | null = null,
) => ({ method: "GET", pathWithQuery: "/graphql", headers, webSocketQueryCredential, applicationPage });
const DEVICE = `device_${"a".repeat(32)}`;
/** Phone page passes where `pp.<device>` on application `app_a` is the pass of `<device>`. */
const phonePages = (): PhonePagePassForm & { devices: { verifyDevice: ReturnType<typeof vi.fn> } } => ({
  passes: { readPhonePass: (applicationId, pageToken) => (applicationId === "app_a" && pageToken.startsWith("pp.") ? pageToken.slice(3) : null) },
  devices: { verifyDevice: vi.fn(async (deviceId: string) => ({ ok: true as const, identity: { kind: "phone" as const, deviceId } })) },
});

describe("NodeCredentialResolver", () => {
  it("NAS-14 a request without a credential is NODE_CREDENTIAL_REQUIRED (401)", async () => {
    const resolver = new NodeCredentialResolver([verifier("own_")], peer(), NO_PHONE_PAGE_PASSES);
    await expect(resolver.identify(request({}))).resolves.toMatchObject({ ok: false, refusal: { statusCode: 401, code: "NODE_CREDENTIAL_REQUIRED" } });
  });

  it("hands a Bearer credential or the WebSocket query credential to the verifier of its prefix", async () => {
    const owner = verifier("own_");
    const phone = verifier("mra_");
    const resolver = new NodeCredentialResolver([owner, phone], peer(), NO_PHONE_PAGE_PASSES);
    await resolver.identify(request({ authorization: "Bearer own_abc" }));
    await resolver.identify(request({}, "mra_xyz"));
    expect(owner.verify).toHaveBeenCalledWith("own_abc");
    expect(phone.verify).toHaveBeenCalledWith("mra_xyz");
  });

  it("NAS-12 a made-up credential, an unknown prefix, a malformed header or two credential forms are NODE_CREDENTIAL_INVALID", async () => {
    const owner = verifier("own_");
    const signed = peer();
    const resolver = new NodeCredentialResolver([owner], signed, NO_PHONE_PAGE_PASSES);
    for (const input of [
      request({ authorization: "Bearer xyz_unknown" }),
      request({ authorization: "Basic dXNlcg==" }),
      request({ authorization: "Bearer own_a" }, "own_b"),
      request({ authorization: "Bearer own_a", "x-autobyteus-peer-signature": "00" }),
    ]) {
      await expect(resolver.identify(input)).resolves.toMatchObject({ ok: false, refusal: { statusCode: 401, code: "NODE_CREDENTIAL_INVALID" } });
    }
    expect(owner.verify).not.toHaveBeenCalled();
    expect(signed.verify).not.toHaveBeenCalled();
  });

  it("hands a signed request to the peer verifier", async () => {
    const signed = peer();
    const resolver = new NodeCredentialResolver([verifier("own_")], signed, NO_PHONE_PAGE_PASSES);
    await expect(resolver.identify(request({ "x-autobyteus-peer-signature": "00" }))).resolves.toEqual({ ok: true, identity: { kind: "peer", nodeId: "srv_peer" } });
  });

  it("autobyteus-781 hands a phone page pass on an application page route to the device check", async () => {
    const pages = phonePages();
    const resolver = new NodeCredentialResolver([verifier("own_")], peer(), pages);
    await expect(resolver.identify(request({}, null, { applicationId: "app_a", pageToken: `pp.${DEVICE}` })))
      .resolves.toEqual({ ok: true, identity: { kind: "phone", deviceId: DEVICE } });
    expect(pages.devices.verifyDevice).toHaveBeenCalledWith(DEVICE);
  });

  it("autobyteus-781 an owner token, or a pass that is not this application's, is no credential form (401 REQUIRED)", async () => {
    const pages = phonePages();
    const resolver = new NodeCredentialResolver([verifier("own_")], peer(), pages);
    for (const page of [{ applicationId: "app_a", pageToken: "ownerTokenOfA" }, { applicationId: "app_b", pageToken: `pp.${DEVICE}` }]) {
      await expect(resolver.identify(request({}, null, page)))
        .resolves.toMatchObject({ ok: false, refusal: { statusCode: 401, code: "NODE_CREDENTIAL_REQUIRED" } });
    }
    expect(pages.devices.verifyDevice).not.toHaveBeenCalled();
  });

  it("autobyteus-781 a phone page pass with another credential form is NODE_CREDENTIAL_INVALID", async () => {
    const pages = phonePages();
    const owner = verifier("own_");
    const resolver = new NodeCredentialResolver([owner], peer(), pages);
    const page = { applicationId: "app_a", pageToken: `pp.${DEVICE}` };
    for (const input of [request({ authorization: "Bearer own_a" }, null, page), request({}, "own_a", page)]) {
      await expect(resolver.identify(input)).resolves.toMatchObject({ ok: false, refusal: { statusCode: 401, code: "NODE_CREDENTIAL_INVALID" } });
    }
    expect(owner.verify).not.toHaveBeenCalled();
    expect(pages.devices.verifyDevice).not.toHaveBeenCalled();
  });
});
