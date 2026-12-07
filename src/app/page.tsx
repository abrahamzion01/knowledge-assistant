"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ChatMessage from "@/components/ChatMessage";
import DocumentSidebar from "@/components/DocumentSidebar";
import type {
  ChatMessage as ChatMessageType,
  DocumentMeta,
  Source,
} from "@/lib/types";

const EXAMPLE_QUESTIONS = [
  "What are the admission requirements?",
  "Summarize the examination policies.",
  "What are the school fees?",
];

export default function Home() {
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [documents, setDocuments] = useState<DocumentMeta[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const refreshDocuments = useCallback(async () => {
    try {
      const res = await fetch("/api/documents");
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents);
      }
    } catch {
      // Sidebar stays stale; non-fatal.
    }
  }, []);

  useEffect(() => {
    refreshDocuments();
  }, [refreshDocuments]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function uploadFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setError(null);
    try {
      const form = new FormData();
      for (const file of Array.from(files)) form.append("files", file);

      const res = await fetch("/api/ingest", { method: "POST", body: form });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setError(data?.error ?? `Upload failed (${res.status}).`);
        return;
      }

      const failures = (data.results ?? []).filter(
        (r: { ok: boolean }) => !r.ok
      );
      if (failures.length > 0) {
        setError(
          failures
            .map((f: { name: string; error: string }) => `${f.name}: ${f.error}`)
            .join(" · ")
        );
      }
      await refreshDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  }

  async function deleteDocumentById(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/documents?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "Failed to delete document.");
      }
      await refreshDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete.");
    }
  }

  async function ask(question: string) {
    const trimmed = question.trim();
    if (!trimmed || isLoading) return;

    setError(null);
    setInput("");
    setMessages((prev) => [
      ...prev,
      { role: "user", content: trimmed },
      { role: "assistant", content: "" },
    ]);
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? `Request failed (${res.status}).`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let raw = "";
      let headerLen = 0;
      let sources: Source[] = [];
      let headerDone = false;

      const applyUpdate = () => {
        const answer = raw.slice(headerLen);
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = { role: "assistant", content: answer, sources };
          return next;
        });
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        raw += decoder.decode(value, { stream: true });

        if (!headerDone) {
          const nl = raw.indexOf("\n");
          if (nl === -1) continue;
          try {
            sources = JSON.parse(raw.slice(0, nl)).sources ?? [];
          } catch {
            sources = [];
          }
          headerLen = nl + 1;
          headerDone = true;
        }
        applyUpdate();
      }
      applyUpdate();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last?.role === "assistant" && !last.content) {
          next[next.length - 1] = { ...last, content: `⚠️ ${message}` };
        }
        return next;
      });
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-zinc-950 text-zinc-100">
      <DocumentSidebar
        documents={documents}
        isUploading={isUploading}
        onUpload={uploadFiles}
        onDelete={deleteDocumentById}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-zinc-800 px-6 py-3">
          <span className="text-sm font-medium text-zinc-300">
            Ask your documents anything
          </span>
          <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[10px] text-zinc-500">
            RAG · gpt-4o-mini · text-embedding-3-small
          </span>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
          {messages.length === 0 ? (
            <div className="mx-auto flex max-w-lg flex-col items-center pt-16 text-center">
              <div className="text-4xl">💬</div>
              <h2 className="mt-4 text-lg font-semibold text-zinc-200">
                Ask your knowledge base
              </h2>
              <p className="mt-1.5 text-sm text-zinc-500">
                Upload documents in the sidebar, then ask a question. Answers are
                generated only from your documents, with citations.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {EXAMPLE_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => ask(q)}
                    className="rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message, i) => (
              <ChatMessage key={i} message={message} />
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="mx-6 mb-2 rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="border-t border-zinc-800 p-4"
        >
          <div className="mx-auto flex max-w-3xl items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  ask(input);
                }
              }}
              rows={1}
              placeholder={
                documents.length === 0
                  ? "Upload documents first, then ask a question…"
                  : "Ask a question about your documents…"
              }
              className="max-h-40 flex-1 resize-none rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-zinc-600"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="rounded-xl bg-sky-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isLoading ? "…" : "Ask"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
