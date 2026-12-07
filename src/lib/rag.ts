import { embedText } from "@/lib/llm";
import { search } from "@/lib/retrieval/vectorStore";
import type { RetrievedChunk, Source } from "@/lib/types";

/** How many chunks to retrieve per question. */
const TOP_K = 5;

const RAG_SYSTEM_PROMPT = `You are a precise knowledge assistant. Answer the user's question using ONLY the numbered context passages provided below.

Rules:
- Base every factual claim on the context passages. Do not use outside knowledge or invent details.
- Cite passages inline using their numbers, e.g. [1] or [2][3], right after the claim they support.
- If the context does not contain enough information to answer, say so clearly and suggest what the user could look for instead.
- Be concise and well-structured. Use short paragraphs or bullet lists where helpful.`;

/** Embed the question and run nearest-neighbour search over the index. */
export async function retrieve(
  question: string,
  k: number = TOP_K
): Promise<RetrievedChunk[]> {
  const queryEmbedding = await embedText(question);
  return search(queryEmbedding, k);
}

/** Format retrieved chunks as numbered context passages for the prompt. */
export function buildContext(retrieved: RetrievedChunk[]): string {
  return retrieved
    .map(
      ({ chunk }, i) =>
        `[${i + 1}] (source: ${chunk.documentName}, chunk ${chunk.index + 1})\n${chunk.text}`
    )
    .join("\n\n---\n\n");
}

/** Map retrieved chunks to citation metadata for the client. */
export function toSources(retrieved: RetrievedChunk[]): Source[] {
  return retrieved.map(({ chunk, score }, i) => ({
    documentId: chunk.documentId,
    documentName: chunk.documentName,
    chunkIndex: chunk.index,
    score: Math.round(score * 1000) / 1000,
    snippet: chunk.text.slice(0, 280) + (chunk.text.length > 280 ? "…" : ""),
    // Expose the citation number used in the prompt.
    ...({ citationNumber: i + 1 } as object),
  }));
}

/** Build the message list for the chat completion. */
export function buildMessages(question: string, retrieved: RetrievedChunk[]) {
  if (retrieved.length === 0) {
    return [
      {
        role: "system" as const,
        content:
          "You are a knowledge assistant, but the document index is currently empty. Tell the user to upload documents first, and that you cannot answer from documents until they do.",
      },
      { role: "user" as const, content: question },
    ];
  }

  return [
    { role: "system" as const, content: RAG_SYSTEM_PROMPT },
    {
      role: "user" as const,
      content: `Context passages:\n\n${buildContext(retrieved)}\n\nQuestion: ${question}`,
    },
  ];
}
