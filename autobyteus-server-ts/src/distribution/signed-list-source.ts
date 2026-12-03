/** Where a signed list comes from: the URL of its JSON (its signature is the same URL with `.sig`) and the PEM of the Ed25519 public key it must verify with. */
export type SignedListSource = Readonly<{
  url: string;
  publicKeyPem: string;
}>;

/** An area's built-in source and the names of the environment variables that override it. */
export type SignedListSourceDefaults = SignedListSource & Readonly<{
  urlVariable: string;
  publicKeyVariable: string;
}>;

/**
 * The developer-override rule of every signed list (Extensions' catalog, the application listing): the built-in URL and
 * key, unless the named environment variables hold a non-blank value (trimmed), each one independently. A node reads it
 * once, at startup. Whoever sets a node's environment already controls that computer, so this is no way around "only
 * what AutoByteus signed". An area keeps only its constants (its built-in URL and key and the two variable names).
 */
export const readSignedListSource = (env: NodeJS.ProcessEnv, defaults: SignedListSourceDefaults): SignedListSource => {
  const url = env[defaults.urlVariable]?.trim();
  const publicKeyPem = env[defaults.publicKeyVariable]?.trim();
  return { url: url || defaults.url, publicKeyPem: publicKeyPem || defaults.publicKeyPem };
};
