import { fetchAuthorizedResourceBlob } from '~/utils/remoteAccess/authorizedResourceUrl';

/**
 * Saves a message's attached file under the name it was sent with (autobyteus-101 SR-002), as the Task context list
 * does: its node URL read with the window's credential, then an object URL clicked as a download. On the desktop that is
 * Electron's save dialog; in a browser, its download. Only for a file the app's viewer cannot show: never a preview.
 */
export const downloadContextFile = async (url: string, displayName: string): Promise<void> => {
  const blob = await fetchAuthorizedResourceBlob(url);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = displayName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
};
