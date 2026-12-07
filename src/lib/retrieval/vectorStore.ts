import { promises as fs } from "fs";
import path from "path";
import type {
  DocumentMeta,
  RetrievedChunk,
  StoredChunk,
} from "@/lib/types";

/**
 * Local vector store.
 *
 * Keeps everything in memory for fast cosine-similarity search and persists
 * to data/index.json (atomic write via tmp + rename) so the index survives
 * server restarts. Swap this module out for Postgres/pgvector or Pinecone
 * later — the rest of the app only uses the exported functions.
 */

const DATA_DIR = path.join(process.cwd(), "data");
const INDEX_PATH = path.join(DATA_DIR, "index.json");

interface PersistedIndex {
  documents: DocumentMeta[];
  chunks: StoredChunk[];
}

let index: PersistedIndex | null = null;
let loading: Promise<PersistedIndex> | null = null;

async function load(): Promise<PersistedIndex> {
  if (index) return index;
  if (!loading) {
    loading = (async () => {
      try {
        const raw = await fs.readFile(INDEX_PATH, "utf8");
        const parsed = JSON.parse(raw) as PersistedIndex;
        index = {
          documents: parsed.documents ?? [],
          chunks: parsed.chunks ?? [],
        };
      } catch {
        index = { documents: [], chunks: [] };
      }
      return index;
    })();
  }
  return loading;
}

async function persist(): Promise<void> {
  if (!index) return;
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${INDEX_PATH}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(index));
  await fs.rename(tmp, INDEX_PATH);
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/** Insert (or replace, by document name) a document and its embedded chunks. */
export async function saveDocument(
  meta: DocumentMeta,
  chunks: StoredChunk[]
): Promise<void> {
  const idx = await load();
  // Replace any earlier version of the same document.
  const existing = idx.documents.find(
    (d) => d.name.toLowerCase() === meta.name.toLowerCase()
  );
  if (existing) {
    idx.documents = idx.documents.filter((d) => d.id !== existing.id);
    idx.chunks = idx.chunks.filter((c) => c.documentId !== existing.id);
  }
  idx.documents.push(meta);
  idx.chunks.push(...chunks);
  await persist();
}

export async function listDocuments(): Promise<DocumentMeta[]> {
  const idx = await load();
  return [...idx.documents].sort(
    (a, b) => b.ingestedAt.localeCompare(a.ingestedAt)
  );
}

export async function deleteDocument(id: string): Promise<boolean> {
  const idx = await load();
  const exists = idx.documents.some((d) => d.id === id);
  if (!exists) return false;
  idx.documents = idx.documents.filter((d) => d.id !== id);
  idx.chunks = idx.chunks.filter((c) => c.documentId !== id);
  await persist();
  return true;
}

export async function getStats(): Promise<{
  documents: number;
  chunks: number;
}> {
  const idx = await load();
  return { documents: idx.documents.length, chunks: idx.chunks.length };
}

/** Nearest-neighbour search: top-k chunks by cosine similarity. */
export async function search(
  queryEmbedding: number[],
  k = 5
): Promise<RetrievedChunk[]> {
  const idx = await load();
  return idx.chunks
    .map((chunk) => ({
      chunk,
      score: cosineSimilarity(queryEmbedding, chunk.embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
