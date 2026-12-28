import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const InputZ = z.object({
  concept: z.string().trim().min(1).max(1500),
  tone: z.enum(["dry", "warm", "mythic", "tender", "sharp"]),
  detail: z.enum(["short", "full"]),
  name: z.string().max(80).optional(),
  baseUrl: z.string().trim().max(300).optional(),
  apiKey: z.string().max(500).optional(),
  model: z.string().trim().max(120).optional(),
});

export type PolishedDraft =
  | {
      ok: true;
      fields: {
        name: string;
        description: string;
        personality: string;
        scenario: string;
        first_mes: string;
        mes_example: string;
        creator_notes: string;
        system_prompt: string;
        tags: string[];
        alternate_greetings: string[];
        lore: { name: string; keys: string[]; content: string }[];
      };
    }
  | { ok: false; error: string };

function stripFence(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  return (fenced?.[1] ?? text).trim();
}

function parseModelJson(text: string): unknown | null {
  const candidates = [stripFence(text), text.trim()];
  for (const candidate of candidates) {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    const slice = start >= 0 && end > start ? candidate.slice(start, end + 1) : candidate;
    const cleaned = slice.replace(/,\s*([}\]])/g, "$1");
    try {
      return JSON.parse(cleaned);
    } catch (error) {
      console.error("[card-forge] json", error instanceof Error ? error.message : error);
      console.error(cleaned.slice(0, 300));
      console.error(cleaned.slice(-180));
    }
  }
  return null;
}

function clip(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function clipList(value: unknown, maxItems: number, maxLen: number): string[] {
  const list = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  return list
    .map((item) => clip(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function clipLore(value: unknown): { name: string; keys: string[]; content: string }[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 4).flatMap((item) => {
    const entry = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
    const content = clip(entry.content ?? entry.text, 1200);
    if (!content) return [];
    return [
      {
        name: clip(entry.name, 80) || "Note",
        keys: clipList(entry.keys ?? entry.key ?? entry.keywords, 8, 40),
        content,
      },
    ];
  });
}

function fromModel(value: unknown): PolishedDraft {
  const root = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const data = root.data && typeof root.data === "object" ? (root.data as Record<string, unknown>) : root;
  const name = clip(data.name, 80);
  const description = clip(data.description, 4500);
  const first_mes = clip(data.first_mes ?? data.first_message ?? data.greeting, 3500);
  if (!name || !description || !first_mes) {
    return { ok: false, error: "The draft was missing a name, description, or opening. The local card is unchanged." };
  }
  const book = data.character_book;
  const loreSource = Array.isArray(data.lore)
    ? data.lore
    : book && typeof book === "object" && Array.isArray((book as { entries?: unknown }).entries)
      ? (book as { entries: unknown[] }).entries
      : [];
  return {
    ok: true,
    fields: {
      name,
      description,
      personality: clip(data.personality, 2500),
      scenario: clip(data.scenario, 2500),
      first_mes,
      mes_example: clip(data.mes_example ?? data.example_dialogue, 3500),
      creator_notes: clip(data.creator_notes, 1800),
      system_prompt: clip(data.system_prompt, 1500),
      tags: clipList(data.tags, 8, 32),
      alternate_greetings: clipList(data.alternate_greetings ?? data.alternate_greeting, 2, 2500),
      lore: clipLore(loreSource),
    },
  };
}

export const polishCard = createServerFn({ method: "POST" })
  .validator((input: unknown) => InputZ.parse(input))
  .handler(async ({ data }): Promise<PolishedDraft> => {
    const customUrl = data.baseUrl?.trim() ?? "";
    const customKey = data.apiKey?.trim() ?? "";
    const model = data.model?.trim() ?? "";
    if (!model) return { ok: false, error: "Choose a model. Nothing is selected by default." };
    if (!customUrl) return { ok: false, error: "Add the base URL for that model." };

    const resolved = resolveChatUrl(customUrl);
    if (!resolved.ok) return resolved;
    if (!customKey && !resolved.local) {
      return { ok: false, error: "Add an API key for that URL. The local forge still works." };
    }

    const length =
      data.detail === "short"
        ? "Description under 80 words. Opening under 90 words."
        : "Description under 130 words. Opening under 110 words.";
    const body = {
      model,
      temperature: 0.7,
      max_tokens: 1400,
      messages: [
        {
          role: "system",
          content: `You write original fictional adults for SillyTavern character cards. Return one minified JSON object and nothing else. No markdown.
Keys: name, description, personality, scenario, first_mes, mes_example, creator_notes, system_prompt, tags (string array), alternate_greetings (string array, one item), lore (array of {name, keys, content}, two items).
Rules:
- Adults only. Never sexualize a minor. Never write explicit sexual content. If asked, refuse inside creator_notes and write a non-explicit scene.
- No real people. No copyrighted characters.
- {{char}} is the person in the premise. {{user}} just met them. Do not swap roles.
- mes_example uses <START> and {{char}}: lines.
- ${length}
- Voice: ${data.tone}. Concrete. No instant devotion. Close the JSON object.`,
        },
        {
          role: "user",
          content: `Premise: ${data.concept}${data.name ? `\nPreferred name: ${data.name}` : ""}`,
        },
      ],
    };

    let res: Response;
    try {
      res = await fetch(resolved.url, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(45000),
        headers: {
          "Content-Type": "application/json",
          ...(customKey ? { Authorization: `Bearer ${customKey}` } : {}),
        },
        body: JSON.stringify(body),
      });
    } catch {
      return { ok: false, error: "Could not reach that URL. The local card is unchanged." };
    }
    if (!res.ok) return { ok: false, error: `The model refused the draft (${res.status}). The local card is unchanged.` };

    let payload: { choices?: { message?: { content?: string } }[] };
    try {
      payload = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    } catch {
      return { ok: false, error: "The model answered, but not in card JSON. The local card is unchanged." };
    }
    const text = payload.choices?.[0]?.message?.content ?? "";
    const parsed = parseModelJson(text);
    if (!parsed) {
      console.error("[card-forge] unparsed model text", text.slice(0, 240));
      return { ok: false, error: "The model answered, but not in card JSON. The local card is unchanged." };
    }
    return fromModel(parsed);
  });

function resolveChatUrl(base: string): { ok: true; url: string; local: boolean } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(base);
  } catch {
    return { ok: false, error: "That URL is not valid." };
  }
  if (parsed.username || parsed.password) return { ok: false, error: "Put the key in the API key field, not the URL." };
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const local = host === "localhost" || host === "127.0.0.1" || host === "::1" || isPrivateIpv4(host);
  if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && local)) {
    return { ok: false, error: "Use https. http is only allowed for a local server." };
  }
  if (isBlockedHost(host)) return { ok: false, error: "That address is not allowed." };

  const trimmed = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "");
  const url = trimmed.endsWith("/chat/completions")
    ? trimmed
    : trimmed.endsWith("/v1")
      ? `${trimmed}/chat/completions`
      : `${trimmed}/v1/chat/completions`;
  return { ok: true, url, local };
}

function isPrivateIpv4(host: string) {
  const parts = host.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

function isBlockedHost(host: string) {
  if (host === "metadata.google.internal") return true;
  const parts = host.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part))) return false;
  const [a, b] = parts;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  return false;
}

