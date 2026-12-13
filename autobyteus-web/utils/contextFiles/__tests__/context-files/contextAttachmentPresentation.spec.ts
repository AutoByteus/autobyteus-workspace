import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createUploadedContextAttachment,
  createWorkspaceContextAttachment,
  hydrateContextAttachment,
} from '../../contextAttachmentModel';
import { contextAttachmentPresentation } from '../../contextAttachmentPresentation';

const { downloadContextFileMock } = vi.hoisted(() => ({ downloadContextFileMock: vi.fn(async () => undefined) }));
vi.mock('~/utils/contextFiles/contextFileDownload', () => ({ downloadContextFile: downloadContextFileMock }));

const { getServerBaseUrlMock, getServerUrlsMock } = vi.hoisted(() => ({
  getServerBaseUrlMock: vi.fn(() => 'https://app.example'),
  getServerUrlsMock: vi.fn(() => ({ rest: 'https://api.example/rest' })),
}));

vi.mock('~/utils/browserServerConfig', () => ({
  getBrowserServerBaseUrl: getServerBaseUrlMock,
  getBrowserServerUrls: getServerUrlsMock,
}));

describe('contextAttachmentPresentation.openAttachment', () => {
  const openWorkspaceFile = vi.fn();
  const openFilePreview = vi.fn();
  const openBrowserUrl = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('opens workspace-path attachments through the workspace file opener', () => {
    const attachment = createWorkspaceContextAttachment('/Users/normy/project/notes.txt', 'Text');

    contextAttachmentPresentation.openAttachment(attachment, {
      workspaceId: 'ws-1',
      openWorkspaceFile,
      openFilePreview,
      openBrowserUrl,
    });

    expect(openWorkspaceFile).toHaveBeenCalledWith('/Users/normy/project/notes.txt', 'ws-1');
    expect(openFilePreview).not.toHaveBeenCalled();
    expect(openBrowserUrl).not.toHaveBeenCalled();
  });

  it('routes previewable uploaded images into the file viewer', () => {
    const attachment = createUploadedContextAttachment({
      storedFilename: 'ctx_upload__proof.png',
      locator: 'https://node.example/rest/runs/run-1/context-files/ctx_upload__proof.png',
      displayName: 'proof.png',
      phase: 'final',
      type: 'Image',
    });

    contextAttachmentPresentation.openAttachment(attachment, {
      workspaceId: 'ws-1',
      openWorkspaceFile,
      openFilePreview,
      openBrowserUrl,
    });

    expect(openFilePreview).toHaveBeenCalledWith(
      'https://node.example/rest/runs/run-1/context-files/ctx_upload__proof.png',
      'ws-1',
      { contextFile: true },
    );
    expect(openWorkspaceFile).not.toHaveBeenCalled();
    expect(openBrowserUrl).not.toHaveBeenCalled();
  });

  it('routes previewable external images into the file viewer', () => {
    const attachment = hydrateContextAttachment({
      locator: 'https://cdn.example.com/image.png',
      displayName: 'image.png',
      type: 'Image',
    });

    contextAttachmentPresentation.openAttachment(attachment, {
      workspaceId: 'ws-1',
      openWorkspaceFile,
      openFilePreview,
      openBrowserUrl,
    });

    expect(openFilePreview).toHaveBeenCalledWith('https://cdn.example.com/image.png', 'ws-1', { contextFile: false });
    expect(openWorkspaceFile).not.toHaveBeenCalled();
    expect(openBrowserUrl).not.toHaveBeenCalled();
  });

  it('builds fixed-authority URLs for embedded absolute workspace images', () => {
    const attachment = createWorkspaceContextAttachment('/Users/Normy/proof 100%#1.png', 'Image');

    expect(contextAttachmentPresentation.resolveImagePreviewUrl(attachment, {
      isEmbeddedElectronRuntime: true,
    })).toBe('local-file://local/Users/Normy/proof%20100%25%231.png');
  });

  it('permits canonical external local-file URLs but never opens unsupported metadata', () => {
    const canonical = hydrateContextAttachment({
      locator: 'local-file://local/Users/Normy/proof%20100%25%231.png',
      type: 'Image',
    });
    const unsupported = hydrateContextAttachment({
      locator: 'local-file://opaque/image.png',
      type: 'Image',
    });

    expect(contextAttachmentPresentation.isOpenable(canonical)).toBe(true);
    expect(contextAttachmentPresentation.resolveImagePreviewUrl(canonical)).toBe(
      'local-file://local/Users/Normy/proof%20100%25%231.png',
    );
    expect(contextAttachmentPresentation.isOpenable(unsupported)).toBe(false);
    expect(contextAttachmentPresentation.resolveImagePreviewUrl(unsupported)).toBeNull();

    contextAttachmentPresentation.openAttachment(unsupported, {
      workspaceId: 'ws-1',
      openWorkspaceFile,
      openFilePreview,
      openBrowserUrl,
    });

    expect(openWorkspaceFile).not.toHaveBeenCalled();
    expect(openFilePreview).not.toHaveBeenCalled();
    expect(openBrowserUrl).not.toHaveBeenCalled();
  });

  it('falls back to browser-open behavior when image preview has failed', () => {
    const attachment = createUploadedContextAttachment({
      storedFilename: 'ctx_upload__proof.png',
      locator: 'https://node.example/rest/runs/run-1/context-files/ctx_upload__proof.png',
      displayName: 'proof.png',
      phase: 'final',
      type: 'Image',
    });

    contextAttachmentPresentation.openAttachment(attachment, {
      workspaceId: 'ws-1',
      openWorkspaceFile,
      openFilePreview,
      openBrowserUrl,
      failedKeys: new Set([attachment.id]),
    });

    expect(openBrowserUrl).toHaveBeenCalledWith('https://node.example/rest/runs/run-1/context-files/ctx_upload__proof.png');
    expect(openFilePreview).not.toHaveBeenCalled();
    expect(openWorkspaceFile).not.toHaveBeenCalled();
  });

  // autobyteus-101 SR-002: one rule on the desktop and in a browser. A file the viewer can show opens in the in-app file
  // viewer as a context file (its text read by its node URL); any other file downloads under the name it was sent with.
  const uploaded = (displayName: string) => createUploadedContextAttachment({
    storedFilename: `ctx_upload__${displayName}`,
    locator: `/rest/runs/run-1/context-files/ctx_upload__${displayName}`,
    displayName,
    phase: 'final',
    type: 'Unknown',
  });

  it.each(['app.log', 'fix.patch', 'x.diff', 'report.pdf', 'notes.txt', 'clip.mp4'])(
    'opens an uploaded %s in the in-app file viewer, never a browser window (autobyteus-101)', (name) => {
      contextAttachmentPresentation.openAttachment(uploaded(name), { workspaceId: 'ws-1', openWorkspaceFile, openFilePreview, openBrowserUrl });
      expect(openFilePreview).toHaveBeenCalledWith(expect.stringMatching(new RegExp(`^https?://[^/]+/rest/runs/run-1/context-files/ctx_upload__${name.replace('.', '\\.')}$`)), 'ws-1', { contextFile: true });
      expect(openBrowserUrl).not.toHaveBeenCalled();
      expect(downloadContextFileMock).not.toHaveBeenCalled();
    });

  it.each(['x.zip', 'logs.tar.gz', 'tool.exe', 'README.bin', 'Makefile'])(
    'downloads an uploaded %s under its own name, with no preview (autobyteus-101)', (name) => {
      expect(contextAttachmentPresentation.isViewable(uploaded(name))).toBe(false);
      contextAttachmentPresentation.openAttachment(uploaded(name), { workspaceId: 'ws-1', openWorkspaceFile, openFilePreview, openBrowserUrl });
      expect(downloadContextFileMock).toHaveBeenCalledWith(expect.stringMatching(new RegExp(`^https?://[^/]+/rest/runs/run-1/context-files/ctx_upload__${name.replace('.', '\\.')}$`)), name);
      expect(openFilePreview).not.toHaveBeenCalled();
      expect(openBrowserUrl).not.toHaveBeenCalled();
    });
});
