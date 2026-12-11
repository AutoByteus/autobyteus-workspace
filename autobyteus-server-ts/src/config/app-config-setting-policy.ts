import { LOCAL_IMPORT_CREDENTIAL_ALIAS_NAMES } from "../secret-management/provisioning/local-import-credential-alias-registry.js";

export const forbiddenGenericSettingNames = new Set<string>([
  ...LOCAL_IMPORT_CREDENTIAL_ALIAS_NAMES,
  "QWEN_API_KEY",
  "ZHIPU_API_KEY",
  "OLLAMA_API_KEY",
  "GOOGLE_CSE_API_KEY",
  "CLAUDE_CODE_API_KEY",
  "CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR",
]);

export const retiredSettingNames = new Set<string>([
  "AUTOBYTEUS_STREAM_PARSER",
  // The removed Skill Improvement feature (and its earlier name, self evolution).
  "ENABLE_SKILL_IMPROVEMENT",
  "AUTOBYTEUS_RETROSPECTIVE_SKILL_IMPROVER_AGENT_DEFINITION_ID",
  "ENABLE_SELF_EVOLUTION",
  // The removed Applications on/off switch (autobyteus-774): Applications are always on.
  "ENABLE_APPLICATIONS",
]);

/**
 * Former settings of the server's state locations (autobyteus-623, DEC-008): the database, its type and the log folder
 * are always the data folder's own. Their lines are removed from a data folder's `.env` at startup (the file only).
 */
export const retiredLocationSettingNames = new Set<string>([
  "DATABASE_URL",
  "DB_TYPE",
  "AUTOBYTEUS_LOG_DIR",
]);
