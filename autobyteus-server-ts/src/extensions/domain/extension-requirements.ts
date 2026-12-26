/**
 * What an extension says the computer must have beyond `platforms` (autobyteus-94; docs/modules/extensions.md, part 1):
 * the optional `requires` of its description, which today names desktops. The reader accepts what a later AutoByteus may
 * add and remembers that it did not understand it.
 */

export type DesktopRequirement = Readonly<{ name: string; session: "wayland" | "x11" | null; minVersion: string | null }>;

/**
 * The desktop of the user signed in on the node's computer, in which the node was started; `null` where AutoByteus sees
 * none. `session` is the session type as the system gives it (`XDG_SESSION_TYPE`).
 */
export type UserDesktop = Readonly<{ name: string; version: string | null; session: string | null }>;

/** `unknownDesktop`: a desktop is named in a form this AutoByteus does not know; `unknown`: something else is needed that it does not know. */
export type ExtensionRequirements = Readonly<{ desktops: readonly DesktopRequirement[]; unknownDesktop: boolean; unknown: boolean }>;

const DESKTOP_KEYS: readonly string[] = ["name", "session", "minVersion"];
const DOTTED_NUMBERS = /^\d+(\.\d+)*$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readDesktop = (value: unknown): DesktopRequirement | null => {
  if (!isRecord(value) || !Object.keys(value).every((key) => DESKTOP_KEYS.includes(key))) return null;
  const { name, session, minVersion } = value;
  if (typeof name !== "string" || !name) return null;
  if (session !== undefined && session !== "wayland" && session !== "x11") return null;
  if (minVersion !== undefined && (typeof minVersion !== "string" || !DOTTED_NUMBERS.test(minVersion))) return null;
  return { name, session: session ?? null, minVersion: minVersion ?? null };
};

/** `null`: the field is absent. */
export const readRequirements = (value: unknown): ExtensionRequirements | null => {
  if (value === undefined) return null;
  if (!isRecord(value)) return { desktops: [], unknownDesktop: false, unknown: true };
  const unknown = Object.keys(value).some((key) => key !== "desktop");
  if (value.desktop === undefined) return { desktops: [], unknownDesktop: false, unknown };
  const named: readonly unknown[] = Array.isArray(value.desktop) ? value.desktop : [];
  const desktops = named.map(readDesktop).filter((desktop) => desktop !== null);
  return { desktops, unknownDesktop: !named.length || desktops.length < named.length, unknown };
};

/** Numbers with dots, compared number by number: `48` is met by 48.0 and 50.1. */
const isAtLeast = (version: string, minimum: string): boolean => {
  const have = version.split(".").map(Number);
  for (const [index, needed] of minimum.split(".").map(Number).entries()) {
    const part = have[index] ?? 0;
    if (part !== needed) return part > needed;
  }
  return true;
};

const fits = (required: DesktopRequirement, desktop: UserDesktop): boolean =>
  required.name === desktop.name
  && (required.session === null || required.session === desktop.session)
  && (required.minVersion === null || (desktop.version !== null && isAtLeast(desktop.version, required.minVersion)));

/**
 * Why this computer does not meet the requirements; `null` when it does. Something needed that is not known asks for a
 * newer AutoByteus. Desktops say something on Linux only (the Windows app's node is a Linux node): one that fits is enough.
 */
export const unmetRequirement = (
  requires: ExtensionRequirements, host: Readonly<{ platform: string; userDesktop: UserDesktop | null }>,
): "newerAutoByteus" | "desktop" | null => {
  if (requires.unknown) return "newerAutoByteus";
  if (!host.platform.startsWith("linux-") || (!requires.desktops.length && !requires.unknownDesktop)) return null;
  const { userDesktop } = host;
  if (userDesktop && requires.desktops.some((required) => fits(required, userDesktop))) return null;
  return requires.unknownDesktop ? "newerAutoByteus" : "desktop";
};

/** `GNOME with Wayland`; a session type other than Wayland or X11 is left out. */
const withSession = (desktop: string, session: string | null): string => {
  const shown = session === "wayland" ? "Wayland" : session === "x11" ? "X11" : null;
  return shown ? `${desktop} with ${shown}` : desktop;
};

/** The English words of a refusal for the desktop, after the extension's name; the card writes its own in the app's language. */
export const desktopRequirementText = (requires: ExtensionRequirements, userDesktop: UserDesktop | null): string => {
  const wanted = requires.desktops.map(({ name, session, minVersion }) =>
    withSession(minVersion ? `${name} ${minVersion} or newer` : name, session)).join(" or ");
  const seen = userDesktop
    ? `This computer runs ${withSession(userDesktop.version ? `${userDesktop.name} ${userDesktop.version}` : userDesktop.name, userDesktop.session)}.`
    : "AutoByteus does not see a desktop here.";
  return `works on ${wanted}. ${seen}`;
};
