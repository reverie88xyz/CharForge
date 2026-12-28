import type { CardFields, CardRecord, LoreEntry } from "@/lib/cards/types";
import { emptyFields, emptyLore } from "@/lib/cards/types";

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function asBook(value: unknown, fallbackName: string) {
  if (!value || typeof value !== "object") {
    return { name: fallbackName ? `${fallbackName} lore` : "", entries: [] as LoreEntry[] };
  }
  const book = value as { name?: unknown; entries?: unknown };
  const entries = Array.isArray(book.entries) ? book.entries : [];
  return {
    name: asString(book.name),
    entries: entries.map((entry, index) => normalizeEntry(entry, index)),
  };
}

function normalizeEntry(value: unknown, index: number): LoreEntry {
  const entry = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const keys = Array.isArray(entry.keys)
    ? entry.keys.filter((k): k is string => typeof k === "string")
    : typeof entry.keys === "string"
      ? entry.keys.split(",").map((k) => k.trim()).filter(Boolean)
      : [];
  const position = entry.position === "after_char" || entry.position === 1 ? "after_char" : "before_char";
  return emptyLore({
    id: typeof entry.id === "number" ? entry.id : index + 1,
    keys,
    content: asString(entry.content),
    comment: asString(entry.comment),
    name: asString(entry.name),
    constant: Boolean(entry.constant),
    selective: entry.selective === undefined ? true : Boolean(entry.selective),
    enabled: entry.enabled === undefined ? true : Boolean(entry.enabled),
    insertion_order: typeof entry.insertion_order === "number" ? entry.insertion_order : (index + 1) * 100,
    position,
    secondary_keys: asStringList(entry.secondary_keys),
    extensions:
      entry.extensions && typeof entry.extensions === "object"
        ? (entry.extensions as Record<string, unknown>)
        : {},
  });
}

/** Accept V1, V2, and V3 tavern JSON, including a bare `data` object. */
export function fieldsFromUnknown(value: unknown): CardFields | null {
  if (!value || typeof value !== "object") return null;
  const root = value as Record<string, unknown>;
  const data =
    root.data && typeof root.data === "object" ? (root.data as Record<string, unknown>) : root;
  const name = asString(data.name, asString(root.name));
  const description = asString(data.description, asString(root.description));
  if (!name && !description && !asString(data.first_mes) && !asString(data.personality)) return null;
  const base = emptyFields();
  const extensions =
    data.extensions && typeof data.extensions === "object"
      ? (data.extensions as Record<string, unknown>)
      : {};
  return {
    ...base,
    name,
    description,
    personality: asString(data.personality, asString(root.personality)),
    scenario: asString(data.scenario, asString(root.scenario)),
    first_mes: asString(data.first_mes, asString(root.first_mes)),
    mes_example: asString(data.mes_example, asString(root.mes_example)),
    creator_notes: asString(data.creator_notes, asString(root.creatorcomment, asString(data.creatorcomment))),
    system_prompt: asString(data.system_prompt),
    post_history_instructions: asString(data.post_history_instructions),
    alternate_greetings: asStringList(data.alternate_greetings),
    tags: asStringList(data.tags),
    creator: asString(data.creator, "Card Forge"),
    character_version: asString(data.character_version, "1.0"),
    extensions,
    character_book: asBook(data.character_book, name),
  };
}

export function toV2(fields: CardFields) {
  return {
    name: fields.name,
    description: fields.description,
    personality: fields.personality,
    scenario: fields.scenario,
    first_mes: fields.first_mes,
    mes_example: fields.mes_example,
    creatorcomment: fields.creator_notes,
    tags: fields.tags,
    spec: "chara_card_v2",
    spec_version: "2.0",
    data: {
      name: fields.name,
      description: fields.description,
      personality: fields.personality,
      scenario: fields.scenario,
      first_mes: fields.first_mes,
      mes_example: fields.mes_example,
      creator_notes: fields.creator_notes,
      system_prompt: fields.system_prompt,
      post_history_instructions: fields.post_history_instructions,
      alternate_greetings: fields.alternate_greetings,
      tags: fields.tags,
      creator: fields.creator,
      character_version: fields.character_version,
      extensions: fields.extensions,
      character_book: fields.character_book,
    },
  };
}

export function toV3(fields: CardFields) {
  const v2 = toV2(fields);
  return {
    spec: "chara_card_v3",
    spec_version: "3.0",
    data: {
      ...v2.data,
      group_only_greetings: [],
    },
  };
}

export function exportJson(card: CardRecord): string {
  return JSON.stringify(toV2(card.fields), null, 2);
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `card-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
