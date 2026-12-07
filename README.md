# Knowledge Assistant (RAG)

An AI-powered research assistant that answers questions about **your documents** —
PDFs, Word files, and text/Markdown files — using Retrieval-Augmented Generation (RAG).

Upload documents → ask questions → get answers **grounded in your files, with citations**.

## How it works

```
Upload → extract text → chunk → embed (OpenAI) → local vector index
Ask   → embed question → top-k cosine similarity → LLM answers from context + citations
```

| Layer | Tech |
|---|---|
| Web app | Next.js (App Router) + Tailwind CSS |
| LLM | OpenAI `gpt-4o-mini` (streamed) |
| Embeddings | OpenAI `text-embedding-3-small` |
| Vector store | Local in-memory index, persisted to `data/index.json` |
| Parsers | `pdf-parse` (PDF), `mammoth` (DOCX), native (TXT/MD) |

## Setup

1. **Node.js 20+** required.

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Add your OpenAI API key** — create `.env.local` in the project root:
   ```
   OPENAI_API_KEY=sk-your-key-here
   ```
   Get a key at https://platform.openai.com/api-keys

4. **Run the dev server**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000

## Usage

1. **Upload documents** in the sidebar (PDF, DOCX, TXT, MD). Each file is parsed,
   chunked, embedded, and added to the index. Re-uploading the same filename replaces it.
2. **Ask a question** in the chat. The answer streams in, followed by a
   **Sources** section showing which document chunks were used (with relevance scores).
3. **Delete documents** with the ✕ button to remove them from the index.

## Project structure

```
src/
├── app/
│   ├── page.tsx                 # Chat + upload UI
│   └── api/
│       ├── ingest/route.ts      # POST — upload & ingest files
│       ├── documents/route.ts   # GET/DELETE — manage documents
│       └── chat/route.ts        # POST — streaming RAG answers
├── lib/
│   ├── ingest/parsers.ts        # PDF/DOCX/TXT text extraction
│   ├── ingest/chunker.ts        # Overlapping text chunker
│   ├── retrieval/vectorStore.ts # Local vector index (cosine similarity)
│   ├── llm.ts                   # OpenAI client: embeddings + streaming chat
│   ├── rag.ts                   # Retrieve → build prompt → cite sources
│   └── types.ts
└── components/
    ├── ChatMessage.tsx          # Message bubbles + source citations
    └── DocumentSidebar.tsx      # Upload panel + document list
```

## Notes & limits

- The vector index lives in `data/index.json` (gitignored). Perfect for hundreds of
  documents; for larger collections or multi-user deployments, swap
  `src/lib/retrieval/vectorStore.ts` for Postgres + pgvector or Pinecone.
- Scanned/image-only PDFs contain no extractable text and will be skipped.
- Answers are generated only from ingested documents — the model is instructed to
  say when the answer isn't in your files.

## Upgrade ideas

- Chat history & follow-up questions
- URL/web-page ingestion
- Evaluation harness for answer quality
- Auth + multi-tenancy (e.g. per-university workspaces)
