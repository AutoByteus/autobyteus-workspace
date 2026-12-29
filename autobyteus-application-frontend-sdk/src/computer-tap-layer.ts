/**
 * A layer over the picture that reports a tap, for a host with its own viewer: noVNC's canvas keeps clicks to itself.
 * No text or name: the page's own Take over is the named way. Returns the layer's removal.
 */
export const showComputerTapLayer = (page: Document, box: HTMLElement, onTap: () => void): (() => void) => {
  const layer = page.createElement("div");
  layer.style.cssText = "position:absolute;inset:0";
  layer.addEventListener("click", onTap);
  box.appendChild(layer);
  // iPhone web views: after a drag that scrolls the page from over noVNC's canvas, the next tap anywhere on the page is
  // taken for a hover (mouse moved, no click). A tap with a touch listener on its path is not, and the document is on
  // every path.
  const hearTouches = () => {};
  page.addEventListener("touchstart", hearTouches, { passive: true });
  return () => {
    page.removeEventListener("touchstart", hearTouches);
    layer.remove();
  };
};
