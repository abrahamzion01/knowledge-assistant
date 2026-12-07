"use client";

import type { DocumentMeta } from "@/lib/types";

interface DocumentSidebarProps {
  documents: DocumentMeta[];
  isUploading: boolean;
  onUpload: (files: FileList | null) => void;
  onDelete: (id: string) => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocumentSidebar({
  documents,
  isUploading,
  onUpload,
  onDelete,
}: DocumentSidebarProps) {
  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-zinc-800 bg-zinc-950">
      <div className="border-b border-zinc-800 px-4 py-4">
        <h1 className="text-sm font-semibold text-zinc-100">
          Knowledge Assistant
        </h1>
        <p className="mt-0.5 text-xs text-zinc-500">
          Upload documents, then ask questions about them.
        </p>
      </div>

      <div className="px-4 py-4">
        <label
          className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-dashed px-4 py-5 text-center transition ${
            isUploading
              ? "border-sky-700 bg-sky-950/30 text-sky-400"
              : "border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:bg-zinc-900"
          }`}
        >
          <span className="text-lg leading-none">{isUploading ? "⏳" : "📄"}</span>
          <span className="text-xs font-medium">
            {isUploading ? "Ingesting…" : "Upload documents"}
          </span>
          <span className="text-[10px] text-zinc-500">PDF · DOCX · TXT · MD</span>
          <input
            type="file"
            multiple
            accept=".pdf,.docx,.txt,.md,.markdown"
            className="hidden"
            disabled={isUploading}
            onChange={(e) => {
              onUpload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      <div className="flex items-center justify-between px-4 pb-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Documents
        </h2>
        <span className="text-xs text-zinc-600">{documents.length}</span>
      </div>

      <ul className="flex-1 space-y-1 overflow-y-auto px-2 pb-4">
        {documents.length === 0 && (
          <li className="px-2 py-3 text-xs text-zinc-600">
            No documents yet. Upload a file to get started.
          </li>
        )}
        {documents.map((doc) => (
          <li
            key={doc.id}
            className="group flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-zinc-900"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-zinc-200" title={doc.name}>
                {doc.name}
              </p>
              <p className="text-[10px] text-zinc-500">
                {doc.chunkCount} chunks · {formatSize(doc.size)}
              </p>
            </div>
            <button
              onClick={() => onDelete(doc.id)}
              className="shrink-0 rounded p-1 text-zinc-600 opacity-0 transition group-hover:opacity-100 hover:bg-zinc-800 hover:text-red-400"
              title="Delete document"
              aria-label={`Delete ${doc.name}`}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
