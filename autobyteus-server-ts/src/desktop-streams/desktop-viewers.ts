import type { ClientIdentity } from "../node-access/domain/client-identity.js";
import type { DesktopClose } from "./desktop-stream.js";
import type { DesktopMode } from "./rfb-viewer-input-filter.js";

/** At most this many desktop streams at once on this node, of every kind and every desktop (REQ-019). */
export const DESKTOP_MAX_STREAMS = 4;
/** At most this many streams per paired phone (REQ-019). */
export const DESKTOP_MAX_STREAMS_PER_PHONE = 2;

/** Who opened a stream: the client identity the node's request gate established for its upgrade. */
export type DesktopViewer = ClientIdentity;

/** What the registry needs from a stream: closing it, and hearing that it ended. */
export type AdmittedDesktopStream = {
  close(close: DesktopClose): void;
  onEnd(listener: () => void): void;
};

/** A refusal names the limit that refused the stream and how many streams that limit already counted. */
export type DesktopAdmission =
  | "admitted"
  | Readonly<{ refused: "too-many"; limit: "node" | "phone"; openStreams: number }>;

/** How the route asks: the stream's mode, and its log label and 4429 reason for the refusal line. */
export type DesktopAdmissionRequest = Readonly<{ mode: DesktopMode; logLabel: string; tooManyReason: string }>;

type Entry = Readonly<{ viewer: DesktopViewer; stream: AdmittedDesktopStream }>;

/**
 * The node's open desktop streams: one instance counts the node desktop's and every computer desktop's streams
 * together (data-contract §2.1). It admits a stream within the limits (before the stream connects to the desktop)
 * and forgets it when it ends. A revoked phone's or disabled Phone Access's open streams are closed by the node's
 * request gate, which keeps every open socket by client identity (NA-11).
 */
export class DesktopViewers {
  private readonly entries = new Set<Entry>();

  admit(viewer: DesktopViewer, stream: AdmittedDesktopStream, request: DesktopAdmissionRequest): DesktopAdmission {
    if (this.entries.size >= DESKTOP_MAX_STREAMS) return refuse(viewer, request, "node", this.entries.size);
    if (viewer.kind === "phone") {
      const sameDevice = [...this.entries].filter((entry) =>
        entry.viewer.kind === "phone" && entry.viewer.deviceId === viewer.deviceId).length;
      if (sameDevice >= DESKTOP_MAX_STREAMS_PER_PHONE) return refuse(viewer, request, "phone", sameDevice);
    }
    const entry: Entry = { viewer, stream };
    this.entries.add(entry);
    stream.onEnd(() => this.entries.delete(entry));
    return "admitted";
  }
}

const LIMIT_MAX: Readonly<Record<"node" | "phone", number>> = {
  node: DESKTOP_MAX_STREAMS,
  phone: DESKTOP_MAX_STREAMS_PER_PHONE,
};

/** One metadata-only line per refusal: no device ID, credential or address (REQ-006). */
const refuse = (
  viewer: DesktopViewer,
  request: DesktopAdmissionRequest,
  limit: "node" | "phone",
  openStreams: number,
): DesktopAdmission => {
  console.info(
    `[${request.logLabel}] stream refused reason=${request.tooManyReason} limit=${limit} mode=${request.mode}`
    + ` viewer=${viewer.kind} open=${openStreams} max=${LIMIT_MAX[limit]}`,
  );
  return { refused: "too-many", limit, openStreams };
};
