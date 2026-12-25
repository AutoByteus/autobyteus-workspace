/**
 * Saves a small text the app holds as a file (autobyteus-945: a VPN configuration an extension page made): an object URL
 * clicked as a download, which is the system's save dialog on the desktop and the download in a browser.
 */
export const saveTextFile = (fileName: string, content: string): void => {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
  Object.assign(document.createElement('a'), { href: url, download: fileName }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
