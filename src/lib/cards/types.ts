export type Tone = "dry" | "warm" | "mythic" | "tender" | "sharp";
export type Detail = "short" | "full";
export type EditorTab = "identity" | "voice" | "opening" | "lore" | "notes";
export type MobilePane = "forge" | "write" | "card";

export type LoreEntry = {
  id: number;
  keys: string[];
  secondary_keys: string[];
  comment: string;
  content: string;
  constant: boolean;
  selective: boolean;
  insertion_order: number;
  enabled: boolean;
  position: "before_char" | "after_char";
  extensions: Record<string, unknown>;
  name: string;
};

export type CharacterBook = {
  name: string;
  entries: LoreEntry[];
};

export type CardFields = {
  name: string;
  description: string;
  personality: string;
  scenario: string;
  first_mes: string;
  mes_example: string;
  creator_notes: string;
  system_prompt: string;
  post_history_instructions: string;
  alternate_greetings: string[];
  tags: string[];
  creator: string;
  character_version: string;
  extensions: Record<string, unknown>;
  character_book: CharacterBook;
};

export type ForgeMeta = {
  concept: string;
  tone: Tone;
  detail: Detail;
};

export type CardRecord = {
  id: string;
  portrait: string | null;
  createdAt: number;
  updatedAt: number;
  fields: CardFields;
};

export function emptyLore(partial: Partial<LoreEntry> & Pick<LoreEntry, "id" | "content">): LoreEntry {
  return {
    keys: [],
    secondary_keys: [],
    comment: "",
    constant: false,
    selective: true,
    insertion_order: partial.id * 100,
    enabled: true,
    position: "before_char",
    extensions: {},
    name: "",
    ...partial,
  };
}

export function emptyFields(): CardFields {
  return {
    name: "",
    description: "",
    personality: "",
    scenario: "",
    first_mes: "",
    mes_example: "",
    creator_notes: "",
    system_prompt: "",
    post_history_instructions: "",
    alternate_greetings: [],
    tags: [],
    creator: "Card Forge",
    character_version: "1.0",
    extensions: {},
    character_book: { name: "", entries: [] },
  };
}

export function readMeta(fields: CardFields): ForgeMeta {
  const raw = fields.extensions.card_forge;
  if (raw && typeof raw === "object") {
    const meta = raw as Partial<ForgeMeta>;
    return {
      concept: typeof meta.concept === "string" ? meta.concept : "",
      tone: isTone(meta.tone) ? meta.tone : "dry",
      detail: meta.detail === "short" ? "short" : "full",
    };
  }
  return { concept: "", tone: "dry", detail: "full" };
}

export function withMeta(fields: CardFields, meta: ForgeMeta): CardFields {
  return {
    ...fields,
    extensions: { ...fields.extensions, card_forge: meta },
  };
}

function isTone(value: unknown): value is Tone {
  return value === "dry" || value === "warm" || value === "mythic" || value === "tender" || value === "sharp";
}

export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return slug || "character";
}
