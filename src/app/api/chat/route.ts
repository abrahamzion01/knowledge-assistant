import { NextRequest, NextResponse } from "next/server";
import { streamChatCompletion } from "@/lib/llm";
import { buildMessages, retrieve, toSources } from "@/lib/rag";

/**
 * RAG query endpoint.
 *
 * Response format (plain text stream):
 *   Line 1: JSON { sources: [...] }
 *   Rest:   the answer, streamed as plain text deltas.
 */
export async function POST(req: NextRequest) {
  try {
    const { question } = (await req.json()) as { question?: string };
    if (!question || !question.trim()) {
      return NextResponse.json(
        { error: "Missing question." },
        { status: 400 }
      );
    }

    const retrieved = await retrieve(question.trim());
    const messages = buildMessages(question.trim(), retrieved);
    const sources = toSources(retrieved);

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        controller.enqueue(
          encoder.encode(JSON.stringify({ sources }) + "\n")
        );
        try {
          for await (const delta of streamChatCompletion(messages)) {
            controller.enqueue(encoder.encode(delta));
          }
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Failed to generate answer.";
          controller.enqueue(encoder.encode(`\n\n[Error: ${message}]`));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Query failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
