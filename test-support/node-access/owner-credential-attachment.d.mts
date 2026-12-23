/** A fresh owner credential in the node's format (`own_` + 32 random bytes). */
export function createTestOwnerCredential(): string;
/** Whether a URL's host name is this computer: `localhost` or a loopback address. */
export function isLoopbackHost(hostname: string): boolean;
/** Patches this process's `fetch` and `http.request` to attach registered credentials; idempotent. */
export function installOwnerCredentialAttachment(): void;
/** Attaches `credential` to this process's `fetch` and `http.request` calls to the loopback node at `baseUrl`. */
export function attachOwnerCredential(baseUrl: string, credential: string): () => void;
/** Attaches `credential` to this process's requests to every loopback port without a credential of its own. */
export function attachOwnerCredentialToLoopback(credential: string): () => void;
