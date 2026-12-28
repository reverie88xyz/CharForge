import { fileToPortrait } from "@/lib/cards/image";
import { renderCardPng } from "@/lib/cards/image";
import { embedCardMetadata, extractCardJson } from "@/lib/cards/png";
import { exportJson, fieldsFromUnknown, toV2, toV3 } from "@/lib/cards/spec";
import type { CardFields, CardRecord } from "@/lib/cards/types";
import { slugify } from "@/lib/cards/types";

function save(bytes: BlobPart, filename: string, type: string) {
  const blob = new Blob([bytes], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadJson(card: CardRecord) {
  save(exportJson(card), `${slugify(card.fields.name)}.json`, "application/json");
}

export async function downloadPng(card: CardRecord) {
  const png = await renderCardPng(card.portrait, card.fields.name);
  const embedded = embedCardMetadata(png, JSON.stringify(toV2(card.fields)), JSON.stringify(toV3(card.fields)));
  const copy = new Uint8Array(embedded.byteLength);
  copy.set(embedded);
  save(copy, `${slugify(card.fields.name)}.png`, "image/png");
}

export async function readCardFile(file: File): Promise<{ fields: CardFields; portrait: string | null }> {
  const isJson = file.type.includes("json") || file.name.toLowerCase().endsWith(".json");
  if (isJson) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      throw new Error("That file is not valid JSON.");
    }
    const fields = fieldsFromUnknown(parsed);
    if (!fields) throw new Error("That JSON is not a character card.");
    return { fields, portrait: null };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const json = await extractCardJson(bytes);
  if (!json) throw new Error("No SillyTavern card was embedded in that image.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("The embedded card was not valid JSON.");
  }
  const fields = fieldsFromUnknown(parsed);
  if (!fields) throw new Error("The embedded card could not be read.");
  let portrait: string | null = null;
  try {
    portrait = await fileToPortrait(new File([file], file.name, { type: file.type || "image/png" }));
  } catch {
    portrait = null;
  }
  return { fields, portrait };
}
