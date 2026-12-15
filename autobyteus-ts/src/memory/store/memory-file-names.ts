export const RAW_TRACES_ACTIVE_MEMORY_FILE_NAME = 'raw_traces_active.jsonl';
export const WORKING_CONTEXT_SNAPSHOT_FILE_NAME = 'working_context_snapshot.json';
export const COMPACTION_LINEAGE_FILE_NAME = 'compaction_lineage.jsonl';
/** The folder, next to `working_context_snapshot.json`, that holds the media files the run's history refers to. */
export const WORKING_CONTEXT_MEDIA_FOLDER_NAME = 'working_context_media';

export const MEMORY_FILE_NAMES = {
  rawTracesActive: RAW_TRACES_ACTIVE_MEMORY_FILE_NAME,
  workingContextSnapshot: WORKING_CONTEXT_SNAPSHOT_FILE_NAME,
  compactionLineage: COMPACTION_LINEAGE_FILE_NAME,
} as const;
