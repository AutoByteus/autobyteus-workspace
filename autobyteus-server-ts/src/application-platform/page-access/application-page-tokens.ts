import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { PhonePagePassReader } from "../../node-access/domain/credential-verification.js";

/** The phone page pass's prefix: owner tokens are base64url and never contain `.`, so the two are told apart by shape. */
const PHONE_PASS_PREFIX = "pp.";
const DEVICE_ID_PATTERN = /^device_[0-9a-f]{32}$/;

const sameText = (given: string, expected: string): boolean => {
  const left = Buffer.from(given, "utf8");
  const right = Buffer.from(expected, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
};

/**
 * The application page tokens (node access model, application pages): the unguessable path segment that tells an
 * application's own page from every other `Origin: null` content. The secret is made when the process starts and is
 * never stored or logged, so a restart makes new segments.
 * - The owner token, `base64url(HMAC-SHA256(processSecret, applicationId))`, 43 characters, is not a credential: page
 *   routes still need the owner credential (NA-1).
 * - The phone page pass (autobyteus-781, DEC-002), `pp.<deviceId>.<mac>` with
 *   `mac = base64url(HMAC-SHA256(processSecret, "phone-page-pass\0" + applicationId + "\0" + deviceId))`, names one paired
 *   phone on one application's page routes; the gate reads it as that phone's credential form. This is its only parser.
 */
export class ApplicationPageTokens implements PhonePagePassReader {
  readonly #secret = randomBytes(32);

  tokenFor(applicationId: string): string {
    return createHmac("sha256", this.#secret).update(applicationId, "utf8").digest("base64url");
  }

  /** The page path segment the page descriptor gives a paired phone for this application. */
  phonePassFor(applicationId: string, deviceId: string): string {
    return `${PHONE_PASS_PREFIX}${deviceId}.${this.phonePassMac(applicationId, deviceId)}`;
  }

  /** The device ID when `pageToken` is this application's phone pass (compared in constant time), otherwise `null`. */
  readPhonePass(applicationId: string, pageToken: string): string | null {
    if (!pageToken.startsWith(PHONE_PASS_PREFIX)) return null;
    const rest = pageToken.slice(PHONE_PASS_PREFIX.length);
    const separator = rest.lastIndexOf(".");
    const deviceId = rest.slice(0, Math.max(separator, 0));
    if (!DEVICE_ID_PATTERN.test(deviceId)) return null;
    return sameText(rest.slice(separator + 1), this.phonePassMac(applicationId, deviceId)) ? deviceId : null;
  }

  /** Whether `pageToken` is this application's page path segment: its owner token or one of its phone passes. */
  isPagePathOf(applicationId: string, pageToken: string): boolean {
    return sameText(pageToken, this.tokenFor(applicationId)) || this.readPhonePass(applicationId, pageToken) !== null;
  }

  private phonePassMac(applicationId: string, deviceId: string): string {
    return createHmac("sha256", this.#secret)
      .update(`phone-page-pass\0${applicationId}\0${deviceId}`, "utf8")
      .digest("base64url");
  }
}
