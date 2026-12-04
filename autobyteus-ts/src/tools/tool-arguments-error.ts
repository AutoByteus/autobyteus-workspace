/**
 * A tool refused its arguments because they do not fit its argument schema. The message names
 * the problems. The tool phase tells this refusal from other tool failures by the class, so a
 * tool called through `call_tool` can be answered with its definition. It keeps the `Error`
 * name, so the text a model reads is the same as for a plain `Error`.
 */
export class ToolArgumentsError extends Error {}
