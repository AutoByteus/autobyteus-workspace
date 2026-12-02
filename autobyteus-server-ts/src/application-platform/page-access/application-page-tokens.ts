import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * The application page tokens (node access model, application pages): the unguessable path segment that tells an
 * application's own page from every other `Origin: null` content. `base64url(HMAC-SHA256(processSecret, applicationId))`,
 * 43 characters. The secret is made when the process starts and is never stored or logged, so a restart makes new
 * tokens. A token is not a credential: page routes still need the owner credential (NA-1).
 */
export class ApplicationPageTokens {
  readonly #secret = randomBytes(32);

  tokenFor(applicationId: string): string {
    return createHmac("sha256", this.#secret).update(applicationId, "utf8").digest("base64url");
  }

  /** Whether `token` is this application's token; compared in constant time. */
  verify(applicationId: string, token: string): boolean {
    const expected = Buffer.from(this.tokenFor(applicationId), "utf8");
    const given = Buffer.from(token, "utf8");
    return given.length === expected.length && timingSafeEqual(given, expected);
  }
}
