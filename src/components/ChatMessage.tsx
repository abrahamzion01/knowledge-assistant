"use client";

import type { ChatMessage as ChatMessageType, Source } from "@/lib/types";

function SourceList({ sources }: { sources: Source[] }) {
  return (
    <details className="mt-3 text-xs text-zinc-400">
      <summary className="cursor-pointer select-none hover:text-zinc-200">
        Sources ({sources.length})
      </summary>
      <ul className="mt-2 space-y-2">
        {sources.map((source, i) => (
          <li
            key={`${source.documentId}-${source.chunkIndex}`}
            className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium text-zinc-200">
                [{i + 1}] {source.documentName}
              </span>
              <span className="shrink-0 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
                chunk {source.chunkIndex + 1} · {source.score.toFixed(3)}
              </span>
            </div>
            <p className="mt-1.5 leading-snug text-zinc-500">{source.snippet}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}

export default function ChatMessage({ message }: { message: ChatMessageType }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-sky-600 px-4 py-2.5 text-sm leading-relaxed text-white">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="max-w-[85%]">
        <div className="whitespace-pre-wrap rounded-2xl rounded-bl-md border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm leading-relaxed text-zinc-100">
          {message.content || (
            <span className="inline-flex gap-1 py-1" aria-label="Thinking">
              <span className="size-1.5 animate-bounce rounded-full bg-zinc-500 [animation-delay:0ms]" />
              <span className="size-1.5 animate-bounce rounded-full bg-zinc-500 [animation-delay:150ms]" />
              <span className="size-1.5 animate-bounce rounded-full bg-zinc-500 [animation-delay:300ms]" />
            </span>
          )}
        </div>
        {message.sources && message.sources.length > 0 && (
          <SourceList sources={message.sources} />
        )}
      </div>
    </div>
  );
}
