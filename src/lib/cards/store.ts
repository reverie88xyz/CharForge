import { useSyncExternalStore } from "react";
import { forgeFields, normalizeConcept } from "@/lib/cards/forge";
import { SEEDS } from "@/lib/cards/seeds";
import { fieldsFromUnknown, newId } from "@/lib/cards/spec";
import type { CardFields, CardRecord, Detail, EditorTab, MobilePane, Tone } from "@/lib/cards/types";
import { emptyFields, emptyLore, readMeta, withMeta } from "@/lib/cards/types";

const KEY = "card-forge-v1";

type Snapshot = {
  cards: CardRecord[];
  activeId: string;
  active: CardRecord;
  status: string;
  tone: Tone;
  detail: Detail;
  tab: EditorTab;
  pane: MobilePane;
  canUndo: boolean;
  hydrated: boolean;
};

function seedCards(): CardRecord[] {
  const now = Date.now();
  return SEEDS.map((seed, index) => ({
    id: seed.id,
    portrait: seed.portrait,
    createdAt: now - (SEEDS.length - index) * 1000,
    updatedAt: now - (SEEDS.length - index) * 1000,
    fields: structuredClone(seed.fields),
  }));
}

function blankCard(): CardRecord {
  const now = Date.now();
  return { id: newId(), portrait: null, createdAt: now, updatedAt: now, fields: emptyFields() };
}

function normalize(value: unknown): CardRecord | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<CardRecord>;
  const source = raw.fields ?? fieldsFromUnknown(value);
  if (!source) return null;
  const base = emptyFields();
  const fields: CardFields = {
    ...base,
    ...source,
    alternate_greetings: source.alternate_greetings ?? [],
    tags: source.tags ?? [],
    extensions: source.extensions ?? {},
    character_book: source.character_book ?? base.character_book,
  };
  return {
    id: typeof raw.id === "string" ? raw.id : newId(),
    portrait: typeof raw.portrait === "string" ? raw.portrait : null,
    createdAt: typeof raw.createdAt === "number" ? raw.createdAt : Date.now(),
    updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now(),
    fields,
  };
}

let cards = seedCards();
let activeId = cards[0]!.id;
let status = "";
let tone: Tone = "dry";
let detail: Detail = "full";
let tab: EditorTab = "identity";
let pane: MobilePane = "card";
let past: { cards: CardRecord[]; activeId: string } | null = null;
let hydrated = false;
let forgeSalt = 0;
let snapshot = build();
const listeners = new Set<() => void>();

function active(): CardRecord {
  return cards.find((card) => card.id === activeId) ?? cards[0]!;
}

function build(): Snapshot {
  const current = active();
  return {
    cards,
    activeId: current.id,
    active: current,
    status,
    tone,
    detail,
    tab,
    pane,
    canUndo: past !== null,
    hydrated,
  };
}

function commit(save = true) {
  snapshot = build();
  if (save && hydrated && typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(KEY, JSON.stringify({ cards, activeId }));
    } catch {
      status = "The browser refused to store this desk. Export a copy before you leave.";
      snapshot = build();
    }
  }
  listeners.forEach((listener) => listener());
}

function remember() {
  past = { cards: structuredClone(cards), activeId };
}

export function hydrateStore() {
  if (hydrated || typeof localStorage === "undefined") return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { cards?: unknown; activeId?: unknown };
      const next = Array.isArray(parsed.cards) ? parsed.cards.map(normalize).filter((card): card is CardRecord => card !== null) : [];
      if (next.length) {
        cards = next;
        activeId = typeof parsed.activeId === "string" && next.some((card) => card.id === parsed.activeId) ? parsed.activeId : next[0]!.id;
        const meta = readMeta(active().fields);
        tone = meta.tone;
        detail = meta.detail;
      }
    }
  } catch {
    status = "Saved cards could not be read. Samples are showing instead.";
  }
  commit(false);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useForge(): Snapshot {
  return useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
}

export function setStatus(text: string) {
  status = text;
  commit(false);
}

export function setTone(next: Tone) {
  tone = next;
  commit(false);
}

export function setDetail(next: Detail) {
  detail = next;
  commit(false);
}

export function setTab(next: EditorTab) {
  tab = next;
  commit(false);
}

export function setPane(next: MobilePane) {
  pane = next;
  commit(false);
}

export function selectCard(id: string) {
  hydrateStore();
  if (!cards.some((card) => card.id === id)) return;
  activeId = id;
  const meta = readMeta(active().fields);
  tone = meta.tone;
  detail = meta.detail;
  status = "";
  commit(true);
}

export function patchActive(recipe: (fields: CardFields) => CardFields) {
  hydrateStore();
  cards = cards.map((card) =>
    card.id === activeId ? { ...card, updatedAt: Date.now(), fields: recipe(card.fields) } : card,
  );
  commit(true);
}

export function setPortrait(portrait: string | null) {
  hydrateStore();
  remember();
  cards = cards.map((card) => (card.id === activeId ? { ...card, portrait, updatedAt: Date.now() } : card));
  status = portrait ? "Portrait updated." : "Portrait cleared.";
  commit(true);
}

export function addBlank() {
  hydrateStore();
  const card = blankCard();
  cards = [card, ...cards];
  activeId = card.id;
  tab = "identity";
  pane = "write";
  status = "Blank card. Write a premise, or fill the fields yourself.";
  commit(true);
}

export function duplicateActive() {
  hydrateStore();
  const copy = structuredClone(active());
  copy.id = newId();
  copy.createdAt = Date.now();
  copy.updatedAt = Date.now();
  copy.fields.name = copy.fields.name ? `${copy.fields.name} copy` : "Copy";
  cards = [copy, ...cards];
  activeId = copy.id;
  status = "Duplicated.";
  commit(true);
}

export function removeActive() {
  hydrateStore();
  remember();
  const id = activeId;
  cards = cards.filter((card) => card.id !== id);
  if (!cards.length) cards = [blankCard()];
  activeId = cards[0]!.id;
  status = "Card removed from this browser.";
  commit(true);
}

export function undo() {
  if (!past) return;
  cards = past.cards;
  activeId = past.activeId;
  past = null;
  const meta = readMeta(active().fields);
  tone = meta.tone;
  detail = meta.detail;
  status = "Restored the previous desk.";
  commit(true);
}

export function forgeFromPremise(concept: string) {
  hydrateStore();
  const trimmed = concept.trim();
  if (!trimmed) {
    setStatus("Write a premise first.");
    return;
  }
  remember();
  const fields = forgeFields({ concept: trimmed, tone, detail, salt: forgeSalt });
  const seed = SEEDS.find((item) => normalizeConcept(item.concept) === normalizeConcept(trimmed));
  const portrait = seed && forgeSalt % 5 === 0 ? seed.portrait : null;
  forgeSalt += 1;
  const now = Date.now();
  const card: CardRecord = { id: newId(), portrait, fields, createdAt: now, updatedAt: now };
  cards = [card, ...cards];
  activeId = card.id;
  tab = "opening";
  pane = "card";
  status = portrait ? "Forged the sample. It's a new card — the original is still on the desk." : "Local draft is in. Read it once, then cut what isn't true.";
  commit(true);
}

export function applyPolish(
  concept: string,
  next: {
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
  },
) {
  hydrateStore();
  remember();
  const current = active();
  const samePremise = normalizeConcept(readMeta(current.fields).concept) === normalizeConcept(concept);
  const fields = withMeta(
    {
      ...current.fields,
      name: next.name,
      description: next.description,
      personality: next.personality,
      scenario: next.scenario,
      first_mes: next.first_mes,
      mes_example: next.mes_example,
      creator_notes: next.creator_notes,
      system_prompt: next.system_prompt,
      tags: next.tags,
      alternate_greetings: next.alternate_greetings,
      character_book: {
        name: `${next.name} — notes`,
        entries: next.lore.map((entry, index) =>
          emptyLore({
            id: index + 1,
            name: entry.name,
            keys: entry.keys,
            content: entry.content,
            insertion_order: (index + 1) * 100,
          }),
        ),
      },
    },
    { concept, tone, detail },
  );
  const fork = current.id.startsWith("seed-");
  const portrait = samePremise ? current.portrait : fork ? null : current.portrait;
  if (fork) {
    const now = Date.now();
    const card: CardRecord = { id: newId(), portrait, fields, createdAt: now, updatedAt: now };
    cards = [card, ...cards];
    activeId = card.id;
    status = "Grok wrote a new card and left the sample alone. Undo removes it.";
  } else {
    cards = cards.map((card) =>
      card.id === current.id ? { ...card, portrait, fields, updatedAt: Date.now() } : card,
    );
    status = "Grok replaced this draft. Undo puts the previous desk back.";
  }
  pane = "card";
  tab = "opening";
  commit(true);
}

export function importRecord(fields: CardFields, portrait: string | null) {
  hydrateStore();
  const now = Date.now();
  const card: CardRecord = { id: newId(), portrait, createdAt: now, updatedAt: now, fields };
  cards = [card, ...cards];
  activeId = card.id;
  const meta = readMeta(fields);
  tone = meta.tone;
  detail = meta.detail;
  pane = "card";
  status = `Imported ${fields.name || "a card"}.`;
  commit(true);
}

export function restoreSamples() {
  hydrateStore();
  const have = new Set(cards.map((card) => card.id));
  const missing = seedCards().filter((card) => !have.has(card.id));
  if (!missing.length) {
    setStatus("Samples are already on the desk.");
    return;
  }
  cards = [...missing, ...cards];
  status = "Samples are back on the desk.";
  commit(true);
}
