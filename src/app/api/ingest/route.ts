import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { chunkText } from "@/lib/ingest/chunker";
import { extractText } from "@/lib/ingest/parsers";
import { embedTexts } from "@/lib/llm";
import { saveDocument } from "@/lib/retrieval/vectorStore";
import type { DocumentMeta, StoredChunk } from "@/lib/types";

interface IngestResult extends Partial<DocumentMeta> {
  name: string;
  ok: boolean;
  error?: string;
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const files = form.getAll("files").filter((f): f is File => f instanceof File);

    if (files.length === 0) {
      return NextResponse.json({ error: "No files provided." }, { status: 400 });
    }

    const results: IngestResult[] = [];

    for (const file of files) {
      try {
        const buffer = Buffer.from(await file.arrayBuffer());
        const text = await extractText(file.name, buffer);
        const chunks = chunkText(text);

        if (chunks.length === 0) {
          results.push({
            name: file.name,
            ok: false,
            error: "No extractable text found (scanned/image PDF?).",
          });
          continue;
        }

        const embeddings = await embedTexts(chunks);
        const documentId = randomUUID();
        const ext = file.name.toLowerCase().split(".").pop() ?? "";

        const stored: StoredChunk[] = chunks.map((c, i) => ({
          id: `${documentId}-${i}`,
          documentId,
          documentName: file.name,
          index: i,
          text: c,
          embedding: embeddings[i],
        }));

        const meta: DocumentMeta = {
          id: documentId,
          name: file.name,
          type: ext,
          size: file.size,
          chunkCount: chunks.length,
          ingestedAt: new Date().toISOString(),
        };

        await saveDocument(meta, stored);
        results.push({ ...meta, ok: true });
      } catch (err) {
        results.push({
          name: file.name,
          ok: false,
          error: err instanceof Error ? err.message : "Failed to ingest file.",
        });
      }
    }

    return NextResponse.json({ results });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ingestion failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
