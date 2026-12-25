/**
 * Extensions an application requires (autobyteus-72): the ids it declares in `application.json`
 * (`requiredExtensions`), and what the node says about each of them to the application's screens and page. It is
 * information for the user and the page; a missing extension blocks nothing.
 */

export const APPLICATION_REQUIRED_EXTENSION_STATES = [
  /** Installed, turned on and ready. */
  "ready",
  "notInstalled",
  /** Installed and turned off. */
  "off",
  /** Installing, updating, failed, or turned on and not ready (as its server part reports it). */
  "notReady",
  /** A newer AutoByteus is needed for the version that is offered. */
  "needsNewerAutoByteus",
  /** Not offered to this node: no build for it, a node in a container, an unknown id, or a standalone host. */
  "notAvailable",
] as const;

export type ApplicationRequiredExtensionState = (typeof APPLICATION_REQUIRED_EXTENSION_STATES)[number];

export type ApplicationRequiredExtension = {
  /** The declared extension id. */
  id: string;
  /** The extension's name; the id when the node does not know the extension. */
  name: string;
  /** The name by locale, when the extension has translations. */
  nameTranslations: Readonly<Record<string, string>> | null;
  state: ApplicationRequiredExtensionState;
};

export class ApplicationRequiredExtensionsDeclarationParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApplicationRequiredExtensionsDeclarationParseError";
  }
}

/** The one rule for `requiredExtensions`: absent or `null` is none; else extension ids, each once. */
export const parseApplicationRequiredExtensions = (
  value: unknown,
  fieldName = "requiredExtensions",
): readonly string[] => {
  if (value === undefined || value === null) return Object.freeze([]);
  if (!Array.isArray(value)) {
    throw new ApplicationRequiredExtensionsDeclarationParseError(`${fieldName} must be an array of extension ids.`);
  }
  const ids = new Set<string>();
  value.forEach((entry, index) => {
    if (typeof entry !== "string" || !entry.trim()) {
      throw new ApplicationRequiredExtensionsDeclarationParseError(`${fieldName}[${index}] must be an extension id.`);
    }
    if (ids.has(entry)) {
      throw new ApplicationRequiredExtensionsDeclarationParseError(`${fieldName} contains duplicate id '${entry}'.`);
    }
    ids.add(entry);
  });
  return Object.freeze([...ids]);
};
