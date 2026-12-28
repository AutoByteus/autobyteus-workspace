/**
 * The two semantic memory sections of a run in an application's memory home, exactly as the requirements give them
 * (autobyteus-978 DEC-002). The node's wording is asserted where the sections were introduced.
 */
export const applicationSemanticSections = (agentFolder: string, globalFolder: string): string =>
  `## Semantic Memory\n\nYour semantic memory is the folder \`${agentFolder}\`. It belongs to you and is shared by all your runs in this application. Write the reusable knowledge you learn there as documents; how you organize them is up to you and your skills.\n\n## Global Semantic Memory\n\nThe global semantic memory of this application is the folder \`${globalFolder}\`. It is shared by every agent of this application: facts that are true for everyone, such as what the product is, the words it uses and the user's standing rules. Read it when you need such facts. Write there only what is true for every agent; keep what only you need in your own semantic memory.`;
