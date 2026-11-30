import fs from 'fs/promises';
import { tool } from '../functional-tool.js';
import type { BaseTool } from '../base-tool.js';
import { ToolCategory } from '../tool-category.js';
import { defaultToolRegistry } from '../registry/tool-registry.js';
import { ParameterSchema, ParameterDefinition, ParameterType } from '../../utils/parameter-schema.js';
import { addFileToolPathParameters } from './file-tool-schema.js';
import { resolveFileToolPath } from './workspace-path-utils.js';
import { readMediaAsContextFile, type MediaReadContext } from './read-file-media.js';
import type { ContextFile } from '../../agent/message/context-file.js';
import { getMediaFileKindFromPath } from '../../utils/media-file-kind.js';
import {
  LINE_PATTERN,
  READ_FILE_TEXT_LIMIT_BYTES,
  describeSize,
  formatLine,
  isBinaryText,
  readFilePrefix,
  readLineRangeStreamed,
} from './read-file-text.js';

const DESCRIPTION = [
  'Reads content from a specified file. Supports optional 1-based inclusive line ranges via start_line/end_line.',
  'Each returned line is prefixed with its line number when include_line_numbers is true.',
  'A text file over 2 MiB is read in parts with start_line/end_line; one call returns at most 2 MiB of text and says where to continue.',
  'Image, audio and video files (by extension) are attached for the model to see in the next turn instead of being returned as text; line ranges do not apply to them, a kind the current model cannot take is refused, and other binary files are refused.',
  "File paths use trusted-local semantics: absolute paths are used directly; relative paths require an explicit absolute base_dir and are never resolved from workspace, process, or shell cd state.",
  'Raises ValueError if a relative path is given without an absolute base_dir or if line range arguments are invalid.',
  'Raises FileNotFoundError if the file does not exist.',
  'Raises IOError if file reading fails for other reasons.'
].join(' ');

const argumentSchema = new ParameterSchema();
addFileToolPathParameters(argumentSchema);
argumentSchema.addParameter(new ParameterDefinition({
  name: 'start_line',
  type: ParameterType.INTEGER,
  description: 'First line to return (1-based, inclusive). Text files only; omit to start at line 1.',
  required: false
}));
argumentSchema.addParameter(new ParameterDefinition({
  name: 'end_line',
  type: ParameterType.INTEGER,
  description: 'Last line to return (1-based, inclusive). Text files only; omit to read to the end.',
  required: false
}));
argumentSchema.addParameter(new ParameterDefinition({
  name: 'include_line_numbers',
  type: ParameterType.BOOLEAN,
  description: 'If true, prefix each returned line with its line number (default).',
  required: false,
  defaultValue: true
}));

type AgentContextLike = { agentId: string; workspaceRootPath?: string | null } & MediaReadContext;

export async function readFile(
  context: AgentContextLike,
  filePath: string,
  baseDir?: string | null,
  startLine?: number | null,
  endLine?: number | null,
  includeLineNumbers: boolean = true
): Promise<string | ContextFile> {
  const finalPath = resolveFileToolPath(context, filePath, baseDir);

  const mediaKind = getMediaFileKindFromPath(finalPath);
  if (mediaKind) {
    const hasLineRange = (startLine !== undefined && startLine !== null) || (endLine !== undefined && endLine !== null);
    if (hasLineRange) {
      throw new Error(
        `start_line and end_line apply to text files only; '${finalPath}' is ${mediaKind === 'video' ? 'a' : 'an'} ${mediaKind} file, ` +
          'so it was not loaded. Call read_file again without start_line and end_line, and do not claim to have inspected the file before it is loaded.'
      );
    }
    return readMediaAsContextFile(context, finalPath, mediaKind);
  }

  if (startLine !== undefined && startLine !== null && startLine < 1) {
    throw new Error(`start_line must be >= 1 when provided; got ${startLine}.`);
  }
  if (endLine !== undefined && endLine !== null && endLine < 1) {
    throw new Error(`end_line must be >= 1 when provided; got ${endLine}.`);
  }
  if (
    startLine !== undefined &&
    startLine !== null &&
    endLine !== undefined &&
    endLine !== null &&
    endLine < startLine
  ) {
    throw new Error(`end_line (${endLine}) must be >= start_line (${startLine}).`);
  }

  try {
    await fs.access(finalPath);
  } catch {
    throw new Error(`The file at resolved path ${finalPath} does not exist.`);
  }

  const couldNotRead = (error: unknown) =>
    new Error(`Could not read file at ${finalPath}: ${error instanceof Error ? error.message : String(error)}`);
  const binary = () => new Error(
    `The file '${finalPath}' is a binary file and cannot be read as text. read_file reads text files and image, audio and video files.`
  );

  // The size first (autobyteus-654 K1): a file over the limit is never loaded whole.
  let size: number;
  try {
    size = (await fs.stat(finalPath)).size;
  } catch (error) {
    throw couldNotRead(error);
  }
  if (size > READ_FILE_TEXT_LIMIT_BYTES) {
    let prefix: Uint8Array;
    try {
      prefix = await readFilePrefix(finalPath);
    } catch (error) {
      throw couldNotRead(error);
    }
    if (isBinaryText(prefix, true)) throw binary();
    const hasRange = (startLine !== undefined && startLine !== null) || (endLine !== undefined && endLine !== null);
    if (!hasRange) {
      throw new Error(
        `'${finalPath}' is ${describeSize(size)}, too large to read whole. ` +
          'Read it in parts with start_line and end_line (for example start_line=1, end_line=2000).'
      );
    }
    try {
      return await readLineRangeStreamed(finalPath, { startLine: startLine ?? 1, endLine: endLine ?? null, includeLineNumbers });
    } catch (error) {
      throw (error as NodeJS.ErrnoException | undefined)?.code ? couldNotRead(error) : error;
    }
  }

  let fileBytes: Buffer;
  try {
    fileBytes = await fs.readFile(finalPath);
  } catch (error) {
    throw couldNotRead(error);
  }
  if (isBinaryText(fileBytes, false)) throw binary();

  const lines = fileBytes.toString('utf8').match(LINE_PATTERN) ?? [];
  const selected: string[] = [];
  let lineNo = 0;

  for (const line of lines) {
    if (line === '') {
      continue;
    }
    lineNo += 1;
    if (startLine !== undefined && startLine !== null && lineNo < startLine) {
      continue;
    }
    if (endLine !== undefined && endLine !== null && lineNo > endLine) {
      break;
    }

    selected.push(formatLine(lineNo, line, includeLineNumbers));
  }

  return selected.join('');
}

const TOOL_NAME = 'read_file';
let cachedTool: BaseTool | null = null;

export function registerReadFileTool(): BaseTool {
  if (!defaultToolRegistry.getToolDefinition(TOOL_NAME)) {
    cachedTool = tool({
      name: TOOL_NAME,
      description: DESCRIPTION,
      argumentSchema,
      category: ToolCategory.FILE_SYSTEM,
      paramNames: ['context', 'path', 'base_dir', 'start_line', 'end_line', 'include_line_numbers']
    })(readFile) as BaseTool;
    return cachedTool;
  }

  if (!cachedTool) {
    cachedTool = defaultToolRegistry.createTool(TOOL_NAME) as BaseTool;
  }

  return cachedTool;
}
