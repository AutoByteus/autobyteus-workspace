import { describe, expect, it } from "vitest";
import { redactSensitiveUrl } from "../../../src/api/security/redact-sensitive-url.js";

describe("redactSensitiveUrl", () => {
  it("redacts websocket access tokens while preserving useful path and non-sensitive query", () => {
    expect(redactSensitiveUrl("/ws/agent/run-1?access_token=secret&view=live")).toBe(
      "/ws/agent/run-1?access_token=%5BREDACTED%5D&view=live",
    );
  });

  it("redacts mixed-case sensitive keys", () => {
    expect(redactSensitiveUrl("http://node/graphql?PairingCode=abc&foo=bar")).toBe(
      "http://node/graphql?PairingCode=%5BREDACTED%5D&foo=bar",
    );
  });

  it("redacts mobile pairing payload query while preserving non-sensitive diagnostics", () => {
    expect(redactSensitiveUrl("/mobile?pairing=eyJwYWlyaW5nQ29kZSI6InNlY3JldCJ9&source=qr")).toBe(
      "/mobile?pairing=%5BREDACTED%5D&source=qr",
    );
  });

  it("redacts pairing code query variants", () => {
    expect(redactSensitiveUrl("/mobile?pairing_code=secret-one&pairingCode=secret-two&status=check")).toBe(
      "/mobile?pairing_code=%5BREDACTED%5D&pairingCode=%5BREDACTED%5D&status=check",
    );
  });

  it("redacts generic credential query variants if they appear in diagnostics", () => {
    expect(redactSensitiveUrl("/rest/remote-access/settings?credential=mra_secret&status=check")).toBe(
      "/rest/remote-access/settings?credential=%5BREDACTED%5D&status=check",
    );
  });

  it("redacts the page token of an application page path, with or without a query", () => {
    const token = "Xc1dummyPageToken0123456789abcdefghijklmnop";
    expect(redactSensitiveUrl(`/rest/application-pages/pkg%3Aapp/${token}/backend/graphql`)).toBe(
      "/rest/application-pages/pkg%3Aapp/[REDACTED]/backend/graphql",
    );
    expect(redactSensitiveUrl(`/ws/application-pages/app/${token}/backend/notifications?access_token=secret`)).toBe(
      "/ws/application-pages/app/[REDACTED]/backend/notifications?access_token=%5BREDACTED%5D",
    );
    expect(redactSensitiveUrl(`http://127.0.0.1:8000/rest/application-pages/app/${token}/assets/ui/index.html?x=1`)).not.toContain(token);
  });
});
