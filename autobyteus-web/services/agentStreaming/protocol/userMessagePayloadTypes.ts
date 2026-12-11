
export type UserMessageContextFilePathPayloadType =
  | 'Audio'
  | 'Csv'
  | 'Docx'
  | 'Html'
  | 'Image'
  | 'Javascript'
  | 'Json'
  | 'Markdown'
  | 'Pdf'
  | 'Pptx'
  | 'Python'
  | 'Text'
  | 'Unknown'
  | 'Video'
  | 'Xlsx'
  | 'Xml'
  | string;

export interface UserMessageContextFilePathPayload {
  path: string;
  type?: UserMessageContextFilePathPayloadType | null;
}

export interface UserMessageProjectionPayload {
  content?: string | null;
  received_at?: string | null;
  message_id?: string | null;
  dedupe_key?: string | null;
  context_file_paths?: UserMessageContextFilePathPayload[];
  /** The peer node whose owner wrote it (autobyteus-677); null or absent for this node's person. */
  sender_peer_node?: string | null;
  /** The platform text the agent read in front of this message (autobyteus-83 REQ-011); absent for none. */
  preface?: string | null;
}
