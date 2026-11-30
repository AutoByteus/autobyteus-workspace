import { AxiosError } from 'axios';
import { describe, expect, it } from 'vitest';
import {
  ContextFileUploadError,
  contextFileUploadErrorFromAxios,
  contextFileUploadFailureFor,
  failureOfUploadError,
  groupContextFileFailures,
} from '../contextFileUploadFailure';

const axiosFailure = (status: number | undefined, data?: unknown) => {
  const error = new AxiosError('Request failed');
  if (status !== undefined) error.response = { status, data, statusText: '', headers: {}, config: {} as never };
  return error;
};

describe('context-file upload failures', () => {
  it('maps a refusal to one reason: type, a full disk, no response, anything else (no size refusal, autobyteus-673)', () => {
    expect(contextFileUploadFailureFor({ status: 415, code: 'CONTEXT_FILE_TYPE_UNSUPPORTED' })).toEqual({ reason: 'unsupported_type' });
    // autobyteus-673 REQ-005: a full disk on the node.
    expect(contextFileUploadFailureFor({ status: 507, code: 'CONTEXT_FILE_DISK_FULL' })).toEqual({ reason: 'disk_full' });
    expect(contextFileUploadFailureFor({ status: 507 })).toEqual({ reason: 'other' });
    expect(contextFileUploadFailureFor({})).toEqual({ reason: 'interrupted' });
    for (const input of [
      { status: 413 }, // a proxy's own 413 carries no code
      { status: 413, code: 'CONTEXT_FILE_TOO_LARGE' }, // the node sends none any more: an old node's refusal is generic
      { status: 500 },
    ]) {
      expect(contextFileUploadFailureFor(input)).toEqual({ reason: 'other' });
    }
  });

  it('translates the composer transport error (top-level code) and a lost connection', () => {
    expect(contextFileUploadErrorFromAxios(axiosFailure(415, { code: 'CONTEXT_FILE_TYPE_UNSUPPORTED' })).failure).toEqual({ reason: 'unsupported_type' });
    expect(contextFileUploadErrorFromAxios(axiosFailure(507, { code: 'CONTEXT_FILE_DISK_FULL', detail: 'x' })).failure).toEqual({ reason: 'disk_full' });
    expect(contextFileUploadErrorFromAxios(axiosFailure(undefined)).failure).toEqual({ reason: 'interrupted' });
    expect(contextFileUploadErrorFromAxios(axiosFailure(400, { detail: 'owner is required.' })).failure).toEqual({ reason: 'other' });
    expect(contextFileUploadErrorFromAxios(new Error('boom')).failure).toEqual({ reason: 'other' });
  });

  it('reads the failure of an upload error and treats any other error as "other"', () => {
    expect(failureOfUploadError(new ContextFileUploadError({ reason: 'interrupted' }))).toEqual({ reason: 'interrupted' });
    expect(failureOfUploadError(new Error('Uploaded file is too large.'))).toEqual({ reason: 'other' });
    expect(failureOfUploadError('x')).toEqual({ reason: 'other' });
  });

  it('groups by reason in first-failure order', () => {
    const groups = groupContextFileFailures([
      { fileName: 'a.mp4', failure: { reason: 'disk_full' } },
      { fileName: 'c.exe', failure: { reason: 'unsupported_type' } },
      { fileName: 'd.mp4', failure: { reason: 'disk_full' } },
      { fileName: 'e.png', failure: { reason: 'other' } },
      { fileName: 'f.png', failure: { reason: 'other' } },
    ]);
    expect(groups.map((g) => [g.key, g.fileNames])).toEqual([
      ['disk_full', ['a.mp4', 'd.mp4']],
      ['unsupported_type', ['c.exe']],
      ['other', ['e.png', 'f.png']],
    ]);
  });
});
