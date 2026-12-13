import type { Language } from "../types";

/**
 * Google's public web-translate endpoint. It needs no API key and returns
 * CORS headers, so translation happens inside the app instead of opening
 * translate.google.com in a new tab.
 */
const endpoint = "https://translate.googleapis.com/translate_a/single";
const maxChunkLength = 1500;

export const languageNames: Record<Language, string> = {
  en: "English",
  fa: "فارسی",
};

function extractTranslation(payload: unknown): string {
  if (!Array.isArray(payload) || !Array.isArray(payload[0])) return "";

  return (payload[0] as unknown[])
    .map((segment) =>
      Array.isArray(segment) && typeof segment[0] === "string"
        ? segment[0]
        : "",
    )
    .join("");
}

/** Splits long text so it stays inside the GET query limits of the endpoint. */
function chunkText(text: string): string[] {
  if (text.length <= maxChunkLength) return [text];

  const chunks: string[] = [];
  let rest = text;

  while (rest.length > maxChunkLength) {
    let cut = rest.lastIndexOf("\n", maxChunkLength);
    if (cut < maxChunkLength / 2) cut = rest.lastIndexOf(" ", maxChunkLength);
    if (cut < maxChunkLength / 2) cut = maxChunkLength;

    chunks.push(rest.slice(0, cut));
    rest = rest.slice(cut).replace(/^\s+/, "");
  }

  if (rest) chunks.push(rest);
  return chunks;
}

export async function translateText(
  text: string,
  from: Language,
  to: Language,
  signal?: AbortSignal,
): Promise<string> {
  const chunks = chunkText(text.trim());
  const parts: string[] = [];

  for (const chunk of chunks) {
    const params = new URLSearchParams({
      client: "gtx",
      sl: from,
      tl: to,
      dt: "t",
      q: chunk,
    });
    const response = await fetch(`${endpoint}?${params.toString()}`, {
      signal,
    });

    if (!response.ok) {
      throw new Error(`Translation request failed (${response.status})`);
    }

    parts.push(extractTranslation(await response.json()));
  }

  return parts.join("\n");
}
