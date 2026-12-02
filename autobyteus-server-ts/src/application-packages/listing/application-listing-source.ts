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
 * `AutoByteus/autobyteus-applications`. It changes only together with the repository's key, as a coordinated change:
 * every installed app refuses a listing signed with another key.
 */
export const APPLICATIONS_LISTING_PUBLIC_KEY_PEM = "";

export const readApplicationListingSource = (env: NodeJS.ProcessEnv = process.env): SignedListSource =>
  readSignedListSource(env, {
    url: APPLICATIONS_LISTING_URL,
    publicKeyPem: APPLICATIONS_LISTING_PUBLIC_KEY_PEM,
    urlVariable: "AUTOBYTEUS_APPLICATIONS_LISTING_URL",
    publicKeyVariable: "AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY",
  });
