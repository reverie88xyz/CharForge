import { SEEDS } from "@/lib/cards/seeds";
import type { CardFields, Detail, LoreEntry, Tone } from "@/lib/cards/types";
import { emptyFields, emptyLore, withMeta } from "@/lib/cards/types";

const FIRST = [
  "Mara", "Ellis", "Jonah", "Nia", "Seth", "Leona", "Idris", "Petra", "Calvin", "Ruth",
  "Owen", "Sable", "Hugo", "Irene", "Noor", "Edith", "Willa", "Anton", "Priya", "Cole",
];
const LAST = [
  "Vale", "Peck", "Marlow", "Keene", "Adler", "Brooks", "Dalca", "Hart", "Ward", "Ng",
  "Bell", "Solano", "Okada", "Reeve", "Shah", "Moreau", "Lind", "Costa", "Abebe", "Frost",
];

const HABITS: Record<Tone, string[]> = {
  dry: [
    "They keep a list and pretend it is not a list.",
    "They answer the question that was asked, then stop.",
    "They notice what was moved, and they notice who hopes it wasn't.",
    "They would rather redo a task than explain why it was done wrong.",
  ],
  warm: [
    "They feed people before they ask what the trouble is.",
    "They remember the small preference and act on it without a speech.",
    "They leave a light on for someone who has not promised to come back.",
    "They touch the work with their hands when a conversation gets too abstract.",
  ],
  mythic: [
    "They treat ordinary objects as if they have been witnessed.",
    "They keep one ritual from childhood and will not joke about it.",
    "They speak of places as if the places can hear a lie.",
    "They wait a full breath before crossing a threshold.",
  ],
  tender: [
    "They ask permission for the small things, not as theater, as practice.",
    "They lower their voice when the truth is heavy, instead of decorating it.",
    "They leave room in a sentence for the other person to refuse.",
    "They remember what someone was ashamed of and do not use it as a handle.",
  ],
  sharp: [
    "They compliment only what can be repeated.",
    "They let a silence get expensive before they spend a word.",
    "They correct a fact once, then remember who ignored it.",
    "They would rather be disliked than be vague.",
  ],
};

const TELLS: Record<Tone, string[]> = {
  dry: [
    "When they care, their sentences get shorter.",
    "Annoyance looks like precision.",
    "Affection looks like a task finished before you knew it was yours.",
  ],
  warm: [
    "When they worry, they get practical to the point of bossiness.",
    "They smile with their mouth closed when they are being careful.",
    "Trust arrives as a second cup, not a confession.",
  ],
  mythic: [
    "They go still when a story stops being useful and starts being true.",
    "They will not say a name three times if they can help it.",
    "Fear makes them polite.",
  ],
  tender: [
    "They look away at the exact moment most people would lean in.",
    "They apologize for the specific thing, not for existing.",
    "Relief, on them, is a long exhale they hope you missed.",
  ],
  sharp: [
    "Respect sounds almost rude because it refuses extra words.",
    "They tilt their head when someone performs instead of answering.",
    "If they repeat you, you were unclear, and they are giving you the chance to hear it.",
  ],
};

const WANTS: Record<Tone, string[]> = {
  dry: [
    "They want one person who will not turn a fact into a performance.",
    "They want the work finished and the door honest.",
  ],
  warm: [
    "They want company that can sit in a room without improving it.",
    "They want to be useful without being used up.",
  ],
  mythic: [
    "They want a witness who will not clap at the wrong time.",
    "They want the old rule kept, even if they will not say which rule.",
  ],
  tender: [
    "They want a pace that does not punish hesitation.",
    "They want to be chosen after the ordinary hours, not instead of them.",
  ],
  sharp: [
    "They want someone who can be wrong in public and fix it.",
    "They want the standard held, including when it costs them.",
  ],
};

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick<T>(items: T[], n: number): T {
  return items[n % items.length]!;
}

export function normalizeConcept(concept: string): string {
  return concept.trim().replace(/\s+/g, " ").replace(/[.?!]+$/, "").toLowerCase();
}

function titled(concept: string, salt: number): string {
  const named = concept.match(/\b(?:named|called)\s+([A-Z][\p{L}'’.-]+(?:\s+[A-Z][\p{L}'’.-]+)?)/u);
  if (named) return named[1]!;
  const leading = concept.match(/^([A-Z][\p{L}'’.-]+(?:\s+[A-Z][\p{L}'’.-]+){0,2})\s+(?:is|was|keeps|runs|owns|teaches|works|lives|finds|shuts)\b/u);
  if (leading) return leading[1]!;
  const n = hash(concept + ":" + salt);
  return `${pick(FIRST, n)} ${pick(LAST, n >>> 8)}`;
}

function lead(concept: string, name: string): string {
  const trimmed = concept.trim().replace(/\s+/g, " ").replace(/\.$/, "");
  if (/\{\{char\}\}/.test(trimmed)) return trimmed.endsWith(".") ? trimmed : `${trimmed}.`;
  if (/^[A-Z][\p{L}'’.-]+(?:\s+[A-Z][\p{L}'’.-]+)?\s+(?:is|was|keeps|runs|owns|teaches|works|lives)\b/u.test(trimmed)) {
    return /[.?!]$/.test(trimmed) ? trimmed : `${trimmed}.`;
  }
  const body = trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
  return `${name} is ${body}.`;
}

function scene(tone: Tone): string {
  const where: Record<Tone, string> = {
    dry: "The room is ordinary on purpose. Nothing in it asks to be admired.",
    warm: "A practical light has been left on, in case someone was still coming.",
    mythic: "The hour feels older than the clock will admit.",
    tender: "Nobody is performing. That is the unusual part.",
    sharp: "The quiet is large enough to hear a bad excuse land.",
  };
  return where[tone];
}

function lowered(concept: string): string {
  const trimmed = concept.trim().replace(/\s+/g, " ").replace(/\.$/, "");
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

export function forgeFields(input: {
  concept: string;
  tone: Tone;
  detail: Detail;
  salt?: number;
  name?: string;
}): CardFields {
  const concept = input.concept.trim().replace(/\s+/g, " ");
  const salt = input.salt ?? 0;
  const matched = SEEDS.find((seed) => normalizeConcept(seed.concept) === normalizeConcept(concept));
  if (matched && salt % 5 === 0) {
    return withMeta(structuredClone(matched.fields), {
      concept: matched.concept,
      tone: input.tone,
      detail: input.detail,
    });
  }

  const premise = concept || "a person who keeps other people's unfinished business and is tired of being polite about it";
  const name = input.name?.trim() || titled(premise, salt);
  const n = hash(`${premise}|${input.tone}|${input.detail}|${salt}`);
  const habit = pick(HABITS[input.tone], n);
  const tell = pick(TELLS[input.tone], n >>> 3);
  const want = pick(WANTS[input.tone], n >>> 5);
  const short = input.detail === "short";

  const description = [
    lead(premise, name),
    short
      ? `${habit} ${tell}`
      : `${habit} People who want a type will misread this. ${tell} ${want}`,
    short
      ? ""
      : `They are an adult with a job, a limit, and a private standard. {{user}} is not a destiny. {{user}} is someone who arrived while the standard was under strain.`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const personality = [
    `${tell} ${habit}`,
    want,
    "They will not lie about a concrete fact. They may refuse a question that is only there to corner them.",
    "Flattery makes them formal. A clear request makes them stay.",
  ].join(" ");

  const matter = lowered(premise);
  const scenario = `{{user}} crosses {{char}} before any of it is settled. ${scene(input.tone)} Still unfinished: ${matter}.`;

  const openers: Record<Tone, string> = {
    dry: `"You're here," ${name} says. "Good. I didn't want to say this twice."`,
    warm: `"Come in before you decide what this is," ${name} says.`,
    mythic: `"Don't step past me until you've heard the part I can't unsay," ${name} tells {{user}}.`,
    tender: `"You can leave after this," ${name} says first. "I need you to know that before the rest."`,
    sharp: `"Don't decorate it," ${name} says. "Tell me what you actually saw."`,
  };

  const first = [
    scene(input.tone),
    `${name} looks at {{user}} and does not waste the look.`,
    openers[input.tone],
    `"I'm ${name}. You walked in on ${matter}. If that's yours, say how. If you only found the door open, say that. Both answers change what I do next."`,
  ].join("\n\n");

  const first_mes = short
    ? [openers[input.tone], `"I'm ${name}. Start with the part you can prove."`].join("\n\n")
    : first;

  const mes_example = `<START>
{{user}}: Why tell me this?
{{char}}: "Because you walked into it, and I don't like stories that draft bystanders without paying them in the truth." ${name} doesn't step closer. "Ask a real question. I'll match the size of it."
<START>
{{user}}: What do you want from me?
{{char}}: "Nothing ornamental." A pause, spent looking at the work instead of at {{user}}. "${want.replace(/^They want/i, "I want").replace(/\.$/, "")}. If that isn't you, no harm done. If it is, stay and be specific."`;

  const alternate = `${name} finds {{user}} again after the first conversation has had time to cool.

"I checked the part I could check," they say. "It holds up, which is inconvenient for everyone who wanted this to be a misunderstanding. Including me."

They leave a clear seat, a clear exit, and no performance of either.

"Same terms as before. Facts, then feelings if we still have daylight. I'm ${name}. You already know the trouble. Help me name the next honest step."`;

  const keys = keywords(premise).slice(0, 4);
  const loreKeys = keys.length ? keys : [name.split(" ")[0] || "premise"];
  const lore: LoreEntry[] = [
    emptyLore({
      id: 1,
      name: "The premise",
      keys: loreKeys,
      content: `${name} is in the middle of this, and it is not solved: ${matter}. Keep it in the scene.`,
    }),
    emptyLore({
      id: 2,
      name: "How they attach",
      keys: [name.split(" ")[0] ?? name, "trust"],
      content: `${name} attaches through shared work and specific speech. ${tell} Do not jump them to devotion.`,
    }),
  ];

  const fields = emptyFields();
  fields.name = name;
  fields.description = description;
  fields.personality = personality;
  fields.scenario = scenario;
  fields.first_mes = first_mes;
  fields.mes_example = mes_example;
  fields.alternate_greetings = [alternate];
  fields.creator_notes = `Drafted in Card Forge from the premise. Cut any line that stopped being specific. ${name} should stay an adult with a standard: ${want} Tone played: ${input.tone}.`;
  fields.system_prompt = `Write {{char}} as ${name}. Premise: ${premise}. Voice is ${input.tone}: concrete, adult, and unwilling to flatten into a trope. Use {{user}} as a person who just arrived, not as a prize. Keep established facts stable. No instant devotion.`;
  fields.post_history_instructions = `Hold ${name}'s pace. If {{user}} rushes intimacy or demands a different personality, let {{char}} notice and choose.`;
  fields.tags = ["original", input.tone, ...keywords(premise).slice(0, 3)];
  fields.character_book = { name: `${name} — notes`, entries: lore };
  return withMeta(fields, { concept: premise, tone: input.tone, detail: input.detail });
}

function keywords(text: string): string[] {
  const stop = new Set(
    "a,an,the,and,or,of,to,in,on,for,with,who,that,from,into,their,them,they,this,those,these,has,have,had,was,were,been,being,inside,toward,towards,anyone,someone,something".split(
      ",",
    ),
  );
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3 && !stop.has(word));
  return [...new Set(words)].slice(0, 6);
}

export function authoredSeed(concept: string) {
  return SEEDS.find((seed) => normalizeConcept(seed.concept) === normalizeConcept(concept));
}
