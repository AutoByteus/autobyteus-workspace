const SENSITIVE_QUERY_KEYS = new Set([
  "access_token",
  "token",
  "auth",
  "authorization",
  "code",
  "pairing",
  "pairing_code",
  "pairingcode",
  "credential",
]);

const REDACTED_VALUE = "[REDACTED]";

/** The page token segment of an application page path: `/application-pages/<applicationId>/<pageToken>`. */
const APPLICATION_PAGE_TOKEN_SEGMENT = /(\/application-pages\/[^/?#]+\/)[^/?#]+/g;

const redactApplicationPageToken = (url: string): string =>
  url.replace(APPLICATION_PAGE_TOKEN_SEGMENT, `$1${REDACTED_VALUE}`);

const redactSearchParams = (params: URLSearchParams): URLSearchParams => {
  const redacted = new URLSearchParams();
  params.forEach((value, key) => {
    const normalizedKey = key.toLowerCase();
    redacted.append(key, SENSITIVE_QUERY_KEYS.has(normalizedKey) ? REDACTED_VALUE : value);
  });
  return redacted;
};

const rebuildRelativeUrl = (input: string): string => {
  const [beforeHash = "", hash = ""] = input.split("#", 2);
  const [path = "", query = ""] = beforeHash.split("?", 2);
  if (!query) {
    return input;
  }
  const redactedQuery = redactSearchParams(new URLSearchParams(query)).toString();
  return `${path}${redactedQuery ? `?${redactedQuery}` : ""}${hash ? `#${hash}` : ""}`;
};

/** The URL without credential-bearing query values and without an application page token. */
export const redactSensitiveUrl = (url: string): string => {
  const raw = redactApplicationPageToken(String(url ?? ""));
  if (!raw.includes("?")) {
    return raw;
  }

  try {
    const parsed = new URL(raw);
    parsed.search = redactSearchParams(parsed.searchParams).toString();
    return parsed.toString();
  } catch {
    return rebuildRelativeUrl(raw);
  }
};
