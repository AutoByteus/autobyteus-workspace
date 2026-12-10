import { valueOrJsonText } from "autobyteus-ts/tools/tool-argument-json-text.js";
import {
  normalizeExplicitAbsoluteLocalReferenceFiles,
  validateExplicitAbsoluteLocalReferenceFile,
  type ExplicitAbsoluteLocalReferenceFileValidationError,
  type NormalizeExplicitAbsoluteLocalReferenceFilesResult,
} from "../../services/reference-files/absolute-local-reference-files.js";

export type ExplicitAgentCommunicationReferenceFileValidationError =
  ExplicitAbsoluteLocalReferenceFileValidationError;

export type NormalizeExplicitAgentCommunicationReferenceFilesResult =
  NormalizeExplicitAbsoluteLocalReferenceFilesResult;

export const validateExplicitAgentCommunicationReferenceFile =
  validateExplicitAbsoluteLocalReferenceFile;

export const normalizeExplicitAgentCommunicationReferenceFiles = (
  rawReferenceFiles: unknown,
): NormalizeExplicitAgentCommunicationReferenceFilesResult =>
  // A list the model wrote as JSON text is the list it spells (autobyteus-88); other text is refused as before.
  normalizeExplicitAbsoluteLocalReferenceFiles(valueOrJsonText(rawReferenceFiles, "array"));
