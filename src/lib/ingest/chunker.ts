/**
 * Splits extracted document text into overlapping chunks for embedding.
 *
 * Strategy:
 * - Prefer paragraph boundaries; merge small paragraphs up to TARGET_SIZE.
 * - Paragraphs longer than TARGET_SIZE are split on sentence boundaries.
 * - Each new chunk starts with a small tail of the previous chunk (overlap)
 *   so answers spanning a boundary remain retrievable.
 */

const TARGET_SIZE = 1200; // characters
const OVERLAP = 200; // characters carried over from the previous chunk

/** Split a paragraph into sentence-sized pieces of at most TARGET_SIZE chars. */
function splitLongParagraph(para: string): string[] {
  const sentences = para.match(/[^.!?…]+[.!?…]+["')\]]*\s*|\S[^.!?…]*$/g) ?? [para];
  const pieces: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    // Extremely long single sentence: hard-split it.
    if (sentence.length > TARGET_SIZE) {
      if (current.trim()) pieces.push(current.trim());
      current = "";
      for (let i = 0; i < sentence.length; i += TARGET_SIZE) {
        pieces.push(sentence.slice(i, i + TARGET_SIZE).trim());
      }
      continue;
    }
    if (current && current.length + sentence.length > TARGET_SIZE) {
      pieces.push(current.trim());
      current = sentence;
    } else {
      current += sentence;
    }
  }
  if (current.trim()) pieces.push(current.trim());
  return pieces;
}

function tail(text: string, size: number): string {
  if (text.length <= size) return text;
  // Start at a word boundary so the overlap reads cleanly.
  const slice = text.slice(-size);
  const space = slice.indexOf(" ");
  return space > 0 ? slice.slice(space + 1) : slice;
}

export function chunkText(text: string): string[] {
  const normalized = text
    .replace(/\r\n/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized) return [];

  const paragraphs = normalized.split(/\n\s*\n/);
  const chunks: string[] = [];
  let current = "";

  for (const p of paragraphs) {
    const para = p.trim();
    if (!para) continue;

    const pieces = para.length > TARGET_SIZE ? splitLongParagraph(para) : [para];

    for (const piece of pieces) {
      if (current && current.length + piece.length + 2 > TARGET_SIZE) {
        chunks.push(current.trim());
        current = tail(current, OVERLAP) + "\n\n" + piece;
      } else {
        current = current ? current + "\n\n" + piece : piece;
      }
    }
  }

  if (current.trim()) chunks.push(current.trim());
  return chunks;
}
