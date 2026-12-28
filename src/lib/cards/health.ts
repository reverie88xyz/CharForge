import type { CardFields } from "@/lib/cards/types";

export type Issue = { level: "bad" | "warn" | "ok"; text: string };

export function cardText(fields: CardFields): string {
  return [
    fields.description,
    fields.personality,
    fields.scenario,
    fields.first_mes,
    fields.mes_example,
    fields.system_prompt,
    fields.post_history_instructions,
    fields.creator_notes,
    ...fields.alternate_greetings,
    ...fields.character_book.entries.map((entry) => entry.content),
  ].join("\n");
}

export function roughTokens(fields: CardFields): number {
  return Math.ceil(cardText(fields).length / 4);
}

export function review(fields: CardFields): Issue[] {
  const issues: Issue[] = [];
  if (!fields.name.trim()) issues.push({ level: "bad", text: "Name is empty. Taverns use it as the speaker." });
  else issues.push({ level: "ok", text: "Name is set." });

  if (!fields.first_mes.trim()) issues.push({ level: "bad", text: "No opening message. The chat will start blank." });
  else issues.push({ level: "ok", text: "Opening message is written." });

  if (!fields.description.trim()) {
    issues.push({ level: "warn", text: "Description is empty. The model will invent a person." });
  }

  const tokens = roughTokens(fields);
  if (tokens > 2800) issues.push({ level: "warn", text: `About ${tokens} tokens before the chat starts. Cut something.` });
  else issues.push({ level: "ok", text: `About ${tokens} tokens in the card.` });

  if (fields.mes_example.trim() && !fields.mes_example.includes("{{char}}")) {
    issues.push({ level: "warn", text: "Example dialogue never shows {{char}} speaking." });
  }
  const voiced = `${fields.first_mes}\n${fields.scenario}`;
  if (voiced.trim() && !voiced.includes("{{user}}") && !voiced.includes("{{char}}")) {
    issues.push({ level: "warn", text: "Opening and scenario never mention {{user}} or {{char}}." });
  }
  return issues;
}
