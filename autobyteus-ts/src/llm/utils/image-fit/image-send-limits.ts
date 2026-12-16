/** Per-image ceilings for the model-facing request copy, independent of history length. */
export type ImageSendLimits = Readonly<{
  maxLongEdgePx: number;
  maxBase64Bytes: number;
}>;
