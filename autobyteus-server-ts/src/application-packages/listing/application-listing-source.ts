import { readSignedListSource, type SignedListSource } from "../../distribution/signed-list-source.js";

/**
 * Where the application listing comes from: the assets of the fixed release `listing` of
 * `AutoByteus/autobyteus-applications`, the same URL in every released AutoByteus, and the public key of AutoByteus's
 * applications listing signing key, built in (design-spec C-1; a key of its own, not the Extensions' one).
 *
 * A developer points a node at a listing of their own with `AUTOBYTEUS_APPLICATIONS_LISTING_URL` and
 * `AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY` (a PEM), read once at startup, to test an entry before it is released.
 * Whoever sets the node's environment already controls that computer, so this is no way around "only what AutoByteus
 * signed" (as for Extensions).
 */
export const APPLICATIONS_LISTING_URL =
  "https://github.com/AutoByteus/autobyteus-applications/releases/download/listing/applications-listing.json";

/**
 * The public half of AutoByteus's applications listing signing key: the text of `listing-public-key.pem` in
 * `AutoByteus/autobyteus-applications` (fingerprint SHA256:691c15d153e0f7fc4bd6e20c357742fc5f7ec1b0a20f93cabba2111b6d30bd36).
 * The key pair was created on 2026-12-03 by the setup script, on the founder's word (autobyteus-46); the private half
 * is that repository's secret `APPLICATIONS_LISTING_SIGNING_KEY`, and the founder keeps its backup.
 * It changes only together with the repository's key, as a coordinated change: every installed app refuses a listing
 * signed with another key.
 */
export const APPLICATIONS_LISTING_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAgsaGQcwMzFpzWOcWRd12o5ok30B6OqTTtKazPD/Ltpk=
-----END PUBLIC KEY-----
`;

export const readApplicationListingSource = (env: NodeJS.ProcessEnv = process.env): SignedListSource =>
  readSignedListSource(env, {
    url: APPLICATIONS_LISTING_URL,
    publicKeyPem: APPLICATIONS_LISTING_PUBLIC_KEY_PEM,
    urlVariable: "AUTOBYTEUS_APPLICATIONS_LISTING_URL",
    publicKeyVariable: "AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY",
  });
