/**
 * `@autobyteus/application-frontend-sdk/computer-viewer` (autobyteus-995): a ready-made viewer of one of the
 * application's computers. `mountComputerViewer({ client, element, computerId })` puts it into the page.
 * The entry lives inside the viewer's folder: the package root never imports `computer-viewer/`.
 */
export { mountComputerViewer } from "./computer-viewer.js";
export type { ComputerViewerHandle, ComputerViewerOptions } from "./computer-viewer.js";
