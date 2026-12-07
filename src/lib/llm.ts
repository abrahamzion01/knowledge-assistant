import OpenAI from "openai";

export const CHAT_MODEL = "gpt-4o-mini";
export const EMBEDDING_MODEL = "text-embedding-3-small";

/** Max inputs per embeddings API call. */
const EMBED_BATCH_SIZE = 100;

function getClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY is not set. Create a .env.local file in the project root with: OPENAI_API_KEY=sk-..."
    );
  }
  return new OpenAI({ apiKey });
}

/** Embed a batch of texts. Returns one vector per input, in order. */
export async function embedTexts(texts: string[]): Promise<number[][]> {
  const client = getClient();
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += EMBED_BATCH_SIZE) {
    const batch = texts.slice(i, i + EMBED_BATCH_SIZE);
    const res = await client.embeddings.create({
      model: EMBEDDING_MODEL,
      input: batch,
    });
    // API returns data sorted by index; be safe and sort explicitly.
    const sorted = [...res.data].sort((a, b) => a.index - b.index);
    out.push(...sorted.map((d) => d.embedding));
  }
  return out;
}

export async function embedText(text: string): Promise<number[]> {
  const [vec] = await embedTexts([text]);
  return vec;
}

export type ChatMessageInput = {
  role: "system" | "user" | "assistant";
  content: string;
};

/** Stream a chat completion, yielding text deltas as they arrive. */
export async function* streamChatCompletion(
  messages: ChatMessageInput[]
): AsyncGenerator<string> {
  const client = getClient();
  const stream = await client.chat.completions.create({
    model: CHAT_MODEL,
    messages,
    stream: true,
    temperature: 0.2,
  });
  for await (const part of stream) {
    const delta = part.choices[0]?.delta?.content;
    if (delta) yield delta;
  }
}
