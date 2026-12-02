/**
 * The tool-call argument names whose value is a call's one-line summary, by kind (autobyteus-609 D-E), read by the web's
 * summary (`getToolDisplaySummary`) for every card: live, reopened and on earlier pages (autobyteus-688: one fold of the
 * same frames). Within a kind the first present key wins; the web tries the kinds in this order: command, file,
 * recipient, task, text.
 *
 * Antigravity's own tools name their arguments in PascalCase and the node passes them through as they are
 * (`agy-stream-event-converter.ts`; the tools and arguments the node reads: `antigravity-translation.ts`), autobyteus-590:
 * `run_command` CommandLine; `read_file` Path; `view_file` AbsolutePath; `write_to_file` and `replace_file_content`
 * TargetFile; `list_dir` DirectoryPath; `grep_search` Query; `find_by_name` Pattern. A search's folder (SearchPath,
 * SearchDirectory) is not a summary key: a file key would win over the query, and what it looks for says more.
 *
 * The platform's agent tools (autobyteus-590 DEC-006): whom a message or a delegation addresses (`recipient`), and which
 * Task a Task tool reads or changes (`task`).
 */
export const TOOL_SUMMARY_ARGUMENT_KEYS = Object.freeze({
  file: Object.freeze(["path", "file_path", "filepath", "filename", "target_path", "Path", "AbsolutePath", "TargetFile", "DirectoryPath"] as const),
  command: Object.freeze(["command", "cmd", "script", "CommandLine"] as const),
  recipient: Object.freeze(["recipient_address"] as const),
  task: Object.freeze(["task_id"] as const),
  text: Object.freeze(["query", "Query", "Pattern", "prompt", "url", "message", "text", "title", "name", "raw"] as const),
});

export type ToolSummaryArgumentKind = keyof typeof TOOL_SUMMARY_ARGUMENT_KEYS;
export type ToolSummaryArgumentKey = (typeof TOOL_SUMMARY_ARGUMENT_KEYS)[ToolSummaryArgumentKind][number];
