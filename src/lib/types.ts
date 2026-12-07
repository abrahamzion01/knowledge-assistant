/** Metadata about an ingested document. */
export interface DocumentMeta {
  id: string;
  name: string;
  /** File extension, e.g. "pdf", "docx", "txt", "md" */
  type: string;
  /** Original file size in bytes */
  size: number;
  /** Number of chunks the document was split into */
  chunkCount: number;
  /** ISO timestamp of ingestion */
  ingestedAt: string;
}

/** A chunk of a document together with its embedding vector. */
export interface StoredChunk {
  id: string;
  documentId: string;
  documentName: string;
  /** Position of this chunk within the document (0-based) */
  index: number;
  text: string;
  embedding: number[];
}

/** A chunk returned by similarity search, with its relevance score. */
export interface RetrievedChunk {
  chunk: StoredChunk;
  score: number;
}

/** Citation info sent to the client alongside an answer. */
export interface Source {
  documentId: string;
  documentName: string;
  chunkIndex: number;
  score: number;
  snippet: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
}
