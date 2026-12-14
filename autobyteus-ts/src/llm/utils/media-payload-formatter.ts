import axios from 'axios';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import mime from 'mime-types';
import { getMediaFileKindFromPath } from '../../utils/media-file-kind.js';

const getLookupPath = (mediaSource: string): string => {
  if (mediaSource.startsWith('data:')) {
    return '';
  }

  try {
    const parsed = new URL(mediaSource);
    return parsed.pathname;
  } catch {
    return mediaSource.split(/[?#]/, 1)[0] ?? mediaSource;
  }
};

/**
 * Determine MIME type of file.
 */
export function getMimeType(mediaSource: string): string {
  if (mediaSource.startsWith('data:')) {
    const header = mediaSource.slice(0, mediaSource.indexOf(',') >= 0 ? mediaSource.indexOf(',') : undefined);
    const mimeType = header.slice(5).split(';', 1)[0]?.trim();
    return mimeType || 'application/octet-stream';
  }

  const mimeType = mime.lookup(getLookupPath(mediaSource));
  return mimeType || 'application/octet-stream';
}

/**
 * Check if a string is a valid base64 encoded string.
 */
export function isBase64(s: string): boolean {
  if (typeof s !== 'string' || s.length === 0 || s.length % 4 !== 0) {
    return false;
  }
  // Standard regex for base64
  const regex = /^[A-Za-z0-9+/]*={0,2}$/;
  return regex.test(s);
}

/**
 * Whether `filePath` is a local media file the readers read from disk: a media extension and an existing regular file.
 * Synchronous (one `stat`), so the run's memory can use the same test when it pins a message's media.
 */
export function isValidMediaPath(filePath: string): boolean {
  try {
    if (!getMediaFileKindFromPath(filePath)) return false;
    return fsSync.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

async function isExistingFilePath(filePath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(filePath);
    return stat.isFile();
  } catch {
    return false;
  }
}

/**
 * Create properly structured data URI object for API.
 */
export function createDataUri(mimeType: string, base64Data: string): { type: string, image_url: { url: string } } {
  if (!base64Data || !isBase64(base64Data) || Buffer.from(base64Data, 'base64').length === 0) {
    throw new Error('Cannot create a media data URI from an empty or invalid base64 payload.');
  }
  return {
    type: "image_url",
    image_url: {
      url: `data:${mimeType};base64,${base64Data}`
    }
  };
}

/**
 * Downloads content from a URL and returns it as a base64 encoded string.
 */
export async function urlToBase64(url: string): Promise<string> {
  try {
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      // Allow self-signed certs in dev similar to python verify=False
      // httpsAgent: new https.Agent({ rejectUnauthorized: false }) // skipped for now to keep deps light unless needed
    });
    const encoded = Buffer.from(response.data).toString('base64');
    if (!encoded) {
      throw new Error(`Media URL '${url}' returned an empty payload.`);
    }
    return encoded;
  } catch (error) {
    console.error(`Failed to download from URL ${url}: ${error}`);
    throw error;
  }
}

/**
 * Reads a file from a local path and returns it as a base64 encoded string.
 */
export async function fileToBase64(filePath: string): Promise<string> {
  try {
    const data = await fs.readFile(filePath);
    if (data.length === 0) {
      throw new Error(`Media file '${filePath}' is empty.`);
    }
    return data.toString('base64');
  } catch (error) {
    console.error(`Failed to read and encode file at ${filePath}: ${error}`);
    throw error;
  }
}

/**
 * Orchestrator function that converts a media source (file path, URL, or existing base64)
 * into a base64 encoded string by delegating to specialized functions.
 */
export async function mediaSourceToBase64(mediaSource: string): Promise<string> {
  if (typeof mediaSource !== 'string' || mediaSource.trim().length === 0) {
    throw new Error('Invalid media source: the media payload is empty.');
  }

  if (mediaSource.startsWith('data:')) {
    const commaIndex = mediaSource.indexOf(',');
    if (commaIndex < 0) {
      throw new Error('Invalid data URI media source: missing payload separator.');
    }

    const header = mediaSource.slice(0, commaIndex).toLowerCase();
    const payload = mediaSource.slice(commaIndex + 1);
    if (header.includes(';base64')) {
      if (!isBase64(payload) || Buffer.from(payload, 'base64').length === 0) {
        throw new Error('Invalid data URI media source: the base64 payload is empty or invalid.');
      }
      return payload;
    }
    const encoded = Buffer.from(decodeURIComponent(payload), 'utf8').toString('base64');
    if (!encoded) {
      throw new Error('Invalid data URI media source: the decoded payload is empty.');
    }
    return encoded;
  }

  if (mediaSource.startsWith('http://') || mediaSource.startsWith('https://')) {
    return await urlToBase64(mediaSource);
  }

  if (isValidMediaPath(mediaSource)) {
    return await fileToBase64(mediaSource);
  }

  if (isBase64(mediaSource)) {
    if (Buffer.from(mediaSource, 'base64').length === 0) {
      throw new Error('Invalid media source: the base64 payload is empty.');
    }
    return mediaSource;
  }

  throw new Error("Invalid media source: not a valid file path, URL, or base64 string.");
}

/**
 * Converts a media source (data URI, local path, URL, or raw base64) into a data URI.
 */
export async function mediaSourceToDataUri(mediaSource: string): Promise<string> {
  if (mediaSource.startsWith('data:')) {
    await mediaSourceToBase64(mediaSource);
    return mediaSource;
  }

  if (mediaSource.startsWith('http://') || mediaSource.startsWith('https://')) {
    try {
      const response = await axios.get(mediaSource, { responseType: 'arraybuffer' });
      const headerContentType = response.headers?.['content-type'];
      const mimeTypeFromHeader = typeof headerContentType === 'string'
        ? headerContentType.split(';')[0].trim()
        : '';
      const mimeTypeFromPath = getMimeType(mediaSource);
      const mimeType = mimeTypeFromHeader || mimeTypeFromPath || 'application/octet-stream';
      const base64Data = Buffer.from(response.data).toString('base64');
      if (!base64Data) {
        throw new Error(`Media URL '${mediaSource}' returned an empty payload.`);
      }
      return `data:${mimeType};base64,${base64Data}`;
    } catch (error) {
      console.error(`Failed to convert URL to data URI ${mediaSource}: ${error}`);
      throw error;
    }
  }

  if (await isExistingFilePath(mediaSource)) {
    const base64Data = await fileToBase64(mediaSource);
    const mimeType = getMimeType(mediaSource);
    return `data:${mimeType};base64,${base64Data}`;
  }

  if (isBase64(mediaSource)) {
    if (Buffer.from(mediaSource, 'base64').length === 0) {
      throw new Error('Invalid media source: the base64 payload is empty.');
    }
    return `data:application/octet-stream;base64,${mediaSource}`;
  }

  throw new Error("Invalid media source: not a valid file path, URL, base64 string, or data URI.");
}
