// noVNC ships no types; this declares the part the SDK's computer screen uses (as autobyteus-web's `types/novnc.d.ts`).
declare module "@novnc/novnc" {
  interface RfbOptions {
    shared?: boolean;
  }

  export default class RFB extends EventTarget {
    /** A WebSocket URL, or an already created WebSocket that noVNC uses as its channel. */
    constructor(target: Element, urlOrChannel: string | WebSocket, options?: RfbOptions);

    viewOnly: boolean;
    clipViewport: boolean;
    scaleViewport: boolean;
    resizeSession: boolean;
    /** The CSS background around the picture. */
    background: string;

    /** Gives the picture's canvas the keyboard. */
    focus(options?: FocusOptions): void;
    disconnect(): void;
  }
}
