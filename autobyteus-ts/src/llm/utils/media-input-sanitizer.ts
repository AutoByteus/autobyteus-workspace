import { promises as fs } from 'node:fs';
import path from 'node:path';
import {
  Message,
  type MessageMetadata,
  ToolCallPayload,
  ToolResultPayload,
} from './messages.js';
import type { MultimodalCapabilities } from '../multimodal-capabilities.js';
import { imageFitter, type ImageFileIdentity } from './image-fit/image-fitter.js';
import type { ImageSendLimits } from './image-fit/image-send-limits.js';
import { isValidMediaPath, mediaSourceToBase64 } from './media-payload-formatter.js';

export type MediaInputType = 'image' | 'audio' | 'video';
export type MediaInputDiagnosticReason = 'unsupported' | 'invalid' | 'too_large';

/**
 * The largest local media file (image, audio or video) the runtime reads and sends inline in a model request.
 * Larger files stay on disk: the agent opens them from their path.
 */
export const INLINE_MEDIA_MAX_BYTES = 25 * 1024 * 1024;

export type MediaInputDiagnostic = {
  mediaType: MediaInputType;
  reason: MediaInputDiagnosticReason;
  message: string;
};

export type SanitizedMediaInput = {
  outboundMessages: Message[];
  diagnostics: MediaInputDiagnostic[];
};

export type ModelMediaFacts = {
  multimodalCapabilities: MultimodalCapabilities;
  imageSendLimits: ImageSendLimits | null;
};

const cloneMetadata = (metadata: MessageMetadata | null): MessageMetadata | null =>
  metadata ? { ...metadata } : null;

const cloneToolPayload = (payload: Message['tool_payload']): Message['tool_payload'] => {
  if (payload instanceof ToolCallPayload) {
    return new ToolCallPayload(payload.toolCalls.map((call) => ({
      ...call,
      arguments: { ...call.arguments },
      nativeToolCallContext: call.nativeToolCallContext
        ? { ...call.nativeToolCallContext }
        : undefined,
    })));
  }
  if (payload instanceof ToolResultPayload) {
    return new ToolResultPayload(
      payload.toolCallId,
      payload.toolName,
      payload.toolResult,
      payload.toolError,
    );
  }
  return null;
};

const diagnostic = (
  mediaType: MediaInputType,
  reason: MediaInputDiagnosticReason,
): MediaInputDiagnostic => ({
  mediaType,
  reason,
  message: reason === 'unsupported'
    ? `The selected model does not support ${mediaType} input; the ${mediaType} was omitted from this request.`
    : reason === 'too_large'
      ? `The ${mediaType} file is larger than 25 MB and was not sent inline; the agent can open it from its path.`
      : `The ${mediaType} input was invalid or empty and was omitted from this request.`,
});

// Capture the identity with the inline-size check, before reading the file's bytes.
const localFileIdentity = async (source: string): Promise<ImageFileIdentity | null> => {
  if (!isValidMediaPath(source)) return null;
  try {
    const { size, mtimeMs } = await fs.stat(source);
    return { absolutePath: path.resolve(source), size, mtimeMs };
  } catch {
    return null;
  }
};

const sanitizeSources = async (
  sources: string[],
  mediaType: MediaInputType,
  model: ModelMediaFacts,
  diagnostics: MediaInputDiagnostic[],
): Promise<string[]> => {
  if (model.multimodalCapabilities[mediaType] === 'unsupported') {
    for (const _source of sources) diagnostics.push(diagnostic(mediaType, 'unsupported'));
    return [];
  }

  const identities = await Promise.all(sources.map(localFileIdentity));
  const inlineable = sources.flatMap((source, index) => {
    const fileIdentity = identities[index];
    if (fileIdentity && fileIdentity.size > INLINE_MEDIA_MAX_BYTES) {
      diagnostics.push(diagnostic(mediaType, 'too_large'));
      return [];
    }
    return [{ source, fileIdentity }];
  });

  if (mediaType !== 'image') return inlineable.map(({ source }) => source);

  const limits = model.imageSendLimits;
  const settled = await Promise.allSettled(inlineable.map(async ({ source, fileIdentity }) => {
    const base64 = await mediaSourceToBase64(source);
    if (!limits) return base64.length ? source : null;
    const result = await imageFitter.prepare({ base64, fileIdentity, limits });
    return result.ok ? result.dataUri : null;
  }));
  return settled.flatMap((result) => {
    if (result.status === 'fulfilled' && result.value) return [result.value];
    diagnostics.push(diagnostic(mediaType, 'invalid'));
    return [];
  });
};

/**
 * Build the provider-facing copy of messages without changing canonical memory.
 * Capability filtering and the non-empty image invariant are deliberately provider-neutral.
 */
export const sanitizeMediaInputMessages = async (
  messages: Message[],
  model: ModelMediaFacts,
): Promise<SanitizedMediaInput> => {
  const diagnostics: MediaInputDiagnostic[] = [];
  const outboundMessages: Message[] = [];

  for (const message of messages) {
    const imageUrls = await sanitizeSources(message.image_urls, 'image', model, diagnostics);
    const audioUrls = await sanitizeSources(message.audio_urls, 'audio', model, diagnostics);
    const videoUrls = await sanitizeSources(message.video_urls, 'video', model, diagnostics);

    outboundMessages.push(new Message(message.role, {
      content: message.content,
      reasoning_content: message.reasoning_content,
      image_urls: imageUrls,
      audio_urls: audioUrls,
      video_urls: videoUrls,
      tool_payload: cloneToolPayload(message.tool_payload),
      metadata: cloneMetadata(message.metadata),
    }));
  }

  return { outboundMessages, diagnostics };
};
