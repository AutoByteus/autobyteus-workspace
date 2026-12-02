/**
 * The application page sandbox policy: what the node sends with everything it serves for an application page, so the
 * page runs in an opaque origin wherever its URL is opened, not only in Studio's sandboxed iframe. Scripts, form
 * submission handlers and dialogs are allowed; same origin, popups and top navigation are not.
 */
export const APPLICATION_PAGE_SANDBOX_POLICY = "sandbox allow-scripts allow-forms allow-modals";

export const CONTENT_SECURITY_POLICY_HEADER = "content-security-policy";
