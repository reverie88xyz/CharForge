import { useEffect, useState } from "react";
import { Copy, Download, Plus, Trash2, Undo2, Upload } from "lucide-react";
import { Editor } from "@/components/card-forge/editor";
import { Preview } from "@/components/card-forge/preview";
import { Button, panel, TextInput } from "@/components/card-forge/ui";
import { loadEndpoint, saveEndpoint, type EndpointSettings } from "@/lib/cards/endpoint";
import { MODEL_GROUPS, presetById } from "@/lib/cards/models";
import { SEEDS } from "@/lib/cards/seeds";
import { downloadJson, downloadPng, readCardFile } from "@/lib/cards/files";
import { polishCard } from "@/lib/cards/polish";
import { readMeta } from "@/lib/cards/types";
import type { Detail, MobilePane, Tone } from "@/lib/cards/types";
import {
  addBlank,
  applyPolish,
  duplicateActive,
  forgeFromPremise,
  hydrateStore,
  importRecord,
  removeActive,
  restoreSamples,
  selectCard,
  setDetail,
  setPane,
  setStatus,
  setTone,
  undo,
  useForge,
} from "@/lib/cards/store";

const TONES: { id: Tone; label: string }[] = [
  { id: "dry", label: "Dry" },
  { id: "warm", label: "Warm" },
  { id: "mythic", label: "Mythic" },
  { id: "tender", label: "Tender" },
  { id: "sharp", label: "Sharp" },
];

export function ForgeApp() {
  const snap = useForge();
  useEffect(() => {
    hydrateStore();
  }, []);

  return (
    <div className="min-h-screen pb-8">
      <header className="sticky top-0 z-10 border-b border-line bg-bg/95">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div>
            <p className="font-display text-2xl leading-tight tracking-tight">Card Forge</p>
            <p className="text-sm text-muted">SillyTavern cards, written on this desk.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="quiet" disabled={!snap.canUndo} onClick={() => undo()}>
              <Undo2 className="size-4" aria-hidden />
              Undo
            </Button>
            <ExportButtons />
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1240px] flex-col gap-4 px-4 pt-4 md:px-6">
        <PaneSwitch />
        {snap.status ? (
          <p role="status" className="text-sm text-muted">
            {snap.status}
          </p>
        ) : null}
        <div className="grid items-start gap-4 md:grid-cols-[260px_minmax(0,1fr)_300px]">
          <div className={snap.pane === "forge" ? "contents md:block" : "hidden md:block"}>
            <div className="flex flex-col gap-4">
              <ForgeBox />
              <Library />
            </div>
          </div>
          <div className={snap.pane === "write" ? "min-w-0 md:block" : "hidden min-w-0 md:block"}>
            <Editor />
          </div>
          <div className={snap.pane === "card" ? "md:sticky md:top-20 md:block" : "hidden md:sticky md:top-20 md:block"}>
            <Preview />
          </div>
        </div>
      </main>
    </div>
  );
}

function PaneSwitch() {
  const pane = useForge().pane;
  const items: { id: MobilePane; label: string }[] = [
    { id: "forge", label: "Desk" },
    { id: "write", label: "Write" },
    { id: "card", label: "Card" },
  ];
  return (
    <div className="grid grid-cols-3 gap-1 rounded-xl bg-subtle p-2 md:hidden">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setPane(item.id)}
          className={`h-11 rounded-lg text-sm font-medium ${pane === item.id ? "bg-accent text-accent-fg" : "text-muted"}`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

function ForgeBox() {
  const snap = useForge();
  const meta = readMeta(snap.active.fields);
  const [concept, setConcept] = useState(meta.concept);
  const [busy, setBusy] = useState(false);
  const [endpoint, setEndpoint] = useState<EndpointSettings>({ choice: "", baseUrl: "", apiKey: "", model: "" });
  useEffect(() => {
    setConcept(readMeta(snap.active.fields).concept);
  }, [snap.activeId]);
  useEffect(() => {
    setEndpoint(loadEndpoint());
  }, []);

  function updateEndpoint(patch: Partial<EndpointSettings>) {
    setEndpoint((prev) => {
      const next = { ...prev, ...patch };
      saveEndpoint(next);
      return next;
    });
  }

  function chooseModel(choice: string) {
    if (choice === "custom") {
      updateEndpoint({ choice, baseUrl: "", model: "" });
      return;
    }
    const preset = presetById(choice);
    if (!preset) {
      updateEndpoint({ choice: "", baseUrl: "", model: "" });
      return;
    }
    updateEndpoint({ choice, baseUrl: preset.baseUrl, model: preset.model });
  }

  return (
    <section className={panel}>
      <h2 className="font-display text-xl leading-tight">New from a premise</h2>
      <p className="mt-2 text-sm text-muted">One concrete sentence. The local forge is instant. Rewrite uses the endpoint below.</p>
      <textarea
        value={concept}
        onChange={(event) => setConcept(event.target.value)}
        rows={4}
        placeholder="A night dispatcher takes one call that should be impossible."
        className="mt-3 min-h-24 w-full resize-y rounded-md border border-line bg-bg px-3 py-2 text-sm leading-normal placeholder:text-faint"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        {TONES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTone(item.id)}
            className={`h-9 rounded-md px-3 text-sm ${snap.tone === item.id ? "bg-accent text-accent-fg" : "border border-line text-muted"}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {(["short", "full"] as Detail[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setDetail(item)}
            className={`h-10 rounded-md text-sm ${snap.detail === item ? "bg-accent text-accent-fg" : "border border-line text-muted"}`}
          >
            {item === "short" ? "Short" : "Full"}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Model</span>
          <select
            value={endpoint.choice}
            onChange={(event) => chooseModel(event.target.value)}
            className="h-11 w-full rounded-md border border-line bg-bg px-3 text-sm"
          >
            <option value="">Choose a model</option>
            <option value="custom">Custom API</option>
            {MODEL_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.models.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {endpoint.choice === "custom" ? (
          <>
            <label className="flex flex-col gap-1">
              <span className="text-sm text-muted">Base URL</span>
              <TextInput
                value={endpoint.baseUrl}
                onChange={(event) => updateEndpoint({ baseUrl: event.target.value })}
                placeholder="https://api.example.com/v1"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm text-muted">Model id</span>
              <TextInput
                value={endpoint.model}
                onChange={(event) => updateEndpoint({ model: event.target.value })}
                placeholder="The id that server expects"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
            </label>
          </>
        ) : null}
        {endpoint.choice ? (
          <label className="flex flex-col gap-1">
            <span className="text-sm text-muted">API key</span>
            <TextInput
              type="password"
              value={endpoint.apiKey}
              onChange={(event) => updateEndpoint({ apiKey: event.target.value })}
              placeholder="sk-…"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </label>
        ) : null}
      </div>
      <div className="mt-3 flex flex-col gap-2">
        <Button variant="primary" onClick={() => forgeFromPremise(concept)}>
          Forge locally
        </Button>
        <Button
          variant="ghost"
          disabled={busy}
          onClick={async () => {
            const trimmed = concept.trim();
            if (!trimmed) {
              setStatus("Write a premise first.");
              return;
            }
            setBusy(true);
            setStatus("Asking the model for a draft…");
            try {
              const result = await polishCard({
                data: {
                  concept: trimmed,
                  tone: snap.tone,
                  detail: snap.detail,
                  name: snap.active.id.startsWith("seed-") ? undefined : snap.active.fields.name || undefined,
                  baseUrl: endpoint.baseUrl,
                  apiKey: endpoint.apiKey,
                  model: endpoint.model,
                },
              });
              if (!result.ok) setStatus(result.error);
              else applyPolish(trimmed, result.fields);
            } catch {
              setStatus("The model didn't answer in time. The desk is unchanged.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Writing…" : "Rewrite"}
        </Button>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        {SEEDS.map((seed) => (
          <button
            key={seed.id}
            type="button"
            className="rounded-md border border-line px-3 py-2 text-left text-sm text-muted"
            onClick={() => {
              setConcept(seed.concept);
              setTone(seed.tone);
            }}
          >
            {seed.concept}
          </button>
        ))}
      </div>
    </section>
  );
}

function Library() {
  const snap = useForge();
  const [armed, setArmed] = useState<string | null>(null);
  return (
    <section className={panel}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl leading-tight">Desk</h2>
        <Button variant="quiet" onClick={() => addBlank()} aria-label="New blank card">
          <Plus className="size-4" aria-hidden />
        </Button>
      </div>
      <ul className="mt-3 flex flex-col gap-1">
        {snap.cards.map((card) => {
          const selected = card.id === snap.activeId;
          return (
            <li key={card.id} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  selectCard(card.id);
                  setPane("write");
                }}
                className={`flex h-11 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-sm ${
                  selected ? "bg-subtle text-fg" : "text-muted"
                }`}
              >
                <span className="size-8 shrink-0 overflow-hidden rounded-sm bg-bg">
                  {card.portrait ? <img src={card.portrait} alt="" className="h-full w-full object-cover" /> : null}
                </span>
                <span className="truncate">{card.fields.name || "Untitled"}</span>
              </button>
              {selected ? (
                <button
                  type="button"
                  className="grid size-11 place-items-center rounded-md text-muted"
                  aria-label={armed === card.id ? "Confirm remove" : "Remove card"}
                  onClick={() => {
                    if (armed === card.id) {
                      removeActive();
                      setArmed(null);
                    } else {
                      setArmed(card.id);
                      setStatus("Press remove again to delete this card from the browser.");
                    }
                  }}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="quiet" onClick={() => duplicateActive()}>
          <Copy className="size-4" aria-hidden />
          Duplicate
        </Button>
        <Button variant="quiet" onClick={() => restoreSamples()}>
          Restore samples
        </Button>
      </div>
    </section>
  );
}

function ExportButtons() {
  const card = useForge().active;
  return (
    <>
      <Button
        variant="ghost"
        onClick={async () => {
          try {
            await downloadPng(card);
            setStatus(`Saved ${card.fields.name || "card"}.png`);
          } catch (error) {
            setStatus(error instanceof Error ? error.message : "PNG export failed.");
          }
        }}
      >
        <Download className="size-4" aria-hidden />
        PNG
      </Button>
      <Button
        variant="ghost"
        onClick={() => {
          downloadJson(card);
          setStatus(`Saved ${card.fields.name || "card"}.json`);
        }}
      >
        JSON
      </Button>
      <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-line bg-subtle px-4 text-sm font-medium">
        <Upload className="size-4" aria-hidden />
        Import
        <input
          type="file"
          accept="application/json,image/png,.json,.png"
          className="sr-only"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            try {
              const result = await readCardFile(file);
              importRecord(result.fields, result.portrait);
              setPane("card");
            } catch (error) {
              setStatus(error instanceof Error ? error.message : "Import failed.");
            }
          }}
        />
      </label>
    </>
  );
}
