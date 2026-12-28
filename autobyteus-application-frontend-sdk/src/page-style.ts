/** Adds one of the SDK's style elements to a page's document once; `marker` is the attribute that finds it again. */
export const addPageStyleOnce = (doc: Document, marker: string, css: string): void => {
  if (doc.head.querySelector(`style[${marker}]`)) return;
  const style = doc.createElement("style");
  style.setAttribute(marker, "");
  style.textContent = css;
  doc.head.append(style);
};
