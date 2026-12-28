import { useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { SEEDS } from "@/lib/cards/seeds";
import { fileToPortrait } from "@/lib/cards/image";
import { patchActive, setPortrait, setStatus, setTab, useForge } from "@/lib/cards/store";
import type { EditorTab, LoreEntry } from "@/lib/cards/types";
import { emptyLore } from "@/lib/cards/types";
import { Area, Button, Field, TextInput, panel } from "@/components/card-forge/ui";

const TABS: { id: EditorTab; label: string }[] = [
  { id: "identity", label: "Identity" },
  { id: "voice", label: "Voice" },
  { id: "opening", label: "Opening" },
  { id: "lore", label: "Lore" },
  { id: "notes", label: "Notes" },
];

export function Editor() {
  const snap = useForge();
  const fields = snap.active.fields;

  return (
    <section className={`${panel} min-w-0`}>
      <div className="flex gap-1 overflow-x-auto rounded-lg bg-bg p-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`h-10 shrink-0 rounded-md px-3 text-sm font-medium ${
              snap.tab === item.id ? "bg-accent text-accent-fg" : "text-muted"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-4">
        {snap.tab === "identity" ? <Identity /> : null}
        {snap.tab === "voice" ? (
          <>
            <Field label="Description" count={fields.description.length} hint="Who they are when nobody is performing.">
              <Area value={fields.description} onChange={(event) => patch("description", event.target.value)} />
            </Field>
            <Field label="Personality" count={fields.personality.length} hint="Temperament, not a list of compliments.">
              <Area value={fields.personality} onChange={(event) => patch("personality", event.target.value)} />
            </Field>
            <Field label="System prompt" count={fields.system_prompt.length} hint="Optional. SillyTavern sends this ahead of the chat.">
              <Area value={fields.system_prompt} onChange={(event) => patch("system_prompt", event.target.value)} />
            </Field>
          </>
        ) : null}
        {snap.tab === "opening" ? <Opening /> : null}
        {snap.tab === "lore" ? <Lore /> : null}
        {snap.tab === "notes" ? (
          <>
            <Field label="Creator notes" count={fields.creator_notes.length} hint="For you, and for anyone you hand the card to. Not usually shown to the model.">
              <Area value={fields.creator_notes} onChange={(event) => patch("creator_notes", event.target.value)} />
            </Field>
            <Field
              label="Post-history instructions"
              count={fields.post_history_instructions.length}
              hint="Optional reminder appended after the chat log."
            >
              <Area
                value={fields.post_history_instructions}
                onChange={(event) => patch("post_history_instructions", event.target.value)}
              />
            </Field>
          </>
        ) : null}
      </div>
    </section>
  );
}

function patch(key: "description" | "personality" | "system_prompt" | "creator_notes" | "post_history_instructions" | "scenario" | "first_mes" | "mes_example" | "name" | "creator" | "character_version", value: string) {
  patchActive((fields) => ({ ...fields, [key]: value }));
}

function Identity() {
  const fields = useForge().active.fields;
  const portrait = useForge().active.portrait;
  const [tag, setTag] = useState("");

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-[148px_minmax(0,1fr)]">
        <Portrait portrait={portrait} name={fields.name} />
        <div className="flex flex-col gap-4">
          <Field label="Name" count={fields.name.length}>
            <TextInput value={fields.name} onChange={(event) => patch("name", event.target.value)} placeholder="Name they answer to" />
          </Field>
          <Field label="Tags" hint="Short, boring, useful. Press enter to add one.">
            <TextInput
              value={tag}
              placeholder="mystery"
              onChange={(event) => setTag(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                const next = tag.trim();
                if (!next) return;
                patchActive((current) => ({ ...current, tags: [...current.tags.filter((item) => item !== next), next].slice(0, 12) }));
                setTag("");
              }}
            />
          </Field>
        </div>
      </div>
      {fields.tags.length ? (
        <div className="flex flex-wrap gap-2">
          {fields.tags.map((item) => (
            <button
              key={item}
              type="button"
              className="h-9 rounded-md border border-line bg-bg px-3 text-sm text-muted"
              onClick={() => patchActive((current) => ({ ...current, tags: current.tags.filter((tag) => tag !== item) }))}
            >
              {item}
              <span className="sr-only"> remove</span>
            </button>
          ))}
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Creator">
          <TextInput value={fields.creator} onChange={(event) => patch("creator", event.target.value)} />
        </Field>
        <Field label="Version">
          <TextInput value={fields.character_version} onChange={(event) => patch("character_version", event.target.value)} />
        </Field>
      </div>
    </>
  );
}

function Portrait({ portrait, name }: { portrait: string | null; name: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-line bg-bg">
        {portrait ? (
          <img src={portrait} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center font-display text-4xl text-fg">
            {initials(name)}
          </div>
        )}
      </div>
      <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-line bg-subtle px-3 text-sm font-medium">
        <ImagePlus className="size-4" aria-hidden />
        Upload
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            try {
              setPortrait(await fileToPortrait(file));
            } catch (error) {
              setStatus(error instanceof Error ? error.message : "Could not use that image.");
            }
          }}
        />
      </label>
      <div className="grid grid-cols-4 gap-1">
        {SEEDS.map((seed) => (
          <button
            key={seed.id}
            type="button"
            className="aspect-[2/3] overflow-hidden rounded-sm border border-line"
            onClick={() => setPortrait(seed.portrait)}
            aria-label={`Use ${seed.fields.name}'s portrait`}
          >
            <img src={seed.portrait} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      {portrait ? (
        <Button variant="quiet" onClick={() => setPortrait(null)}>
          Clear portrait
        </Button>
      ) : null}
    </div>
  );
}

function Opening() {
  const fields = useForge().active.fields;
  return (
    <>
      <Field label="Scenario" count={fields.scenario.length} hint="The situation already in motion. Use {{user}} and {{char}}.">
        <Area value={fields.scenario} onChange={(event) => patch("scenario", event.target.value)} />
      </Field>
      <Field label="First message" count={fields.first_mes.length} hint="What they say and do before {{user}} types.">
        <Area className="min-h-40" value={fields.first_mes} onChange={(event) => patch("first_mes", event.target.value)} />
      </Field>
      <Field label="Example dialogue" count={fields.mes_example.length} hint={"Use <START>, then {{user}}: and {{char}}: lines."}>
        <Area className="min-h-40 font-mono text-xs" value={fields.mes_example} onChange={(event) => patch("mes_example", event.target.value)} />
      </Field>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-medium">Alternate greetings</h3>
          <Button
            variant="quiet"
            onClick={() =>
              patchActive((current) => ({ ...current, alternate_greetings: [...current.alternate_greetings, ""] }))
            }
          >
            Add greeting
          </Button>
        </div>
        {fields.alternate_greetings.map((greeting, index) => (
          <div key={index} className="flex flex-col gap-2">
            <Area
              value={greeting}
              onChange={(event) =>
                patchActive((current) => ({
                  ...current,
                  alternate_greetings: current.alternate_greetings.map((item, itemIndex) =>
                    itemIndex === index ? event.target.value : item,
                  ),
                }))
              }
            />
            <Button
              variant="quiet"
              className="self-end"
              onClick={() =>
                patchActive((current) => ({
                  ...current,
                  alternate_greetings: current.alternate_greetings.filter((_, itemIndex) => itemIndex !== index),
                }))
              }
            >
              <Trash2 className="size-4" aria-hidden />
              Remove
            </Button>
          </div>
        ))}
      </div>
    </>
  );
}

function Lore() {
  const entries = useForge().active.fields.character_book.entries;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Entries ride along in the card. Keys are comma-separated.</p>
        <Button
          variant="ghost"
          onClick={() =>
            patchActive((current) => {
              const id = current.character_book.entries.reduce((max, entry) => Math.max(max, entry.id), 0) + 1;
              const entry = emptyLore({ id, content: "", name: "New entry" });
              return {
                ...current,
                character_book: { ...current.character_book, entries: [...current.character_book.entries, entry] },
              };
            })
          }
        >
          Add entry
        </Button>
      </div>
      {entries.length === 0 ? <p className="text-sm text-muted">No lore yet.</p> : null}
      {entries.map((entry) => (
        <LoreCard key={entry.id} entry={entry} />
      ))}
    </div>
  );
}

function LoreCard({ entry }: { entry: LoreEntry }) {
  function update(recipe: (entry: LoreEntry) => LoreEntry) {
    patchActive((current) => ({
      ...current,
      character_book: {
        ...current.character_book,
        entries: current.character_book.entries.map((item) => (item.id === entry.id ? recipe(item) : item)),
      },
    }));
  }
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line bg-bg p-3">
      <div className="flex items-center justify-between gap-3">
        <TextInput value={entry.name} aria-label="Lore name" onChange={(event) => update((item) => ({ ...item, name: event.target.value }))} />
        <Button
          variant="quiet"
          aria-label="Remove lore entry"
          onClick={() =>
            patchActive((current) => ({
              ...current,
              character_book: {
                ...current.character_book,
                entries: current.character_book.entries.filter((item) => item.id !== entry.id),
              },
            }))
          }
        >
          <Trash2 className="size-4" aria-hidden />
        </Button>
      </div>
      <TextInput
        aria-label="Lore keys"
        value={entry.keys.join(", ")}
        placeholder="keys, separated, by commas"
        onChange={(event) =>
          update((item) => ({
            ...item,
            keys: event.target.value
              .split(",")
              .map((key) => key.trim())
              .filter(Boolean),
          }))
        }
      />
      <Area value={entry.content} aria-label="Lore content" onChange={(event) => update((item) => ({ ...item, content: event.target.value }))} />
      <label className="flex items-center gap-2 text-sm text-muted">
        <input
          type="checkbox"
          checked={entry.enabled}
          onChange={(event) => update((item) => ({ ...item, enabled: event.target.checked }))}
        />
        Enabled
      </label>
    </div>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (!parts.length) return "CF";
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}
